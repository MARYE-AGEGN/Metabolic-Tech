import type { HealthAnalysisResult, HydrationLog, MetabolicProfile, NutritionLog, ParsedFoodItem } from "../types";
import type { MetabolicCalculations } from "./metabolic";

interface UsdaFoodEntry {
  name: string;
  aliases: string[];
  defaultUnitGrams: number;
  cupGrams?: number;
  tbspGrams?: number;
  tspGrams?: number;
  sliceGrams?: number;
  scoopGrams?: number;
  // Nutrients per 100g
  kcal: number;
  protein: number;
  carbs: number;
  fat: number;
  sodium: number;
  potassium: number;
  fiber: number;
}

const USDA_REFERENCE_TABLE: UsdaFoodEntry[] = [
  {
    name: "Whole Egg (Cooked)",
    aliases: ["egg", "eggs", "scrambled egg", "boiled egg", "fried egg", "poached egg", "omelette"],
    defaultUnitGrams: 50,
    kcal: 148,
    protein: 12.6,
    carbs: 0.7,
    fat: 9.9,
    sodium: 142,
    potassium: 138,
    fiber: 0,
  },
  {
    name: "Egg White (Cooked)",
    aliases: ["egg white", "egg whites"],
    defaultUnitGrams: 33,
    cupGrams: 243,
    kcal: 52,
    protein: 10.9,
    carbs: 0.7,
    fat: 0.2,
    sodium: 166,
    potassium: 163,
    fiber: 0,
  },
  {
    name: "Cooked Chicken Breast",
    aliases: ["chicken breast", "grilled chicken", "chicken", "roast chicken"],
    defaultUnitGrams: 150,
    cupGrams: 140,
    kcal: 165,
    protein: 31.0,
    carbs: 0,
    fat: 3.6,
    sodium: 74,
    potassium: 256,
    fiber: 0,
  },
  {
    name: "Cooked Chicken Thigh",
    aliases: ["chicken thigh", "chicken thighs"],
    defaultUnitGrams: 115,
    kcal: 209,
    protein: 26.0,
    carbs: 0,
    fat: 10.9,
    sodium: 84,
    potassium: 240,
    fiber: 0,
  },
  {
    name: "Atlantic Salmon (Cooked)",
    aliases: ["salmon", "smoked salmon", "sockeye salmon", "grilled salmon"],
    defaultUnitGrams: 150,
    kcal: 206,
    protein: 22.1,
    carbs: 0,
    fat: 12.4,
    sodium: 61,
    potassium: 384,
    fiber: 0,
  },
  {
    name: "Canned Tuna (in Water)",
    aliases: ["tuna", "canned tuna", "tuna fish"],
    defaultUnitGrams: 120,
    cupGrams: 154,
    kcal: 116,
    protein: 25.5,
    carbs: 0,
    fat: 0.8,
    sodium: 247,
    potassium: 237,
    fiber: 0,
  },
  {
    name: "Lean Beef Steak (Cooked)",
    aliases: ["steak", "beef", "sirloin", "ribeye", "ground beef", "burger patty"],
    defaultUnitGrams: 170,
    kcal: 250,
    protein: 26.0,
    carbs: 0,
    fat: 15.0,
    sodium: 68,
    potassium: 318,
    fiber: 0,
  },
  {
    name: "Roasted Turkey Breast",
    aliases: ["turkey", "turkey breast", "deli turkey"],
    defaultUnitGrams: 120,
    sliceGrams: 28,
    kcal: 135,
    protein: 29.0,
    carbs: 0.2,
    fat: 1.5,
    sodium: 290,
    potassium: 270,
    fiber: 0,
  },
  {
    name: "Firm Tofu",
    aliases: ["tofu", "soybean curd"],
    defaultUnitGrams: 126,
    cupGrams: 252,
    kcal: 144,
    protein: 15.8,
    carbs: 2.8,
    fat: 8.7,
    sodium: 14,
    potassium: 237,
    fiber: 2.3,
  },
  {
    name: "Greek Yogurt (Plain, Nonfat)",
    aliases: ["greek yogurt", "yogurt", "yoghurt"],
    defaultUnitGrams: 170,
    cupGrams: 245,
    kcal: 59,
    protein: 10.2,
    carbs: 3.6,
    fat: 0.4,
    sodium: 36,
    potassium: 141,
    fiber: 0,
  },
  {
    name: "Low-Fat Milk (2%)",
    aliases: ["milk", "whole milk", "skim milk", "2% milk"],
    defaultUnitGrams: 244,
    cupGrams: 244,
    kcal: 50,
    protein: 3.3,
    carbs: 4.8,
    fat: 2.0,
    sodium: 47,
    potassium: 140,
    fiber: 0,
  },
  {
    name: "Cheddar Cheese",
    aliases: ["cheese", "cheddar", "mozzarella", "swiss cheese"],
    defaultUnitGrams: 28,
    sliceGrams: 28,
    cupGrams: 113,
    kcal: 403,
    protein: 24.9,
    carbs: 1.3,
    fat: 33.1,
    sodium: 621,
    potassium: 98,
    fiber: 0,
  },
  {
    name: "Cottage Cheese (Low-Fat)",
    aliases: ["cottage cheese"],
    defaultUnitGrams: 113,
    cupGrams: 226,
    kcal: 82,
    protein: 11.1,
    carbs: 4.3,
    fat: 2.3,
    sodium: 308,
    potassium: 104,
    fiber: 0,
  },
  {
    name: "Whey Protein Isolate",
    aliases: ["whey", "protein powder", "protein shake", "whey protein"],
    defaultUnitGrams: 30,
    scoopGrams: 30,
    kcal: 375,
    protein: 83.3,
    carbs: 3.3,
    fat: 1.7,
    sodium: 200,
    potassium: 400,
    fiber: 0,
  },
  {
    name: "Cooked White Rice",
    aliases: ["white rice", "rice", "jasmine rice", "basmati rice", "steamed rice"],
    defaultUnitGrams: 158,
    cupGrams: 158,
    kcal: 130,
    protein: 2.7,
    carbs: 28.2,
    fat: 0.3,
    sodium: 1,
    potassium: 35,
    fiber: 0.4,
  },
  {
    name: "Cooked Brown Rice",
    aliases: ["brown rice"],
    defaultUnitGrams: 195,
    cupGrams: 195,
    kcal: 123,
    protein: 2.7,
    carbs: 25.6,
    fat: 1.0,
    sodium: 4,
    potassium: 86,
    fiber: 1.6,
  },
  {
    name: "Cooked Oatmeal / Porridge",
    aliases: ["cooked oatmeal", "cooked oats", "oatmeal", "porridge"],
    defaultUnitGrams: 234,
    cupGrams: 234,
    kcal: 68,
    protein: 2.5,
    carbs: 12.0,
    fat: 1.4,
    sodium: 49,
    potassium: 70,
    fiber: 1.7,
  },
  {
    name: "Rolled Oats (Dry)",
    aliases: ["rolled oats", "dry oats", "oats"],
    defaultUnitGrams: 40,
    cupGrams: 81,
    kcal: 379,
    protein: 13.2,
    carbs: 67.7,
    fat: 6.5,
    sodium: 6,
    potassium: 362,
    fiber: 10.1,
  },
  {
    name: "Teff Injera (Flatbread)",
    aliases: ["injera", "teff injera"],
    defaultUnitGrams: 100,
    kcal: 145,
    protein: 3.8,
    carbs: 30.0,
    fat: 0.8,
    sodium: 15,
    potassium: 120,
    fiber: 2.5,
  },
  {
    name: "Whole Wheat Bread",
    aliases: ["bread", "toast", "whole wheat bread", "sourdough", "bagel"],
    defaultUnitGrams: 32,
    sliceGrams: 32,
    kcal: 252,
    protein: 12.5,
    carbs: 43.1,
    fat: 3.5,
    sodium: 455,
    potassium: 250,
    fiber: 6.0,
  },
  {
    name: "Cooked Pasta",
    aliases: ["pasta", "spaghetti", "noodles", "macaroni", "penne"],
    defaultUnitGrams: 140,
    cupGrams: 140,
    kcal: 158,
    protein: 5.8,
    carbs: 30.9,
    fat: 0.9,
    sodium: 1,
    potassium: 44,
    fiber: 1.8,
  },
  {
    name: "Cooked Quinoa",
    aliases: ["quinoa"],
    defaultUnitGrams: 185,
    cupGrams: 185,
    kcal: 120,
    protein: 4.4,
    carbs: 21.3,
    fat: 1.9,
    sodium: 7,
    potassium: 172,
    fiber: 2.8,
  },
  {
    name: "Baked Potato",
    aliases: ["potato", "potatoes", "baked potato", "mashed potato"],
    defaultUnitGrams: 173,
    cupGrams: 150,
    kcal: 93,
    protein: 2.5,
    carbs: 21.2,
    fat: 0.1,
    sodium: 10,
    potassium: 535,
    fiber: 2.2,
  },
  {
    name: "Cooked Sweet Potato",
    aliases: ["sweet potato", "sweet potatoes", "yam"],
    defaultUnitGrams: 150,
    cupGrams: 200,
    kcal: 90,
    protein: 2.0,
    carbs: 20.7,
    fat: 0.1,
    sodium: 36,
    potassium: 475,
    fiber: 3.3,
  },
  {
    name: "Fresh Banana",
    aliases: ["banana", "bananas"],
    defaultUnitGrams: 118,
    cupGrams: 150,
    kcal: 89,
    protein: 1.1,
    carbs: 22.8,
    fat: 0.3,
    sodium: 1,
    potassium: 358,
    fiber: 2.6,
  },
  {
    name: "Fresh Apple",
    aliases: ["apple", "apples"],
    defaultUnitGrams: 182,
    cupGrams: 125,
    kcal: 52,
    protein: 0.3,
    carbs: 13.8,
    fat: 0.2,
    sodium: 1,
    potassium: 107,
    fiber: 2.4,
  },
  {
    name: "Mixed Berries",
    aliases: ["berries", "blueberries", "strawberries", "raspberries", "blackberries"],
    defaultUnitGrams: 148,
    cupGrams: 148,
    kcal: 50,
    protein: 0.9,
    carbs: 12.1,
    fat: 0.3,
    sodium: 1,
    potassium: 135,
    fiber: 3.4,
  },
  {
    name: "Fresh Orange",
    aliases: ["orange", "oranges", "mandarin", "clementine"],
    defaultUnitGrams: 131,
    kcal: 47,
    protein: 0.9,
    carbs: 11.8,
    fat: 0.1,
    sodium: 0,
    potassium: 181,
    fiber: 2.4,
  },
  {
    name: "Hass Avocado",
    aliases: ["avocado", "avocados", "guacamole"],
    defaultUnitGrams: 150,
    cupGrams: 150,
    kcal: 160,
    protein: 2.0,
    carbs: 8.5,
    fat: 14.7,
    sodium: 7,
    potassium: 485,
    fiber: 6.7,
  },
  {
    name: "Extra Virgin Olive Oil",
    aliases: ["olive oil", "oil", "cooking oil", "vegetable oil", "coconut oil"],
    defaultUnitGrams: 14,
    tbspGrams: 13.5,
    tspGrams: 4.5,
    kcal: 884,
    protein: 0,
    carbs: 0,
    fat: 100.0,
    sodium: 2,
    potassium: 1,
    fiber: 0,
  },
  {
    name: "Salted Butter",
    aliases: ["butter", "grass-fed butter", "ghee"],
    defaultUnitGrams: 14,
    tbspGrams: 14.2,
    tspGrams: 4.7,
    kcal: 717,
    protein: 0.9,
    carbs: 0.1,
    fat: 81.1,
    sodium: 643,
    potassium: 24,
    fiber: 0,
  },
  {
    name: "Peanut Butter",
    aliases: ["peanut butter", "almond butter", "nut butter"],
    defaultUnitGrams: 32,
    tbspGrams: 16,
    tspGrams: 5.3,
    kcal: 588,
    protein: 25.1,
    carbs: 19.6,
    fat: 50.4,
    sodium: 459,
    potassium: 649,
    fiber: 6.0,
  },
  {
    name: "Raw Almonds",
    aliases: ["almonds", "walnuts", "cashews", "nuts", "mixed nuts"],
    defaultUnitGrams: 28,
    cupGrams: 143,
    kcal: 579,
    protein: 21.2,
    carbs: 21.6,
    fat: 49.9,
    sodium: 1,
    potassium: 733,
    fiber: 12.5,
  },
  {
    name: "Steamed Broccoli",
    aliases: ["broccoli", "brocolli"],
    defaultUnitGrams: 91,
    cupGrams: 91,
    kcal: 35,
    protein: 2.4,
    carbs: 7.2,
    fat: 0.4,
    sodium: 41,
    potassium: 293,
    fiber: 3.3,
  },
  {
    name: "Fresh Spinach / Mixed Greens",
    aliases: ["spinach", "salad", "mixed greens", "lettuce", "kale"],
    defaultUnitGrams: 85,
    cupGrams: 30,
    kcal: 23,
    protein: 2.9,
    carbs: 3.6,
    fat: 0.4,
    sodium: 79,
    potassium: 558,
    fiber: 2.2,
  },
  {
    name: "Fresh Tomato",
    aliases: ["tomato", "tomatoes", "cherry tomatoes"],
    defaultUnitGrams: 123,
    cupGrams: 180,
    kcal: 18,
    protein: 0.9,
    carbs: 3.9,
    fat: 0.2,
    sodium: 5,
    potassium: 237,
    fiber: 1.2,
  },
  {
    name: "Raw Carrots",
    aliases: ["carrot", "carrots"],
    defaultUnitGrams: 61,
    cupGrams: 128,
    kcal: 41,
    protein: 0.9,
    carbs: 9.6,
    fat: 0.2,
    sodium: 69,
    potassium: 320,
    fiber: 2.8,
  },
  {
    name: "Cooked Lentils",
    aliases: ["lentils", "lentil soup", "dal"],
    defaultUnitGrams: 198,
    cupGrams: 198,
    kcal: 116,
    protein: 9.0,
    carbs: 20.1,
    fat: 0.4,
    sodium: 2,
    potassium: 369,
    fiber: 7.9,
  },
  {
    name: "Cooked Black Beans / Chickpeas",
    aliases: ["black beans", "beans", "chickpeas", "kidney beans", "hummus"],
    defaultUnitGrams: 172,
    cupGrams: 172,
    kcal: 132,
    protein: 8.9,
    carbs: 23.7,
    fat: 0.5,
    sodium: 1,
    potassium: 355,
    fiber: 8.7,
  },
  {
    name: "Brewed Black Coffee",
    aliases: ["black coffee", "coffee", "espresso", "americano"],
    defaultUnitGrams: 240,
    cupGrams: 240,
    kcal: 1,
    protein: 0.1,
    carbs: 0,
    fat: 0,
    sodium: 2,
    potassium: 49,
    fiber: 0,
  },
  {
    name: "Cafe Latte (with Milk)",
    aliases: ["latte", "cappuccino", "flat white", "iced coffee"],
    defaultUnitGrams: 240,
    cupGrams: 240,
    kcal: 54,
    protein: 3.1,
    carbs: 5.0,
    fat: 2.2,
    sodium: 45,
    potassium: 150,
    fiber: 0,
  },
  {
    name: "Orange Juice",
    aliases: ["orange juice", "apple juice", "fruit juice"],
    defaultUnitGrams: 248,
    cupGrams: 248,
    kcal: 45,
    protein: 0.7,
    carbs: 10.4,
    fat: 0.2,
    sodium: 1,
    potassium: 200,
    fiber: 0.2,
  },
  {
    name: "Cheese Pizza Slice",
    aliases: ["pizza", "pizza slice", "pepperoni pizza"],
    defaultUnitGrams: 107,
    sliceGrams: 107,
    kcal: 266,
    protein: 11.4,
    carbs: 33.3,
    fat: 9.7,
    sodium: 598,
    potassium: 172,
    fiber: 2.3,
  },
  {
    name: "Mixed Sandwich / Burger",
    aliases: ["burger", "hamburger", "cheeseburger", "sandwich", "wrap", "burrito"],
    defaultUnitGrams: 200,
    kcal: 250,
    protein: 13.5,
    carbs: 25.0,
    fat: 10.5,
    sodium: 480,
    potassium: 210,
    fiber: 2.0,
  },
  {
    name: "Salmon Sushi Roll",
    aliases: ["sushi", "sushi roll", "california roll"],
    defaultUnitGrams: 180,
    kcal: 145,
    protein: 6.2,
    carbs: 23.5,
    fat: 2.8,
    sodium: 340,
    potassium: 120,
    fiber: 1.1,
  },
  {
    name: "Honey / Maple Syrup",
    aliases: ["honey", "maple syrup", "sugar"],
    defaultUnitGrams: 21,
    tbspGrams: 21,
    tspGrams: 7,
    kcal: 304,
    protein: 0.3,
    carbs: 82.4,
    fat: 0,
    sodium: 4,
    potassium: 52,
    fiber: 0.2,
  },
];

const NUMBER_WORDS: Record<string, number> = {
  quarter: 0.25,
  half: 0.5,
  one: 1,
  two: 2,
  three: 3,
  four: 4,
  five: 5,
  six: 6,
  seven: 7,
  eight: 8,
  a: 1,
  an: 1,
};

const ROUND1 = (n: number) => Math.round(n * 10) / 10;

export function sanitizeParsedFoodItems(items: unknown[]): ParsedFoodItem[] {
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

  // Direct metric weight/volume match: e.g. "150g", "200 grams", "4 oz", "250 ml", "0.5 kg"
  const metricMatch = /(\d+(?:\.\d+)?)\s*(kg|grams?|g|oz|ounces?|ml|liters?|l)\b/i.exec(lower);
  if (metricMatch) {
    const val = parseFloat(metricMatch[1]);
    const unit = metricMatch[2].toLowerCase();
    if (unit === "kg") return val * 1000;
    if (unit.startsWith("oz") || unit.startsWith("ounce")) return val * 28.35;
    if (unit === "l" || unit.startsWith("liter")) return val * 1000;
    return val;
  }

  // Extract leading quantity (digits, fractions like 1/2, or number words), stripping percentages like "2%"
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

  // Check size modifiers
  let sizeMultiplier = 1;
  if (/\bsmall\b/i.test(lower)) sizeMultiplier = 0.8;
  else if (/\blarge\b/i.test(lower)) sizeMultiplier = 1.15;

  // Check culinary units
  if (/\b(tbsp|tablespoons?)\b/i.test(lower)) {
    return qty * (entry.tbspGrams ?? 15);
  }
  if (/\b(tsp|teaspoons?)\b/i.test(lower)) {
    return qty * (entry.tspGrams ?? 5);
  }
  if (/\b(cups?|bowls?|glass(?:es)?|mugs?)\b/i.test(lower)) {
    return qty * (entry.cupGrams ?? entry.defaultUnitGrams) * sizeMultiplier;
  }
  if (/\bslices?\b/i.test(lower)) {
    return qty * (entry.sliceGrams ?? entry.defaultUnitGrams);
  }
  if (/\bscoops?\b/i.test(lower)) {
    return qty * (entry.scoopGrams ?? entry.defaultUnitGrams);
  }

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

function titleCase(str: string): string {
  return str
    .replace(/\s+/g, " ")
    .trim()
    .replace(/\b\w/g, (c) => c.toUpperCase());
}

/**
 * Deterministic USDA-backed parser used when GEMINI_API_KEY is not configured or unavailable.
 */
export function parseFoodPromptLocally(foodPrompt: string): ParsedFoodItem[] {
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
      const cleanedName = titleCase(
        clause.replace(/\b\d+(?:\.\d+)?\s*(?:kg|grams?|g|oz|ml|cups?|tbsp|tsp|slices?)?\b/gi, "")
      );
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

export interface LocalAnalyzerPayload {
  profile: MetabolicProfile;
  stateCalcs: MetabolicCalculations;
  nutritionLogs: NutritionLog[];
  hydrationLogs: HydrationLog[];
  steps: number;
  screenTime: number;
  deviceType: string;
  minutesSinceLastDrink: number;
  alarmActive: boolean;
  isSimple: boolean;
  wakingHourStart?: number;
  wakingHourEnd?: number;
  reminderIntervalMins?: number;
  localHour?: number;
}

/**
 * Deterministic physiological & chronobiological state auditor used when Gemini API is unavailable.
 */
export function analyzeHealthLocally(payload: LocalAnalyzerPayload): HealthAnalysisResult {
  const {
    profile,
    stateCalcs,
    nutritionLogs = [],
    hydrationLogs = [],
    steps = 0,
    screenTime = 0,
    minutesSinceLastDrink = 0,
    alarmActive = true,
    isSimple = true,
    wakingHourStart = 8,
    wakingHourEnd = 22,
    reminderIntervalMins = 120,
    localHour,
  } = payload;

  const totalKcal = nutritionLogs.reduce((s, x) => s + (Number(x.energy_kilocalories) || 0), 0);
  const totalProtein = nutritionLogs.reduce((s, x) => s + (Number(x.protein_grams) || 0), 0);
  const totalSodium = nutritionLogs.reduce((s, x) => s + (Number(x.sodium_mg) || 0), 0);
  const totalFiber = nutritionLogs.reduce((s, x) => s + (Number(x.dietary_fiber_g) || 0), 0);
  const totalWaterMl = hydrationLogs.reduce((s, x) => s + (Number(x.volume_ml) || 0), 0);
  const sodiumLimitMg = stateCalcs.sodiumLimitMg || 2300;
  const fiberTargetGrams = stateCalcs.fiberTargetGrams || 28;

  // Time-of-day pace factor (0.25 early morning -> 1.0 by evening) using caller's local hour
  const currentHour =
    typeof localHour === "number" && Number.isFinite(localHour) && localHour >= 0 && localHour <= 23
      ? Math.floor(localHour)
      : new Date().getHours();
  const windowSpan =
    wakingHourEnd > wakingHourStart
      ? Math.max(4, wakingHourEnd - wakingHourStart)
      : wakingHourEnd < wakingHourStart
        ? Math.max(4, 24 - wakingHourStart + wakingHourEnd)
        : 14;
  const rawElapsed =
    wakingHourEnd >= wakingHourStart
      ? currentHour - wakingHourStart
      : currentHour >= wakingHourStart
        ? currentHour - wakingHourStart
        : 24 - wakingHourStart + currentHour;
  const elapsedHours = Math.max(1, Math.min(windowSpan, rawElapsed));
  const dayPace = Math.min(1, Math.max(0.25, elapsedHours / windowSpan));

  const expectedKcalSoFar = stateCalcs.targetKcal * dayPace;
  const expectedWaterSoFar = stateCalcs.hydrationTargetMl * dayPace;
  const expectedProteinSoFar = stateCalcs.proteinGrams * dayPace;

  // Component scores (total = 100)
  const kcalRatio = expectedKcalSoFar > 0 ? totalKcal / expectedKcalSoFar : 1;
  const kcalScore =
    totalKcal === 0
      ? 12
      : kcalRatio <= 1.15
        ? Math.round(30 * Math.min(1, kcalRatio / 0.85))
        : Math.max(8, Math.round(30 - (kcalRatio - 1.15) * 35));

  const proteinRatio = expectedProteinSoFar > 0 ? totalProtein / expectedProteinSoFar : 1;
  const proteinScore = Math.round(25 * Math.min(1, proteinRatio));

  const waterRatio = expectedWaterSoFar > 0 ? totalWaterMl / expectedWaterSoFar : 1;
  const waterScore = Math.round(25 * Math.min(1, waterRatio));

  const stepsScore = Math.round(12 * Math.min(1, steps / Math.max(4000, 8000 * dayPace)));
  const screenScore = screenTime <= 5 ? 8 : Math.max(0, Math.round(8 - (screenTime - 5) * 2.5));

  const score = Math.max(1, Math.min(100, kcalScore + proteinScore + waterScore + stepsScore + screenScore));

  let statusLabel = "Stable Equilibrium";
  if (score >= 85) statusLabel = isSimple ? "Great Daily Balance" : "Optimal Metabolic Coherence";
  else if (score >= 65) statusLabel = isSimple ? "On Track" : "Stable Bio-Regulation";
  else if (minutesSinceLastDrink >= reminderIntervalMins) statusLabel = isSimple ? "Hydration Needed" : "Osmotic Fluid Deficit";
  else if (totalKcal === 0 && totalWaterMl === 0) statusLabel = isSimple ? "Awaiting Daily Logs" : "Baseline Telemetry Pending";
  else statusLabel = isSimple ? "Needs Adjustment" : "Sub-Optimal Energy Alignment";

  const stepBurnEstimate = Math.round(steps * Math.max(40, profile.weight_kg || 70) * 0.00055);
  const calorieDiff = Math.round(stateCalcs.targetKcal - totalKcal);

  const thermodynamicInsight = isSimple
    ? `You have logged ${Math.round(totalKcal)} kcal out of your ${stateCalcs.targetKcal} kcal daily target (${calorieDiff >= 0 ? `${calorieDiff} kcal remaining` : `${Math.abs(calorieDiff)} kcal over`}) alongside ${steps.toLocaleString()} steps (~${stepBurnEstimate} kcal activity burn). Your water intake is ${(totalWaterMl / 1000).toFixed(2)} L of your ${(stateCalcs.hydrationTargetMl / 1000).toFixed(2)} L goal.`
    : `Logged energy intake (${Math.round(totalKcal)} kcal) represents ${Math.round((totalKcal / Math.max(1, stateCalcs.targetKcal)) * 100)}% of the ${stateCalcs.targetKcal} kcal ${profile.clinical_goal.replace("_", " ")} target against a ${stateCalcs.tdee} kcal TDEE, supplemented by ~${stepBurnEstimate} kcal from ${steps.toLocaleString()} steps. Protein synthesis coverage sits at ${Math.round(totalProtein)}g / ${stateCalcs.proteinGrams}g with ${Math.round(totalWaterMl)} mL / ${stateCalcs.hydrationTargetMl} mL total fluid volume.`;

  const recommendations: string[] = [];
  if (totalProtein < stateCalcs.proteinGrams * 0.8) {
    const proteinGap = Math.max(10, Math.round(stateCalcs.proteinGrams - totalProtein));
    recommendations.push(
      isSimple
        ? `Add about ${proteinGap}g of lean protein (like chicken, Greek yogurt, eggs, or lentils) across your next meals to protect muscle recovery.`
        : `Close the ${proteinGap}g protein deficit via high-leucine whole sources (25-35g per bolus) to support muscle protein synthesis.`
    );
  } else {
    recommendations.push(
      isSimple
        ? `Your protein intake (${Math.round(totalProtein)}g) is right on pace—keep spacing protein evenly across meals.`
        : `Maintain current amino-acid distribution (${Math.round(totalProtein)}g logged against ${stateCalcs.proteinGrams}g target).`
    );
  }

  const needsWater = totalWaterMl < stateCalcs.hydrationTargetMl * 0.85;
  const highSodium = totalSodium > sodiumLimitMg;
  const lowFiber = totalKcal >= 600 && totalFiber < fiberTargetGrams * 0.6;

  if (needsWater) {
    const waterGap = Math.max(250, Math.round(stateCalcs.hydrationTargetMl - totalWaterMl));
    recommendations.push(
      isSimple
        ? `Drink roughly ${waterGap} mL more water over the rest of the day in 250-350 mL glasses.`
        : `Replenish ${waterGap} mL of fluid across the remaining waking window to reach ${stateCalcs.hydrationTargetMl} mL osmoregulatory parity.`
    );
  }
  if (highSodium) {
    recommendations.push(
      isSimple
        ? `Sodium is high today (${Math.round(totalSodium)} mg). Choose lower-salt fresh foods and potassium-rich produce for your next meal.`
        : `Sodium load (${Math.round(totalSodium)} mg) exceeds the ${sodiumLimitMg} mg guideline; counter-balance with potassium-dense vegetables and extra water.`
    );
  } else if (lowFiber) {
    recommendations.push(
      isSimple
        ? `Fiber is a bit low (${totalFiber.toFixed(1)}g). Add berries, vegetables, oats, or beans to support digestion and fullness.`
        : `Increase fermentable fiber intake (currently ${totalFiber.toFixed(1)}g toward ${fiberTargetGrams}g target) to stabilize glycemic kinetics.`
    );
  } else if (!needsWater) {
    recommendations.push(
      isSimple
        ? `Sodium (${Math.round(totalSodium)} mg) and fiber (${totalFiber.toFixed(1)}g) are in a healthy range today.`
        : `Electrolyte and dietary fiber ratios (${Math.round(totalSodium)} mg Na, ${totalFiber.toFixed(1)}g fiber) remain within clinical thresholds.`
    );
  }

  if (steps < 7000) {
    recommendations.push(
      isSimple
        ? `A brisk 15-20 minute walk will add ~2,000 steps and help offset ${screenTime.toFixed(1)}h of screen time.`
        : `Insert a 20-minute Zone 2 walk (~2,000 steps) to elevate NEAT expenditure and attenuate ${screenTime.toFixed(1)}h sedentary screen exposure.`
    );
  } else {
    recommendations.push(
      isSimple
        ? `Great step count (${steps.toLocaleString()})! Take brief 5-minute eye breaks if screen time goes past 5 hours.`
        : `Somatic activity (${steps.toLocaleString()} steps) is strong; apply 20-20-20 visual breaks during extended ${screenTime.toFixed(1)}h screen blocks.`
    );
  }

  const alarmAnalysis = !alarmActive
    ? isSimple
      ? "Hydration reminders are currently paused. Enable them in the Water tab if you tend to forget drinking between meals."
      : `Hydration reminder loop is paused; manual fluid logging remains active (${totalWaterMl} mL recorded today).`
    : minutesSinceLastDrink >= reminderIntervalMins
      ? isSimple
        ? `It has been ${minutesSinceLastDrink} minutes since your last drink (past your ${reminderIntervalMins}-minute reminder). Have a 250-350 mL glass of water now.`
        : `Reminder threshold breached: ${minutesSinceLastDrink} min elapsed vs ${reminderIntervalMins} min cadence. Ingest 300 mL immediately to reset the timer.`
      : isSimple
        ? `Hydration timing looks good—your last drink was ${minutesSinceLastDrink} minutes ago, well within your ${reminderIntervalMins}-minute reminder window.`
        : `Osmotic cadence compliant: ${minutesSinceLastDrink} min elapsed since last fluid intake (alarm threshold: ${reminderIntervalMins} min).`;

  const expertPlanning = [
    {
      timeOfDay: "Morning",
      plan: isSimple
        ? "Start with 350-500 mL water and a protein-rich breakfast (25-35g protein) within 90 minutes of waking."
        : "Initiate morning rehydration (400-500 mL) and anchor circadian protein synthesis with 30g+ high-bioavailability protein.",
    },
    {
      timeOfDay: "Midday",
      plan: isSimple
        ? "Take a 10-15 minute walk after lunch and pair carbs with lean protein and vegetables."
        : "Pair complex carbohydrates with fiber and lean protein; execute a 10-minute postprandial walk to blunt glucose excursion.",
    },
    {
      timeOfDay: "Afternoon",
      plan: isSimple
        ? `Keep a water bottle nearby to stay ahead of your ${reminderIntervalMins}-minute reminder and stretch away from screens.`
        : `Maintain ${reminderIntervalMins}-minute hydration cadence and perform a 5-minute mobility break away from blue-light displays.`,
    },
    {
      timeOfDay: "Evening",
      plan: isSimple
        ? "Finish dinner 2-3 hours before bed and dim screens in the final hour for better sleep recovery."
        : `Complete final caloric intake 2-3 hours prior to ${wakingHourEnd}:00 wind-down and reduce screen luminance to protect melatonin onset.`,
    },
  ];

  return {
    score,
    statusLabel,
    thermodynamicInsight,
    recommendations,
    expertPlanning,
    alarmAnalysis,
  };
}
