interface ParsedFoodItem {
  standardized_food_item: string;
  serving_mass_grams: number;
  energy_kilocalories: number;
  protein_grams: number;
  carbohydrate_grams: number;
  lipid_fats_grams: number;
  sodium_mg: number;
  potassium_mg: number;
  dietary_fiber_g: number;
}

interface UsdaFoodEntry {
  name: string;
  aliases: string[];
  defaultUnitGrams: number;
  cupGrams?: number;
  tbspGrams?: number;
  tspGrams?: number;
  sliceGrams?: number;
  scoopGrams?: number;
  kcal: number;
  protein: number;
  carbs: number;
  fat: number;
  sodium: number;
  potassium: number;
  fiber: number;
}

const USDA_REFERENCE_TABLE: UsdaFoodEntry[] = [
  { name: "Whole Egg (Cooked)", aliases: ["egg", "eggs", "scrambled egg", "boiled egg", "fried egg", "poached egg", "omelette"], defaultUnitGrams: 50, kcal: 148, protein: 12.6, carbs: 0.7, fat: 9.9, sodium: 142, potassium: 138, fiber: 0 },
  { name: "Egg White (Cooked)", aliases: ["egg white", "egg whites"], defaultUnitGrams: 33, cupGrams: 243, kcal: 52, protein: 10.9, carbs: 0.7, fat: 0.2, sodium: 166, potassium: 163, fiber: 0 },
  { name: "Cooked Chicken Breast", aliases: ["chicken breast", "grilled chicken", "chicken", "roast chicken"], defaultUnitGrams: 150, cupGrams: 140, kcal: 165, protein: 31.0, carbs: 0, fat: 3.6, sodium: 74, potassium: 256, fiber: 0 },
  { name: "Cooked Chicken Thigh", aliases: ["chicken thigh", "chicken thighs"], defaultUnitGrams: 115, kcal: 209, protein: 26.0, carbs: 0, fat: 10.9, sodium: 84, potassium: 240, fiber: 0 },
  { name: "Atlantic Salmon (Cooked)", aliases: ["salmon", "smoked salmon", "sockeye salmon", "grilled salmon"], defaultUnitGrams: 150, kcal: 206, protein: 22.1, carbs: 0, fat: 12.4, sodium: 61, potassium: 384, fiber: 0 },
  { name: "Canned Tuna (in Water)", aliases: ["tuna", "canned tuna", "tuna fish"], defaultUnitGrams: 120, cupGrams: 154, kcal: 116, protein: 25.5, carbs: 0, fat: 0.8, sodium: 247, potassium: 237, fiber: 0 },
  { name: "Lean Beef Steak (Cooked)", aliases: ["steak", "beef", "sirloin", "ribeye", "ground beef", "burger patty"], defaultUnitGrams: 170, kcal: 250, protein: 26.0, carbs: 0, fat: 15.0, sodium: 68, potassium: 318, fiber: 0 },
  { name: "Roasted Turkey Breast", aliases: ["turkey", "turkey breast", "deli turkey"], defaultUnitGrams: 120, sliceGrams: 28, kcal: 135, protein: 29.0, carbs: 0.2, fat: 1.5, sodium: 290, potassium: 270, fiber: 0 },
  { name: "Firm Tofu", aliases: ["tofu", "soybean curd"], defaultUnitGrams: 126, cupGrams: 252, kcal: 144, protein: 15.8, carbs: 2.8, fat: 8.7, sodium: 14, potassium: 237, fiber: 2.3 },
  { name: "Greek Yogurt (Plain, Nonfat)", aliases: ["greek yogurt", "yogurt", "yoghurt"], defaultUnitGrams: 170, cupGrams: 245, kcal: 59, protein: 10.2, carbs: 3.6, fat: 0.4, sodium: 36, potassium: 141, fiber: 0 },
  { name: "Low-Fat Milk (2%)", aliases: ["milk", "whole milk", "skim milk", "2% milk"], defaultUnitGrams: 244, cupGrams: 244, kcal: 50, protein: 3.3, carbs: 4.8, fat: 2.0, sodium: 47, potassium: 140, fiber: 0 },
  { name: "Cheddar Cheese", aliases: ["cheese", "cheddar", "mozzarella", "swiss cheese"], defaultUnitGrams: 28, sliceGrams: 28, cupGrams: 113, kcal: 403, protein: 24.9, carbs: 1.3, fat: 33.1, sodium: 621, potassium: 98, fiber: 0 },
  { name: "Cottage Cheese (Low-Fat)", aliases: ["cottage cheese"], defaultUnitGrams: 113, cupGrams: 226, kcal: 82, protein: 11.1, carbs: 4.3, fat: 2.3, sodium: 308, potassium: 104, fiber: 0 },
  { name: "Whey Protein Isolate", aliases: ["whey", "protein powder", "protein shake", "whey protein"], defaultUnitGrams: 30, scoopGrams: 30, kcal: 375, protein: 83.3, carbs: 3.3, fat: 1.7, sodium: 200, potassium: 400, fiber: 0 },
  { name: "Cooked White Rice", aliases: ["white rice", "rice", "jasmine rice", "basmati rice", "steamed rice"], defaultUnitGrams: 158, cupGrams: 158, kcal: 130, protein: 2.7, carbs: 28.2, fat: 0.3, sodium: 1, potassium: 35, fiber: 0.4 },
  { name: "Cooked Brown Rice", aliases: ["brown rice"], defaultUnitGrams: 195, cupGrams: 195, kcal: 123, protein: 2.7, carbs: 25.6, fat: 1.0, sodium: 4, potassium: 86, fiber: 1.6 },
  { name: "Cooked Oatmeal / Porridge", aliases: ["cooked oatmeal", "cooked oats", "oatmeal", "porridge"], defaultUnitGrams: 234, cupGrams: 234, kcal: 68, protein: 2.5, carbs: 12.0, fat: 1.4, sodium: 49, potassium: 70, fiber: 1.7 },
  { name: "Rolled Oats (Dry)", aliases: ["rolled oats", "dry oats", "oats"], defaultUnitGrams: 40, cupGrams: 81, kcal: 379, protein: 13.2, carbs: 67.7, fat: 6.5, sodium: 6, potassium: 362, fiber: 10.1 },
  { name: "Teff Injera (Flatbread)", aliases: ["injera", "teff injera"], defaultUnitGrams: 100, kcal: 145, protein: 3.8, carbs: 30.0, fat: 0.8, sodium: 15, potassium: 120, fiber: 2.5 },
  { name: "Whole Wheat Bread", aliases: ["bread", "toast", "whole wheat bread", "sourdough", "bagel"], defaultUnitGrams: 32, sliceGrams: 32, kcal: 252, protein: 12.5, carbs: 43.1, fat: 3.5, sodium: 455, potassium: 250, fiber: 6.0 },
  { name: "Cooked Pasta", aliases: ["pasta", "spaghetti", "noodles", "macaroni", "penne"], defaultUnitGrams: 140, cupGrams: 140, kcal: 158, protein: 5.8, carbs: 30.9, fat: 0.9, sodium: 1, potassium: 44, fiber: 1.8 },
  { name: "Cooked Quinoa", aliases: ["quinoa"], defaultUnitGrams: 185, cupGrams: 185, kcal: 120, protein: 4.4, carbs: 21.3, fat: 1.9, sodium: 7, potassium: 172, fiber: 2.8 },
  { name: "Baked Potato", aliases: ["potato", "potatoes", "baked potato", "mashed potato"], defaultUnitGrams: 173, cupGrams: 150, kcal: 93, protein: 2.5, carbs: 21.2, fat: 0.1, sodium: 10, potassium: 535, fiber: 2.2 },
  { name: "Cooked Sweet Potato", aliases: ["sweet potato", "sweet potatoes", "yam"], defaultUnitGrams: 150, cupGrams: 200, kcal: 90, protein: 2.0, carbs: 20.7, fat: 0.1, sodium: 36, potassium: 475, fiber: 3.3 },
  { name: "Fresh Banana", aliases: ["banana", "bananas"], defaultUnitGrams: 118, cupGrams: 150, kcal: 89, protein: 1.1, carbs: 22.8, fat: 0.3, sodium: 1, potassium: 358, fiber: 2.6 },
  { name: "Fresh Apple", aliases: ["apple", "apples"], defaultUnitGrams: 182, cupGrams: 125, kcal: 52, protein: 0.3, carbs: 13.8, fat: 0.2, sodium: 1, potassium: 107, fiber: 2.4 },
  { name: "Mixed Berries", aliases: ["berries", "blueberries", "strawberries", "raspberries", "blackberries"], defaultUnitGrams: 148, cupGrams: 148, kcal: 50, protein: 0.9, carbs: 12.1, fat: 0.3, sodium: 1, potassium: 135, fiber: 3.4 },
  { name: "Fresh Orange", aliases: ["orange", "oranges", "mandarin", "clementine"], defaultUnitGrams: 131, kcal: 47, protein: 0.9, carbs: 11.8, fat: 0.1, sodium: 0, potassium: 181, fiber: 2.4 },
  { name: "Hass Avocado", aliases: ["avocado", "avocados", "guacamole"], defaultUnitGrams: 150, cupGrams: 150, kcal: 160, protein: 2.0, carbs: 8.5, fat: 14.7, sodium: 7, potassium: 485, fiber: 6.7 },
  { name: "Extra Virgin Olive Oil", aliases: ["olive oil", "oil", "cooking oil", "vegetable oil", "coconut oil"], defaultUnitGrams: 14, tbspGrams: 13.5, tspGrams: 4.5, kcal: 884, protein: 0, carbs: 0, fat: 100.0, sodium: 2, potassium: 1, fiber: 0 },
  { name: "Salted Butter", aliases: ["butter", "grass-fed butter", "ghee"], defaultUnitGrams: 14, tbspGrams: 14.2, tspGrams: 4.7, kcal: 717, protein: 0.9, carbs: 0.1, fat: 81.1, sodium: 643, potassium: 24, fiber: 0 },
  { name: "Peanut Butter", aliases: ["peanut butter", "almond butter", "nut butter"], defaultUnitGrams: 32, tbspGrams: 16, tspGrams: 5.3, kcal: 588, protein: 25.1, carbs: 19.6, fat: 50.4, sodium: 459, potassium: 649, fiber: 6.0 },
  { name: "Raw Almonds", aliases: ["almonds", "walnuts", "cashews", "nuts", "mixed nuts"], defaultUnitGrams: 28, cupGrams: 143, kcal: 579, protein: 21.2, carbs: 21.6, fat: 49.9, sodium: 1, potassium: 733, fiber: 12.5 },
  { name: "Steamed Broccoli", aliases: ["broccoli", "brocolli"], defaultUnitGrams: 91, cupGrams: 91, kcal: 35, protein: 2.4, carbs: 7.2, fat: 0.4, sodium: 41, potassium: 293, fiber: 3.3 },
  { name: "Fresh Spinach / Mixed Greens", aliases: ["spinach", "salad", "mixed greens", "lettuce", "kale"], defaultUnitGrams: 85, cupGrams: 30, kcal: 23, protein: 2.9, carbs: 3.6, fat: 0.4, sodium: 79, potassium: 558, fiber: 2.2 },
  { name: "Fresh Tomato", aliases: ["tomato", "tomatoes", "cherry tomatoes"], defaultUnitGrams: 123, cupGrams: 180, kcal: 18, protein: 0.9, carbs: 3.9, fat: 0.2, sodium: 5, potassium: 237, fiber: 1.2 },
  { name: "Raw Carrots", aliases: ["carrot", "carrots"], defaultUnitGrams: 61, cupGrams: 128, kcal: 41, protein: 0.9, carbs: 9.6, fat: 0.2, sodium: 69, potassium: 320, fiber: 2.8 },
  { name: "Cooked Lentils", aliases: ["lentils", "lentil soup", "dal"], defaultUnitGrams: 198, cupGrams: 198, kcal: 116, protein: 9.0, carbs: 20.1, fat: 0.4, sodium: 2, potassium: 369, fiber: 7.9 },
  { name: "Cooked Black Beans / Chickpeas", aliases: ["black beans", "beans", "chickpeas", "kidney beans", "hummus"], defaultUnitGrams: 172, cupGrams: 172, kcal: 132, protein: 8.9, carbs: 23.7, fat: 0.5, sodium: 1, potassium: 355, fiber: 8.7 },
  { name: "Brewed Black Coffee", aliases: ["black coffee", "coffee", "espresso", "americano"], defaultUnitGrams: 240, cupGrams: 240, kcal: 1, protein: 0.1, carbs: 0, fat: 0, sodium: 2, potassium: 49, fiber: 0 },
  { name: "Cafe Latte (with Milk)", aliases: ["latte", "cappuccino", "flat white", "iced coffee"], defaultUnitGrams: 240, cupGrams: 240, kcal: 54, protein: 3.1, carbs: 5.0, fat: 2.2, sodium: 45, potassium: 150, fiber: 0 },
  { name: "Orange Juice", aliases: ["orange juice", "apple juice", "fruit juice"], defaultUnitGrams: 248, cupGrams: 248, kcal: 45, protein: 0.7, carbs: 10.4, fat: 0.2, sodium: 1, potassium: 200, fiber: 0.2 },
  { name: "Cheese Pizza Slice", aliases: ["pizza", "pizza slice", "pepperoni pizza"], defaultUnitGrams: 107, sliceGrams: 107, kcal: 266, protein: 11.4, carbs: 33.3, fat: 9.7, sodium: 598, potassium: 172, fiber: 2.3 },
  { name: "Mixed Sandwich / Burger", aliases: ["burger", "hamburger", "cheeseburger", "sandwich", "wrap", "burrito"], defaultUnitGrams: 200, kcal: 250, protein: 13.5, carbs: 25.0, fat: 10.5, sodium: 480, potassium: 210, fiber: 2.0 },
  { name: "Salmon Sushi Roll", aliases: ["sushi", "sushi roll", "california roll"], defaultUnitGrams: 180, kcal: 145, protein: 6.2, carbs: 23.5, fat: 2.8, sodium: 340, potassium: 120, fiber: 1.1 },
  { name: "Honey / Maple Syrup", aliases: ["honey", "maple syrup", "sugar"], defaultUnitGrams: 21, tbspGrams: 21, tspGrams: 7, kcal: 304, protein: 0.3, carbs: 82.4, fat: 0, sodium: 4, potassium: 52, fiber: 0.2 },
];

const NUMBER_WORDS: Record<string, number> = {
  quarter: 0.25, half: 0.5, one: 1, two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7, eight: 8, a: 1, an: 1,
};

const ROUND1 = (n: number) => Math.round(n * 10) / 10;

function sanitizeParsedFoodItems(items: unknown[]): ParsedFoodItem[] {
  const cleanNum = (v: unknown) => {
    const n = Number(v);
    return Number.isFinite(n) && n >= 0 ? n : 0;
  };
  return items
    .filter((item): item is Record<string, unknown> => Boolean(item && typeof item === "object"))
    .map((item) => ({
      standardized_food_item: String(item.standardized_food_item || "Food Item").trim() || "Food Item",
      serving_mass_grams: Math.round(cleanNum(item.serving_mass_grams)),
      energy_kilocalories: Math.round(cleanNum(item.energy_kilocalories)),
      protein_grams: ROUND1(cleanNum(item.protein_grams)),
      carbohydrate_grams: ROUND1(cleanNum(item.carbohydrate_grams)),
      lipid_fats_grams: ROUND1(cleanNum(item.lipid_fats_grams)),
      sodium_mg: Math.round(cleanNum(item.sodium_mg)),
      potassium_mg: Math.round(cleanNum(item.potassium_mg)),
      dietary_fiber_g: ROUND1(cleanNum(item.dietary_fiber_g)),
    }));
}

function parseQuantityAndUnit(clause: string, entry: UsdaFoodEntry): number {
  const lower = clause.toLowerCase();
  const metricMatch = /(\d+(?:\.\d+)?)\s*(kg|grams?|g|oz|ounces?|ml|liters?|l)\b/i.exec(lower);
  if (metricMatch) {
    const val = parseFloat(metricMatch[1]);
    const unit = metricMatch[2].toLowerCase();
    if (unit === "kg") return val * 1000;
    if (unit.startsWith("oz") || unit.startsWith("ounce")) return val * 28.35;
    if (unit === "l" || unit.startsWith("liter")) return val * 1000;
    return val;
  }

  const lowerForQty = lower.replace(/\b\d+(?:\.\d+)?%/g, "");
  let qty = 1;
  const fractionMatch = /\b(\d+)\s*\/\s*(\d+)\b/.exec(lowerForQty);
  const numMatch = /\b(\d+(?:\.\d+)?)\b/.exec(lowerForQty);
  if (fractionMatch && Number(fractionMatch[2]) > 0) {
    qty = Number(fractionMatch[1]) / Number(fractionMatch[2]);
  } else if (numMatch) {
    qty = parseFloat(numMatch[1]);
  } else {
    for (const [word, val] of Object.entries(NUMBER_WORDS)) {
      if (new RegExp(`\\b${word}\\b`, "i").test(lowerForQty)) {
        qty = val;
        break;
      }
    }
  }

  let sizeMultiplier = 1;
  if (/\bsmall\b/i.test(lower)) sizeMultiplier = 0.8;
  else if (/\blarge\b/i.test(lower)) sizeMultiplier = 1.15;

  if (/\b(tbsp|tablespoons?)\b/i.test(lower)) return qty * (entry.tbspGrams ?? 15);
  if (/\b(tsp|teaspoons?)\b/i.test(lower)) return qty * (entry.tspGrams ?? 5);
  if (/\b(cups?|bowls?|glass(?:es)?|mugs?)\b/i.test(lower)) return qty * (entry.cupGrams ?? entry.defaultUnitGrams) * sizeMultiplier;
  if (/\bslices?\b/i.test(lower)) return qty * (entry.sliceGrams ?? entry.defaultUnitGrams);
  if (/\bscoops?\b/i.test(lower)) return qty * (entry.scoopGrams ?? entry.defaultUnitGrams);
  return qty * entry.defaultUnitGrams * sizeMultiplier;
}

function findBestUsdaEntry(clause: string): UsdaFoodEntry | null {
  const lower = clause.toLowerCase();
  let bestEntry: UsdaFoodEntry | null = null;
  let bestAliasLen = 0;
  for (const entry of USDA_REFERENCE_TABLE) {
    for (const alias of entry.aliases) {
      const escaped = alias.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
      if (new RegExp(`\\b${escaped}\\b`, "i").test(lower) && alias.length > bestAliasLen) {
        bestEntry = entry;
        bestAliasLen = alias.length;
      }
    }
  }
  return bestEntry;
}

function parseFoodPromptLocally(foodPrompt: string): ParsedFoodItem[] {
  const normalized = foodPrompt
    .replace(/\b(for breakfast|for lunch|for dinner|as a snack|i had|i ate|today i ate|breakfast:|lunch:|dinner:)\b/gi, "")
    .trim();

  const clauses = normalized
    .split(/[\n,;]+|\s+(?:and|with|plus)\s+|\+/gi)
    .map((c) => c.trim())
    .filter((c) => c.length >= 2);

  const targets = clauses.length > 0 ? clauses : [foodPrompt.trim()];
  const results: ParsedFoodItem[] = [];

  for (const clause of targets) {
    const entry = findBestUsdaEntry(clause);
    if (entry) {
      const grams = Math.max(1, parseQuantityAndUnit(clause, entry));
      const scale = grams / 100;
      results.push({
        standardized_food_item: entry.name,
        serving_mass_grams: Math.round(grams),
        energy_kilocalories: Math.round(entry.kcal * scale),
        protein_grams: ROUND1(entry.protein * scale),
        carbohydrate_grams: ROUND1(entry.carbs * scale),
        lipid_fats_grams: ROUND1(entry.fat * scale),
        sodium_mg: Math.round(entry.sodium * scale),
        potassium_mg: Math.round(entry.potassium * scale),
        dietary_fiber_g: ROUND1(entry.fiber * scale),
      });
    } else {
      const cleanedName = clause
        .replace(/\b\d+(?:\.\d+)?\s*(?:kg|grams?|g|oz|ml|cups?|tbsp|tsp|slices?)?\b/gi, "")
        .replace(/\s+/g, " ")
        .trim()
        .replace(/\b\w/g, (c) => c.toUpperCase());
      if (!cleanedName || cleanedName.length < 2) continue;
      const gramsMatch = /(\d+(?:\.\d+)?)\s*(?:grams?|g)\b/i.exec(clause);
      const grams = gramsMatch ? Math.max(10, parseFloat(gramsMatch[1])) : 120;
      const scale = grams / 100;
      results.push({
        standardized_food_item: `${cleanedName} (Estimated)`,
        serving_mass_grams: Math.round(grams),
        energy_kilocalories: Math.round(145 * scale),
        protein_grams: ROUND1(7.0 * scale),
        carbohydrate_grams: ROUND1(18.0 * scale),
        lipid_fats_grams: ROUND1(5.0 * scale),
        sodium_mg: Math.round(210 * scale),
        potassium_mg: Math.round(180 * scale),
        dietary_fiber_g: ROUND1(2.0 * scale),
      });
    }
  }
  return results;
}

const GEMINI_MODEL = (process.env.GEMINI_MODEL || "gemini-flash-latest").trim();

function getCleanGeminiKey(): string {
  const raw = process.env.GEMINI_API_KEY?.trim() || "";
  const cleaned = raw.replace(/^["']|["']$/g, "").trim();
  return cleaned === "MY_GEMINI_API_KEY" ? "" : cleaned;
}

function parseBody(req: any): Record<string, any> {
  if (!req?.body) return {};
  if (typeof req.body === "string") {
    try {
      return JSON.parse(req.body);
    } catch {
      return {};
    }
  }
  return req.body;
}

export default async function handler(req: any, res: any) {
  try {
    if (req.method !== "POST") {
      res.setHeader("Allow", "POST");
      return res.status(405).json({ error: "Method Not Allowed" });
    }

    const { foodPrompt } = parseBody(req);
    if (!foodPrompt || typeof foodPrompt !== "string" || !foodPrompt.trim()) {
      return res.status(400).json({ error: "foodPrompt must be a non-empty string" });
    }
    if (foodPrompt.length > 2000) {
      return res.status(400).json({ error: "foodPrompt exceeds 2000 character limit" });
    }

    const apiKey = getCleanGeminiKey();
    let fallbackReason = apiKey ? "unknown" : "no-key";

    if (apiKey) {
      try {
        const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(GEMINI_MODEL)}:generateContent`;
        const geminiRes = await fetch(endpoint, {
          method: "POST",
          signal: AbortSignal.timeout(12000),
          headers: {
            "Content-Type": "application/json",
            "x-goog-api-key": apiKey,
          },
          body: JSON.stringify({
            systemInstruction: {
              parts: [
                {
                  text: "You are a verified USDA FoodData Central nutrition compiler. Break down compound meal descriptions into distinct food items. Analyze quantities, volumes (glass, mug, cup, bowl, tbsp, tsp, ml, oz), or weights (g, kg) and calculate realistic nutrient breakdowns. Make sure all nutrient fields are non-negative numbers and return a JSON array strictly matching the schema.",
                },
              ],
            },
            contents: [
              {
                role: "user",
                parts: [{ text: `Parse this food intake log and structure it: "${foodPrompt.trim()}"` }],
              },
            ],
            generationConfig: {
              responseMimeType: "application/json",
              responseSchema: {
                type: "ARRAY",
                items: {
                  type: "OBJECT",
                  properties: {
                    standardized_food_item: { type: "STRING" },
                    serving_mass_grams: { type: "NUMBER" },
                    energy_kilocalories: { type: "NUMBER" },
                    protein_grams: { type: "NUMBER" },
                    carbohydrate_grams: { type: "NUMBER" },
                    lipid_fats_grams: { type: "NUMBER" },
                    sodium_mg: { type: "NUMBER" },
                    potassium_mg: { type: "NUMBER" },
                    dietary_fiber_g: { type: "NUMBER" },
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
          }),
        });

        if (!geminiRes.ok) {
          let errStatus = "";
          let errMsg = "";
          try {
            const errJson: any = await geminiRes.json();
            errStatus = String(errJson?.error?.status || "").replace(/[^A-Za-z0-9_-]/g, "");
            errMsg = String(errJson?.error?.message || "").slice(0, 180);
          } catch {
            // ignore non-JSON error bodies
          }
          fallbackReason = errStatus ? `http-${geminiRes.status}-${errStatus}` : `http-${geminiRes.status}`;
          console.warn(`Gemini nutrition REST error (${GEMINI_MODEL}): HTTP ${geminiRes.status} ${errStatus} ${errMsg}`);
        } else {
          const data: any = await geminiRes.json();
          const textOutput: string | undefined = data?.candidates?.[0]?.content?.parts?.[0]?.text;
          if (!textOutput) {
            fallbackReason = "empty-response";
          } else {
            const parsedData = JSON.parse(textOutput.trim());
            if (Array.isArray(parsedData) && parsedData.length > 0) {
              res.setHeader("X-Analysis-Engine", "gemini");
              res.setHeader("X-Gemini-Model", GEMINI_MODEL);
              res.setHeader("X-Gemini-Fallback-Reason", "none");
              return res.status(200).json(sanitizeParsedFoodItems(parsedData));
            }
            fallbackReason = "empty-array";
          }
        }
      } catch (err: any) {
        fallbackReason =
          err?.name === "TimeoutError" || err?.name === "AbortError" ? "timeout" : "error";
        console.warn(`Gemini nutrition parsing failed (${GEMINI_MODEL}), using fallback:`, err);
      }
    }

    const fallbackItems = parseFoodPromptLocally(foodPrompt);
    res.setHeader("X-Analysis-Engine", "local-usda");
    res.setHeader("X-Gemini-Fallback-Reason", fallbackReason);
    return res.status(200).json(fallbackItems);
  } catch (err: any) {
    console.error("Nutrition parser handler error:", err);
    return res.status(500).json({ error: err?.message || "Failed to parse nutrition prompt" });
  }
}
