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

function analyzeHealthLocally(payload: Record<string, any>) {
  const {
    profile = {},
    stateCalcs = {},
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

  const targetKcal = Number(stateCalcs.targetKcal) || 2000;
  const tdee = Number(stateCalcs.tdee) || targetKcal;
  const proteinTarget = Number(stateCalcs.proteinGrams) || 120;
  const hydrationTargetMl = Number(stateCalcs.hydrationTargetMl) || 2500;
  const fiberTargetGrams = Number(stateCalcs.fiberTargetGrams) || 28;
  const sodiumLimitMg = Number(stateCalcs.sodiumLimitMg) || 2300;
  const weightKg = Number(profile.weight_kg) || 70;
  const clinicalGoal = String(profile.clinical_goal || "maintenance").replace("_", " ");

  const logsN = Array.isArray(nutritionLogs) ? nutritionLogs : [];
  const logsH = Array.isArray(hydrationLogs) ? hydrationLogs : [];

  const totalKcal = logsN.reduce((s: number, x: any) => s + (Number(x?.energy_kilocalories) || 0), 0);
  const totalProtein = logsN.reduce((s: number, x: any) => s + (Number(x?.protein_grams) || 0), 0);
  const totalSodium = logsN.reduce((s: number, x: any) => s + (Number(x?.sodium_mg) || 0), 0);
  const totalFiber = logsN.reduce((s: number, x: any) => s + (Number(x?.dietary_fiber_g) || 0), 0);
  const totalWaterMl = logsH.reduce((s: number, x: any) => s + (Number(x?.volume_ml) || 0), 0);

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

  const expectedKcalSoFar = targetKcal * dayPace;
  const expectedWaterSoFar = hydrationTargetMl * dayPace;
  const expectedProteinSoFar = proteinTarget * dayPace;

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

  const stepBurnEstimate = Math.round(steps * Math.max(40, weightKg) * 0.00055);
  const calorieDiff = Math.round(targetKcal - totalKcal);

  const thermodynamicInsight = isSimple
    ? `You have logged ${Math.round(totalKcal)} kcal out of your ${targetKcal} kcal daily target (${calorieDiff >= 0 ? `${calorieDiff} kcal remaining` : `${Math.abs(calorieDiff)} kcal over`}) alongside ${Number(steps).toLocaleString()} steps (~${stepBurnEstimate} kcal activity burn). Your water intake is ${(totalWaterMl / 1000).toFixed(2)} L of your ${(hydrationTargetMl / 1000).toFixed(2)} L goal.`
    : `Logged energy intake (${Math.round(totalKcal)} kcal) represents ${Math.round((totalKcal / Math.max(1, targetKcal)) * 100)}% of the ${targetKcal} kcal ${clinicalGoal} target against a ${tdee} kcal TDEE, supplemented by ~${stepBurnEstimate} kcal from ${Number(steps).toLocaleString()} steps. Protein synthesis coverage sits at ${Math.round(totalProtein)}g / ${proteinTarget}g with ${Math.round(totalWaterMl)} mL / ${hydrationTargetMl} mL total fluid volume.`;

  const recommendations: string[] = [];
  if (totalProtein < proteinTarget * 0.8) {
    const proteinGap = Math.max(10, Math.round(proteinTarget - totalProtein));
    recommendations.push(
      isSimple
        ? `Add about ${proteinGap}g of lean protein (like chicken, Greek yogurt, eggs, or lentils) across your next meals to protect muscle recovery.`
        : `Close the ${proteinGap}g protein deficit via high-leucine whole sources (25-35g per bolus) to support muscle protein synthesis.`
    );
  } else {
    recommendations.push(
      isSimple
        ? `Your protein intake (${Math.round(totalProtein)}g) is right on pace—keep spacing protein evenly across meals.`
        : `Maintain current amino-acid distribution (${Math.round(totalProtein)}g logged against ${proteinTarget}g target).`
    );
  }

  const needsWater = totalWaterMl < hydrationTargetMl * 0.85;
  const highSodium = totalSodium > sodiumLimitMg;
  const lowFiber = totalKcal >= 600 && totalFiber < fiberTargetGrams * 0.6;

  if (needsWater) {
    const waterGap = Math.max(250, Math.round(hydrationTargetMl - totalWaterMl));
    recommendations.push(
      isSimple
        ? `Drink roughly ${waterGap} mL more water over the rest of the day in 250-350 mL glasses.`
        : `Replenish ${waterGap} mL of fluid across the remaining waking window to reach ${hydrationTargetMl} mL osmoregulatory parity.`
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
        ? `A brisk 15-20 minute walk will add ~2,000 steps and help offset ${Number(screenTime).toFixed(1)}h of screen time.`
        : `Insert a 20-minute Zone 2 walk (~2,000 steps) to elevate NEAT expenditure and attenuate ${Number(screenTime).toFixed(1)}h sedentary screen exposure.`
    );
  } else {
    recommendations.push(
      isSimple
        ? `Great step count (${Number(steps).toLocaleString()})! Take brief 5-minute eye breaks if screen time goes past 5 hours.`
        : `Somatic activity (${Number(steps).toLocaleString()} steps) is strong; apply 20-20-20 visual breaks during extended ${Number(screenTime).toFixed(1)}h screen blocks.`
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

export default async function handler(req: any, res: any) {
  try {
    if (req.method !== "POST") {
      res.setHeader("Allow", "POST");
      return res.status(405).json({ error: "Method Not Allowed" });
    }

    const body = parseBody(req);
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
    } = body;

    if (!profile || !stateCalcs) {
      return res.status(400).json({ error: "Missing mandatory profile or stateCalcs parameters" });
    }

    const totalKcal = Array.isArray(nutritionLogs)
      ? nutritionLogs.reduce((sum: number, item: any) => sum + (Number(item?.energy_kilocalories) || 0), 0)
      : 0;
    const totalProtein = Array.isArray(nutritionLogs)
      ? nutritionLogs.reduce((sum: number, item: any) => sum + (Number(item?.protein_grams) || 0), 0)
      : 0;
    const totalSodium = Array.isArray(nutritionLogs)
      ? nutritionLogs.reduce((sum: number, item: any) => sum + (Number(item?.sodium_mg) || 0), 0)
      : 0;
    const totalFiber = Array.isArray(nutritionLogs)
      ? nutritionLogs.reduce((sum: number, item: any) => sum + (Number(item?.dietary_fiber_g) || 0), 0)
      : 0;
    const totalWaterMl = Array.isArray(hydrationLogs)
      ? hydrationLogs.reduce((sum: number, item: any) => sum + (Number(item?.volume_ml) || 0), 0)
      : 0;

    const apiKey = getCleanGeminiKey();
    let fallbackReason = apiKey ? "unknown" : "no-key";

    if (apiKey) {
      const promptText = `Analyze the user's current health telemetry:
Local Time: ${localTimeStr || new Date().toLocaleTimeString()} (Waking window: ${wakingHourStart}:00 to ${wakingHourEnd}:00)
Profile: Name ${profile.name}, Sex: ${profile.biological_sex}, Weight: ${profile.weight_kg}kg, Height: ${profile.height_cm}cm, Goal: ${profile.clinical_goal}
Targets: BMR ${stateCalcs.bmr} kcal, TDEE ${stateCalcs.tdee} kcal, Calorie Target: ${stateCalcs.targetKcal} kcal, Protein Target: ${stateCalcs.proteinGrams}g, Carbs Target: ${stateCalcs.carbGrams}g, Fat Target: ${stateCalcs.fatGrams}g, Hydration Target: ${stateCalcs.hydrationTargetMl} mL
Today's Totals: ${Math.round(totalKcal)} kcal, ${totalProtein.toFixed(1)}g protein, ${Math.round(totalSodium)} mg sodium, ${totalFiber.toFixed(1)}g fiber, ${Math.round(totalWaterMl)} mL water
Logged Meals: ${JSON.stringify(Array.isArray(nutritionLogs) ? nutritionLogs.slice(0, 20) : [])}
Steps logged today: ${steps} steps
Screen time today: ${screenTime} hours
Detected Hardware: ${deviceType}
Minutes since last drink: ${minutesSinceLastDrink}m (Reminder interval: ${reminderIntervalMins}m, Alarms enabled: ${alarmActive})
Tone mode (isSimple): ${isSimple}`;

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
                  text: `You are 'Metabolic AI Advisor', an evidence-based nutritionist and metabolic health analyst. Evaluate caloric intake relative to the user's target (${stateCalcs.targetKcal} kcal) and time of day, protein intake, hydration vs ${stateCalcs.hydrationTargetMl} mL, sodium/fiber, steps, screen time, and the hydration reminder gap (${minutesSinceLastDrink} min vs ${reminderIntervalMins} min threshold). Do not include disclaimers about being an AI. Adjust vocabulary to be friendly and everyday when isSimple is true, or clinical and precise when false. Respond strictly in the requested JSON schema.`,
                },
              ],
            },
            contents: [{ role: "user", parts: [{ text: promptText }] }],
            generationConfig: {
              responseMimeType: "application/json",
              responseSchema: {
                type: "OBJECT",
                properties: {
                  score: { type: "NUMBER" },
                  statusLabel: { type: "STRING" },
                  thermodynamicInsight: { type: "STRING" },
                  recommendations: {
                    type: "ARRAY",
                    items: { type: "STRING" },
                  },
                  expertPlanning: {
                    type: "ARRAY",
                    items: {
                      type: "OBJECT",
                      properties: {
                        timeOfDay: { type: "STRING" },
                        plan: { type: "STRING" },
                      },
                      required: ["timeOfDay", "plan"],
                    },
                  },
                  alarmAnalysis: { type: "STRING" },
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
          console.warn(`Gemini health analyzer REST error (${GEMINI_MODEL}): HTTP ${geminiRes.status} ${errStatus} ${errMsg}`);
        } else {
          const data: any = await geminiRes.json();
          const textOutput: string | undefined = data?.candidates?.[0]?.content?.parts?.[0]?.text;
          if (!textOutput) {
            fallbackReason = "empty-response";
          } else {
            const parsedData = JSON.parse(textOutput.trim());
            res.setHeader("X-Analysis-Engine", "gemini");
            res.setHeader("X-Gemini-Model", GEMINI_MODEL);
            res.setHeader("X-Gemini-Fallback-Reason", "none");
            return res.status(200).json(parsedData);
          }
        }
      } catch (err: any) {
        fallbackReason =
          err?.name === "TimeoutError" || err?.name === "AbortError" ? "timeout" : "error";
        console.warn(`Gemini health analyzer failed (${GEMINI_MODEL}), using fallback:`, err);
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
    res.setHeader("X-Gemini-Fallback-Reason", fallbackReason);
    return res.status(200).json(fallbackResult);
  } catch (err: any) {
    console.error("Health analyzer handler error:", err);
    return res.status(500).json({ error: err?.message || "Failed to analyze health state" });
  }
}
