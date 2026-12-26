import { MetabolicProfile } from "../types";

export function calculateAge(dobString: string): number {
  if (!dobString) return 30;
  const match = /^(\d{4})-(\d{2})-(\d{2})/.exec(dobString.trim());
  const today = new Date();
  let birthYear: number;
  let birthMonth: number;
  let birthDay: number;

  if (match) {
    birthYear = Number(match[1]);
    birthMonth = Number(match[2]) - 1;
    birthDay = Number(match[3]);
  } else {
    const birthDate = new Date(dobString);
    if (isNaN(birthDate.getTime())) return 30;
    birthYear = birthDate.getFullYear();
    birthMonth = birthDate.getMonth();
    birthDay = birthDate.getDate();
  }

  let age = today.getFullYear() - birthYear;
  const monthDiff = today.getMonth() - birthMonth;
  if (monthDiff < 0 || (monthDiff === 0 && today.getDate() < birthDay)) {
    age--;
  }

  if (isNaN(age) || age < 0) return 30;
  return Math.min(110, Math.max(13, age));
}

export type BMICategory = "Underweight" | "Normal" | "Overweight" | "Obese";

export interface MetabolicCalculations {
  age: number;
  bmi: number;
  bmiCategory: BMICategory;
  bmr: number;
  tdee: number;
  targetKcal: number;
  safetyFloorApplied: boolean;
  proteinFactorUsed: number;
  proteinGrams: number;
  proteinKcal: number;
  fatGrams: number;
  fatKcal: number;
  carbGrams: number;
  carbKcal: number;
  hydrationTargetMl: number;
  fiberTargetGrams: number;
  sodiumLimitMg: number;
  potassiumTargetMg: number;
  estimatedWeeklyWeightChangeKg: number;
}

function getBmiCategory(bmi: number): BMICategory {
  if (bmi < 18.5) return "Underweight";
  if (bmi < 25) return "Normal";
  if (bmi < 30) return "Overweight";
  return "Obese";
}

export function computeMetabolicState(profile: MetabolicProfile): MetabolicCalculations {
  const age = calculateAge(profile.dob);
  const weight = Number.isFinite(profile.weight_kg) ? Math.max(25, Math.min(350, profile.weight_kg)) : 70;
  const height = Number.isFinite(profile.height_cm) ? Math.max(100, Math.min(250, profile.height_cm)) : 170;
  const activityTier = Number.isFinite(profile.activity_tier) ? profile.activity_tier : 1.375;
  const { biological_sex, clinical_goal } = profile;

  const heightMeters = height / 100;
  const rawBmi = weight / (heightMeters * heightMeters);
  const bmi = Math.round(rawBmi * 10) / 10;
  const bmiCategory = getBmiCategory(bmi);

  // 1. Mifflin-St Jeor Equation for baseline BMR
  const bmr =
    biological_sex === "male"
      ? 10 * weight + 6.25 * height - 5 * age + 5
      : 10 * weight + 6.25 * height - 5 * age - 161;

  // 2. Total Daily Energy Expenditure (TDEE)
  const tdee = bmr * activityTier;

  // 3. Target Energy Intake & Evidence-Based Protein Factor
  let calorieOffset = 0;
  let baseProteinFactor = 1.6;

  if (clinical_goal === "aggressive_deficit") {
    calorieOffset = -500;
    baseProteinFactor = 2.0;
  } else if (clinical_goal === "moderate_deficit") {
    calorieOffset = -300;
    baseProteinFactor = 2.0;
  } else if (clinical_goal === "clean_bulk") {
    calorieOffset = 250;
    baseProteinFactor = 1.8;
  } else if (clinical_goal === "aggressive_surplus") {
    calorieOffset = 500;
    baseProteinFactor = 1.8;
  }

  const rawTarget = tdee + calorieOffset;
  const minFloor = biological_sex === "male" ? 1500 : 1200;
  const safetyFloorApplied = rawTarget < minFloor;
  const targetKcal = Math.round(Math.max(minFloor, rawTarget));

  // 4. Macronutrient Partitioning
  // For high BMI (> 27.5), scale protein by Devine Adjusted Body Weight so targets remain physiologically realistic.
  let referenceWeightForProtein = weight;
  if (rawBmi > 27.5) {
    const devineIbw =
      biological_sex === "male"
        ? 50 + 0.9 * (height - 152.4)
        : 45.5 + 0.9 * (height - 152.4);
    const boundedIbw = Math.max(45, devineIbw);
    referenceWeightForProtein = Math.min(weight, boundedIbw + 0.4 * Math.max(0, weight - boundedIbw));
  }

  // Ensure protein does not exceed 40% of total target energy so fat + carbs remain viable
  // Enforce exact Atwater energy conservation: proteinKcal + fatKcal + carbKcal === targetKcal
  const maxProteinKcal = targetKcal * 0.4;
  const desiredProteinKcal = baseProteinFactor * referenceWeightForProtein * 4;
  const rawProteinGrams = Math.min(desiredProteinKcal, maxProteinKcal) / 4;
  const proteinGrams = Math.round(rawProteinGrams * 10) / 10;
  const proteinKcal = Math.round(proteinGrams * 4);
  const proteinFactorUsed = Math.round((proteinGrams / weight) * 10) / 10;

  // Fats: 25% of target energy intake
  const fatGrams = Math.round(((targetKcal * 0.25) / 9) * 10) / 10;
  const fatKcal = Math.round(fatGrams * 9);

  // Carbs: remaining caloric budget
  const carbKcal = Math.max(0, targetKcal - proteinKcal - fatKcal);
  const carbGrams = Math.round((carbKcal / 4) * 10) / 10;

  // 5. Hydration Calculus: 35 mL/kg (adjusted body weight when BMI > 30) + activity sweat allowance, bounded to 1.5L - 4.5L
  let activityHydrationBonus = 0;
  if (activityTier >= 1.725) {
    activityHydrationBonus = 900;
  } else if (activityTier >= 1.55) {
    activityHydrationBonus = 500;
  } else if (activityTier >= 1.375) {
    activityHydrationBonus = 250;
  }
  const hydrationWeight = rawBmi > 30 ? referenceWeightForProtein : weight;
  const rawHydrationMl = hydrationWeight * 35 + activityHydrationBonus;
  const hydrationTargetMl = Math.min(4500, Math.max(1500, rawHydrationMl));

  // 6. Micronutrient & Trajectory Benchmarks
  const roundedTdee = Math.round(tdee);
  const fiberTargetGrams = Math.max(25, Math.round((targetKcal / 1000) * 14));
  const sodiumLimitMg = 2300;
  const potassiumTargetMg = biological_sex === "male" ? 3400 : 2600;
  const estimatedWeeklyWeightChangeKg = Number((((targetKcal - roundedTdee) * 7) / 7700).toFixed(2));

  return {
    age,
    bmi,
    bmiCategory,
    bmr: Math.round(bmr),
    tdee: roundedTdee,
    targetKcal,
    safetyFloorApplied,
    proteinFactorUsed,
    proteinGrams,
    proteinKcal,
    fatGrams,
    fatKcal,
    carbGrams,
    carbKcal,
    hydrationTargetMl: Math.round(hydrationTargetMl),
    fiberTargetGrams,
    sodiumLimitMg,
    potassiumTargetMg,
    estimatedWeeklyWeightChangeKg,
  };
}
