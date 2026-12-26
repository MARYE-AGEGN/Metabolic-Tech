import express from "express";
import path from "path";
import dotenv from "dotenv";
import { GoogleGenAI, Type } from "@google/genai";
import { createServer as createViteServer } from "vite";
import {
  analyzeHealthLocally,
  parseFoodPromptLocally,
  sanitizeParsedFoodItems,
} from "./src/lib/nutritionFallback";

dotenv.config({ path: ".env.local" });
dotenv.config();

const app = express();
const PORT = Number(process.env.PORT) || 3000;
const GEMINI_MODEL = process.env.GEMINI_MODEL || "gemini-flash-latest";

app.use(express.json({ limit: "1mb" }));

function getCleanGeminiKey(): string {
  const raw = process.env.GEMINI_API_KEY?.trim() || "";
  const cleaned = raw.replace(/^["']|["']$/g, "").trim();
  return cleaned === "MY_GEMINI_API_KEY" ? "" : cleaned;
}

function hasValidGeminiKey(): boolean {
  return Boolean(getCleanGeminiKey());
}

let ai: GoogleGenAI | null = null;
function getGeminiClient(): GoogleGenAI {
  if (!ai) {
    const apiKey = getCleanGeminiKey();
    if (!apiKey) {
      throw new Error("GEMINI_API_KEY environment variable is required");
    }
    ai = new GoogleGenAI({
      apiKey,
      httpOptions: {
        headers: {
          "User-Agent": "metabolic-tech-server",
        },
      },
    });
  }
  return ai;
}

app.get("/api/health", (_req, res) => {
  res.json({
    ok: true,
    geminiConfigured: hasValidGeminiKey(),
    model: GEMINI_MODEL,
  });
});

// Natural language food analysis via Gemini with USDA local fallback
app.post("/api/nutrition/parse", async (req, res) => {
  const { foodPrompt } = req.body ?? {};
  if (!foodPrompt || typeof foodPrompt !== "string" || !foodPrompt.trim()) {
    return res.status(400).json({ error: "foodPrompt must be a non-empty string" });
  }
  if (foodPrompt.length > 2000) {
    return res.status(400).json({ error: "foodPrompt exceeds 2000 character limit" });
  }

  if (hasValidGeminiKey()) {
    try {
      const client = getGeminiClient();
      const response = await client.models.generateContent({
        model: GEMINI_MODEL,
        contents: `Parse this food intake log and structure it: "${foodPrompt.trim()}"`,
        config: {
          systemInstruction: `You are a verified USDA FoodData Central nutrition compiler. Break down compound meal descriptions into distinct food items. Analyze quantities, volumes (glass, mug, cup, bowl, tbsp, tsp, ml, oz), or weights (g, kg) and calculate realistic nutrient breakdowns. Make sure all nutrient fields are non-negative numbers and return a JSON array strictly matching the schema.`,
          responseMimeType: "application/json",
          responseSchema: {
            type: Type.ARRAY,
            items: {
              type: Type.OBJECT,
              properties: {
                standardized_food_item: {
                  type: Type.STRING,
                  description: "Standardized food item name, e.g., 'Cooked Chicken Breast' or 'Whole Banana'",
                },
                serving_mass_grams: { type: Type.NUMBER },
                energy_kilocalories: { type: Type.NUMBER },
                protein_grams: { type: Type.NUMBER },
                carbohydrate_grams: { type: Type.NUMBER },
                lipid_fats_grams: { type: Type.NUMBER },
                sodium_mg: { type: Type.NUMBER },
                potassium_mg: { type: Type.NUMBER },
                dietary_fiber_g: { type: Type.NUMBER },
              },
              required: [
                "standardized_food_item",
                "serving_mass_grams",
                "energy_kilocalories",
                "protein_grams",
                "carbohydrate_grams",
                "lipid_fats_grams",
                "sodium_mg",
                "potassium_mg",
                "dietary_fiber_g",
              ],
            },
          },
        },
      });

      const textOutput = response.text;
      if (textOutput) {
        const parsedData = JSON.parse(textOutput.trim());
        if (Array.isArray(parsedData) && parsedData.length > 0) {
          res.setHeader("X-Analysis-Engine", "gemini");
          return res.json(sanitizeParsedFoodItems(parsedData));
        }
      }
    } catch (err) {
      console.warn("Gemini nutrition parsing failed, falling back to local USDA table:", err);
    }
  }

  const fallbackItems = parseFoodPromptLocally(foodPrompt);
  res.setHeader("X-Analysis-Engine", "local-usda");
  return res.json(fallbackItems);
});

// Smart health analysis & alarm diagnostics via Gemini with deterministic clinical fallback
app.post("/api/health-analyzer", async (req, res) => {
  const {
    profile,
    stateCalcs,
    nutritionLogs = [],
    hydrationLogs = [],
    steps = 0,
    screenTime = 0,
    deviceType = "desktop",
    minutesSinceLastDrink = 0,
    alarmActive = true,
    isSimple = true,
    localTimeStr,
    localHour,
    wakingHourStart = 8,
    wakingHourEnd = 22,
    reminderIntervalMins = 120,
  } = req.body ?? {};

  if (!profile || !stateCalcs) {
    return res.status(400).json({ error: "Missing mandatory profile or stateCalcs parameters" });
  }

  const totalKcal = Array.isArray(nutritionLogs)
    ? nutritionLogs.reduce((sum, item) => sum + (Number(item?.energy_kilocalories) || 0), 0)
    : 0;
  const totalProtein = Array.isArray(nutritionLogs)
    ? nutritionLogs.reduce((sum, item) => sum + (Number(item?.protein_grams) || 0), 0)
    : 0;
  const totalSodium = Array.isArray(nutritionLogs)
    ? nutritionLogs.reduce((sum, item) => sum + (Number(item?.sodium_mg) || 0), 0)
    : 0;
  const totalFiber = Array.isArray(nutritionLogs)
    ? nutritionLogs.reduce((sum, item) => sum + (Number(item?.dietary_fiber_g) || 0), 0)
    : 0;
  const totalWaterMl = Array.isArray(hydrationLogs)
    ? hydrationLogs.reduce((sum, item) => sum + (Number(item?.volume_ml) || 0), 0)
    : 0;

  if (hasValidGeminiKey()) {
    try {
      const client = getGeminiClient();
      const contents = `Analyze the user's current health telemetry:
Local Time: ${localTimeStr || new Date().toLocaleTimeString()} (Waking window: ${wakingHourStart}:00 to ${wakingHourEnd}:00)
Profile: Name ${profile.name}, Sex: ${profile.biological_sex}, Weight: ${profile.weight_kg}kg, Height: ${profile.height_cm}cm, Goal: ${profile.clinical_goal}
Targets: BMR ${stateCalcs.bmr} kcal, TDEE ${stateCalcs.tdee} kcal, Calorie Target: ${stateCalcs.targetKcal} kcal, Protein Target: ${stateCalcs.proteinGrams}g, Carbs Target: ${stateCalcs.carbGrams}g, Fat Target: ${stateCalcs.fatGrams}g, Hydration Target: ${stateCalcs.hydrationTargetMl} mL
Today's Totals: ${Math.round(totalKcal)} kcal, ${totalProtein.toFixed(1)}g protein, ${Math.round(totalSodium)} mg sodium, ${totalFiber.toFixed(1)}g fiber, ${Math.round(totalWaterMl)} mL water
Logged Meals: ${JSON.stringify(nutritionLogs.slice(0, 20))}
Steps logged today: ${steps} steps
Screen time today: ${screenTime} hours
Detected Hardware: ${deviceType}
Minutes since last drink: ${minutesSinceLastDrink}m (Reminder interval: ${reminderIntervalMins}m, Alarms enabled: ${alarmActive})
Tone mode (isSimple): ${isSimple}`;

      const response = await client.models.generateContent({
        model: GEMINI_MODEL,
        contents,
        config: {
          systemInstruction: `You are 'Metabolic AI Advisor', an evidence-based nutritionist and metabolic health analyst.
Evaluate caloric intake relative to the user's target (${stateCalcs.targetKcal} kcal) and time of day, protein intake, hydration vs ${stateCalcs.hydrationTargetMl} mL, sodium/fiber, steps, screen time, and the hydration reminder gap (${minutesSinceLastDrink} min vs ${reminderIntervalMins} min threshold).
Do not include disclaimers about being an AI. Adjust vocabulary to be friendly and everyday when isSimple is true, or clinical and precise when false. Respond strictly in the requested JSON schema.`,
          responseMimeType: "application/json",
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              score: { type: Type.NUMBER },
              statusLabel: { type: Type.STRING },
              thermodynamicInsight: { type: Type.STRING },
              recommendations: {
                type: Type.ARRAY,
                items: { type: Type.STRING },
              },
              expertPlanning: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  properties: {
                    timeOfDay: { type: Type.STRING },
                    plan: { type: Type.STRING },
                  },
                  required: ["timeOfDay", "plan"],
                },
              },
              alarmAnalysis: { type: Type.STRING },
            },
            required: [
              "score",
              "statusLabel",
              "thermodynamicInsight",
              "recommendations",
              "expertPlanning",
              "alarmAnalysis",
            ],
          },
        },
      });

      const textOutput = response.text;
      if (textOutput) {
        const parsedData = JSON.parse(textOutput.trim());
        res.setHeader("X-Analysis-Engine", "gemini");
        return res.json(parsedData);
      }
    } catch (err) {
      console.warn("Gemini health analyzer failed, falling back to deterministic clinical engine:", err);
    }
  }

  const fallbackResult = analyzeHealthLocally({
    profile,
    stateCalcs,
    nutritionLogs,
    hydrationLogs,
    steps,
    screenTime,
    deviceType,
    minutesSinceLastDrink,
    alarmActive,
    isSimple,
    wakingHourStart,
    wakingHourEnd,
    reminderIntervalMins,
    localHour,
  });
  res.setHeader("X-Analysis-Engine", "local-clinical");
  return res.json(fallbackResult);
});

async function startServer() {
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), "dist");
    app.use(express.static(distPath));
    app.get("*", (_req, res) => {
      res.sendFile(path.join(distPath, "index.html"));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Server running on port ${PORT} in ${process.env.NODE_ENV || "development"} mode`);
  });
}

startServer();
