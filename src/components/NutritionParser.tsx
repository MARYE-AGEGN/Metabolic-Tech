import React, { useState } from "react";
import { ParsedFoodItem, NutritionLog } from "../types";
import { parseFoodPromptLocally } from "../lib/nutritionFallback";
import { Sparkles, Loader2, Play, Plus, Edit2, Trash2, Check, AlertCircle } from "lucide-react";

interface NutritionParserProps {
  onCommitLogs: (logs: Omit<NutritionLog, "id">[]) => void;
  uxMode?: "simple" | "expert";
}

export default function NutritionParser({ onCommitLogs, uxMode = "simple" }: NutritionParserProps) {
  const [foodPrompt, setFoodPrompt] = useState("");
  const [isProcessing, setIsProcessing] = useState(false);
  const [parsedItems, setParsedItems] = useState<ParsedFoodItem[]>([]);
  const [editIndex, setEditIndex] = useState<number | null>(null);
  const [editItem, setEditItem] = useState<ParsedFoodItem | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [loadingStep, setLoadingStep] = useState(0);

  const isSimple = uxMode === "simple";

  const stepsList = [
    "Parsing meal description...",
    "Splitting compound ingredients...",
    "Matching USDA FoodData Central nutrients...",
    "Computing macros and electrolytes...",
  ];

  const startAnalysis = async () => {
    if (!foodPrompt.trim()) return;
    setIsProcessing(true);
    setErrorMessage(null);
    setParsedItems([]);

    let stepCount = 0;
    setLoadingStep(0);
    const interval = setInterval(() => {
      stepCount = (stepCount + 1) % stepsList.length;
      setLoadingStep(stepCount);
    }, 1400);

    try {
      const response = await fetch("/api/nutrition/parse", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ foodPrompt }),
      });

      if (!response.ok) {
        if (response.status >= 400 && response.status < 404) {
          const errorData = await response.json().catch(() => ({}));
          throw new Error(errorData.error || "Invalid meal input.");
        }
        setParsedItems(parseFoodPromptLocally(foodPrompt));
        return;
      }

      const data = await response.json();
      if (Array.isArray(data)) {
        setParsedItems(data);
      } else {
        setParsedItems(parseFoodPromptLocally(foodPrompt));
      }
    } catch (err: any) {
      if (err?.message && err.message.includes("foodPrompt")) {
        setErrorMessage(err.message);
      } else {
        setParsedItems(parseFoodPromptLocally(foodPrompt));
      }
    } finally {
      clearInterval(interval);
      setIsProcessing(false);
    }
  };

  const handleEditRow = (index: number) => {
    setEditIndex(index);
    setEditItem({ ...parsedItems[index] });
  };

  const handleSaveRow = (index: number) => {
    if (!editItem) return;
    const updated = [...parsedItems];
    updated[index] = editItem;
    setParsedItems(updated);
    setEditIndex(null);
    setEditItem(null);
  };

  const handleDeleteRow = (index: number) => {
    const updated = parsedItems.filter((_, i) => i !== index);
    setParsedItems(updated);
    if (editIndex === index) {
      setEditIndex(null);
      setEditItem(null);
    }
  };

  const handleAddBlankRow = () => {
    const blank: ParsedFoodItem = {
      standardized_food_item: "Custom Food Item",
      serving_mass_grams: 100,
      energy_kilocalories: 100,
      protein_grams: 5,
      carbohydrate_grams: 10,
      lipid_fats_grams: 2,
      sodium_mg: 50,
      potassium_mg: 150,
      dietary_fiber_g: 1,
    };
    const next = [...parsedItems, blank];
    setParsedItems(next);
    setEditIndex(next.length - 1);
    setEditItem(blank);
  };

  const handleCommit = () => {
    if (parsedItems.length === 0) return;
    const nowStr = new Date().toISOString();
    const logsToCommit = parsedItems.map((item) => ({
      ...item,
      timestamp: nowStr,
    }));
    onCommitLogs(logsToCommit);
    setFoodPrompt("");
    setParsedItems([]);
  };

  const updateEditField = (field: keyof ParsedFoodItem, value: string) => {
    if (!editItem) return;
    if (field === "standardized_food_item") {
      setEditItem({ ...editItem, standardized_food_item: value });
    } else {
      const num = parseFloat(value);
      setEditItem({
        ...editItem,
        [field]: Number.isFinite(num) && num >= 0 ? num : 0,
      });
    }
  };

  const stagedTotals = parsedItems.reduce(
    (acc, item) => ({
      mass: acc.mass + item.serving_mass_grams,
      kcal: acc.kcal + item.energy_kilocalories,
      protein: acc.protein + item.protein_grams,
      carbs: acc.carbs + item.carbohydrate_grams,
      fats: acc.fats + item.lipid_fats_grams,
      sodium: acc.sodium + item.sodium_mg,
      potassium: acc.potassium + item.potassium_mg,
      fiber: acc.fiber + item.dietary_fiber_g,
    }),
    { mass: 0, kcal: 0, protein: 0, carbs: 0, fats: 0, sodium: 0, potassium: 0, fiber: 0 }
  );

  return (
    <div
      className="bg-slate-900 border border-slate-800 rounded-2xl p-6 shadow-xl space-y-6"
      id="organic-nutrition-parser"
    >
      <div>
        <h2 className="text-xl font-bold text-slate-100 tracking-tight flex items-center gap-2">
          <Sparkles className="h-5 w-5 text-emerald-400" />
          {isSimple ? "Natural Language Meal Logger" : "Unstructured Nutrition Parser"}
        </h2>
        <p className="text-sm text-slate-400 mt-1">
          {isSimple
            ? "Describe what you ate in plain English and we'll break it down into calories, protein, carbs, fats, and minerals."
            : "Parse compound meals into structured USDA FoodData Central nutrient rows with Gemini AI and local estimator fallback."}
        </p>
      </div>

      <div className="space-y-3">
        <textarea
          rows={3}
          className="w-full bg-slate-950 border border-slate-800 rounded-xl px-4 py-3 text-slate-100 placeholder-slate-600 focus:outline-none focus:border-emerald-500 font-sans text-sm focus:ring-1 focus:ring-emerald-500"
          placeholder="Example: '2 large scrambled eggs, 150g grilled chicken breast, 1 cup cooked brown rice, and half an avocado'"
          value={foodPrompt}
          onChange={(e) => setFoodPrompt(e.target.value)}
          disabled={isProcessing}
        />

        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="text-xs text-slate-500 font-mono">
            USDA FoodData Central nutrient estimation
          </span>

          <button
            type="button"
            onClick={startAnalysis}
            disabled={isProcessing || !foodPrompt.trim()}
            className="bg-emerald-500 hover:bg-emerald-600 disabled:bg-slate-800 disabled:text-slate-600 text-slate-950 font-bold py-2 px-5 rounded-lg transition-all text-xs uppercase tracking-wider flex items-center gap-2 cursor-pointer"
          >
            {isProcessing ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" />
                Analyzing Meal...
              </>
            ) : (
              <>
                <Play className="h-3.5 w-3.5 fill-slate-950" />
                {isSimple ? "Analyze Meal" : "Parse Nutrition Log"}
              </>
            )}
          </button>
        </div>
      </div>

      {isProcessing && (
        <div className="bg-slate-950 border border-slate-850 rounded-xl p-8 flex flex-col items-center justify-center space-y-4">
          <Loader2 className="h-8 w-8 text-emerald-400 animate-spin" />
          <div className="text-center space-y-1">
            <span className="text-sm font-semibold text-slate-200 block">
              Analyzing meal composition...
            </span>
            <span className="text-xs text-emerald-400 font-mono tracking-wider animate-pulse uppercase">
              {stepsList[loadingStep]}
            </span>
          </div>
        </div>
      )}

      {errorMessage && (
        <div className="bg-red-950/40 border border-red-900/60 rounded-xl p-4 flex items-start gap-3">
          <AlertCircle className="h-5 w-5 text-red-400 shrink-0 mt-0.5" />
          <div>
            <h4 className="text-sm font-bold text-slate-200">Unable to Parse Meal</h4>
            <p className="text-xs text-red-300/80 mt-1">{errorMessage}</p>
          </div>
        </div>
      )}

      {!isProcessing && parsedItems.length > 0 && (
        <div className="space-y-4 antialiased animate-fadeIn" id="staging-table-overlay">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-800 pb-2.5">
            <div>
              <div className="flex items-center gap-2">
                <h3 className="text-sm font-bold text-slate-200 uppercase tracking-wider">
                  Meal Breakdown Preview
                </h3>
              </div>
              <p className="text-xs text-slate-500 mt-0.5">
                Review or edit serving sizes and nutrients before saving to your log.
              </p>
            </div>
            <button
              type="button"
              onClick={handleAddBlankRow}
              className="text-xs bg-slate-800 hover:bg-slate-700 text-slate-200 font-semibold py-1 px-3 rounded hover:text-white flex items-center gap-1.5 transition-all cursor-pointer"
            >
              <Plus className="h-3.5 w-3.5" /> Add Row
            </button>
          </div>

          <div className="overflow-x-auto border border-slate-800 rounded-lg">
            <table className="w-full text-left text-xs bg-slate-950 font-sans">
              <thead className="bg-slate-900 text-slate-400 uppercase tracking-widest text-[9px] border-b border-slate-800">
                <tr>
                  <th className="p-3">Food Item</th>
                  <th className="p-3 text-right">Mass (g)</th>
                  <th className="p-3 text-right">Energy (kcal)</th>
                  <th className="p-3 text-right">Protein (g)</th>
                  <th className="p-3 text-right">Carbs (g)</th>
                  <th className="p-3 text-right">Fats (g)</th>
                  <th className="p-3 text-right">Sodium (mg)</th>
                  <th className="p-3 text-right">Potassium (mg)</th>
                  <th className="p-3 text-right">Fiber (g)</th>
                  <th className="p-3 text-center">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-850 text-slate-300">
                {parsedItems.map((item, index) => {
                  const isEditing = editIndex === index;
                  return (
                    <tr key={index} className="hover:bg-slate-900/40">
                      {isEditing && editItem ? (
                        <>
                          <td className="p-2">
                            <input
                              type="text"
                              className="w-full bg-slate-900 border border-slate-700 rounded px-2 py-1 text-slate-100 font-medium"
                              value={editItem.standardized_food_item}
                              onChange={(e) => updateEditField("standardized_food_item", e.target.value)}
                            />
                          </td>
                          <td className="p-2 text-right">
                            <input
                              type="number"
                              min="0"
                              className="w-16 bg-slate-900 border border-slate-700 rounded px-2 py-1 text-slate-100 font-mono text-right"
                              value={editItem.serving_mass_grams}
                              onChange={(e) => updateEditField("serving_mass_grams", e.target.value)}
                            />
                          </td>
                          <td className="p-2 text-right">
                            <input
                              type="number"
                              min="0"
                              className="w-16 bg-slate-900 border border-slate-700 rounded px-2 py-1 text-slate-100 font-mono text-right"
                              value={editItem.energy_kilocalories}
                              onChange={(e) => updateEditField("energy_kilocalories", e.target.value)}
                            />
                          </td>
                          <td className="p-2 text-right">
                            <input
                              type="number"
                              min="0"
                              step="0.1"
                              className="w-14 bg-slate-900 border border-slate-700 rounded px-2 py-1 text-slate-100 font-mono text-right"
                              value={editItem.protein_grams}
                              onChange={(e) => updateEditField("protein_grams", e.target.value)}
                            />
                          </td>
                          <td className="p-2 text-right">
                            <input
                              type="number"
                              min="0"
                              step="0.1"
                              className="w-14 bg-slate-900 border border-slate-700 rounded px-2 py-1 text-slate-100 font-mono text-right"
                              value={editItem.carbohydrate_grams}
                              onChange={(e) => updateEditField("carbohydrate_grams", e.target.value)}
                            />
                          </td>
                          <td className="p-2 text-right">
                            <input
                              type="number"
                              min="0"
                              step="0.1"
                              className="w-14 bg-slate-900 border border-slate-700 rounded px-2 py-1 text-slate-100 font-mono text-right"
                              value={editItem.lipid_fats_grams}
                              onChange={(e) => updateEditField("lipid_fats_grams", e.target.value)}
                            />
                          </td>
                          <td className="p-2 text-right">
                            <input
                              type="number"
                              min="0"
                              className="w-16 bg-slate-900 border border-slate-700 rounded px-2 py-1 text-slate-100 font-mono text-right"
                              value={editItem.sodium_mg}
                              onChange={(e) => updateEditField("sodium_mg", e.target.value)}
                            />
                          </td>
                          <td className="p-2 text-right">
                            <input
                              type="number"
                              min="0"
                              className="w-16 bg-slate-900 border border-slate-700 rounded px-2 py-1 text-slate-100 font-mono text-right"
                              value={editItem.potassium_mg}
                              onChange={(e) => updateEditField("potassium_mg", e.target.value)}
                            />
                          </td>
                          <td className="p-2 text-right">
                            <input
                              type="number"
                              min="0"
                              step="0.1"
                              className="w-14 bg-slate-900 border border-slate-700 rounded px-2 py-1 text-slate-100 font-mono text-right"
                              value={editItem.dietary_fiber_g}
                              onChange={(e) => updateEditField("dietary_fiber_g", e.target.value)}
                            />
                          </td>
                          <td className="p-2 text-center flex items-center justify-center gap-1">
                            <button
                              type="button"
                              onClick={() => handleSaveRow(index)}
                              className="text-emerald-400 hover:text-emerald-300 p-1 bg-emerald-950/50 hover:bg-emerald-950 rounded border border-emerald-900 cursor-pointer"
                              title="Apply edits"
                            >
                              <Check className="h-3.5 w-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() => handleDeleteRow(index)}
                              className="text-red-400 hover:text-red-300 p-1 bg-red-950/50 hover:bg-red-950 rounded border border-red-900 cursor-pointer"
                              title="Discard row"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </button>
                          </td>
                        </>
                      ) : (
                        <>
                          <td className="p-3 font-semibold text-slate-200">
                            {item.standardized_food_item}
                          </td>
                          <td className="p-3 text-right font-mono">{item.serving_mass_grams}g</td>
                          <td className="p-3 text-right font-semibold font-mono text-emerald-400">
                            {item.energy_kilocalories}{" "}
                            <span className="text-[10px] text-slate-500 font-sans font-normal">
                              kcal
                            </span>
                          </td>
                          <td className="p-3 text-right font-mono text-red-400">
                            {item.protein_grams}g
                          </td>
                          <td className="p-3 text-right font-mono text-blue-400">
                            {item.carbohydrate_grams}g
                          </td>
                          <td className="p-3 text-right font-mono text-yellow-500">
                            {item.lipid_fats_grams}g
                          </td>
                          <td className="p-3 text-right font-mono">
                            {item.sodium_mg}{" "}
                            <span className="text-[10px] text-slate-500 font-sans">mg</span>
                          </td>
                          <td className="p-3 text-right font-mono">
                            {item.potassium_mg}{" "}
                            <span className="text-[10px] text-slate-500 font-sans">mg</span>
                          </td>
                          <td className="p-3 text-right font-mono">{item.dietary_fiber_g}g</td>
                          <td className="p-3 text-center flex items-center justify-center gap-1.5">
                            <button
                              type="button"
                              onClick={() => handleEditRow(index)}
                              className="text-slate-400 hover:text-slate-200 p-1 hover:bg-slate-800 rounded transition cursor-pointer"
                              title="Edit item"
                            >
                              <Edit2 className="h-3.5 w-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() => handleDeleteRow(index)}
                              className="text-red-400 hover:text-red-300 p-1 hover:bg-slate-800 rounded transition cursor-pointer"
                              title="Remove item"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </button>
                          </td>
                        </>
                      )}
                    </tr>
                  );
                })}
              </tbody>
              <tfoot className="bg-slate-900/70 border-t border-slate-800 font-mono text-xs font-bold text-slate-200">
                <tr>
                  <td className="p-3 uppercase text-[10px] text-slate-400">Meal Total</td>
                  <td className="p-3 text-right">{Math.round(stagedTotals.mass)}g</td>
                  <td className="p-3 text-right text-emerald-400">{Math.round(stagedTotals.kcal)} kcal</td>
                  <td className="p-3 text-right text-red-400">{stagedTotals.protein.toFixed(1)}g</td>
                  <td className="p-3 text-right text-blue-400">{stagedTotals.carbs.toFixed(1)}g</td>
                  <td className="p-3 text-right text-yellow-500">{stagedTotals.fats.toFixed(1)}g</td>
                  <td className="p-3 text-right">{Math.round(stagedTotals.sodium)} mg</td>
                  <td className="p-3 text-right">{Math.round(stagedTotals.potassium)} mg</td>
                  <td className="p-3 text-right">{stagedTotals.fiber.toFixed(1)}g</td>
                  <td className="p-3" />
                </tr>
              </tfoot>
            </table>
          </div>

          <div className="flex justify-end pt-2">
            <button
              type="button"
              onClick={handleCommit}
              disabled={editIndex !== null}
              className="bg-emerald-400 hover:bg-emerald-500 disabled:bg-slate-800 disabled:text-slate-500 text-slate-950 font-black px-6 py-2.5 rounded-xl uppercase text-xs tracking-wider shadow-lg shadow-emerald-400/10 flex items-center gap-2 transition cursor-pointer"
            >
              <Check className="h-4 w-4" />
              Save Items to Nutrition Log
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
