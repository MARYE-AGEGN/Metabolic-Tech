export type BiologicalSex = "male" | "female";

export type METActivityTier = 1.2 | 1.375 | 1.55 | 1.725;

export type ClinicalGoal =
  | "aggressive_deficit"
  | "moderate_deficit"
  | "maintenance"
  | "clean_bulk"
  | "aggressive_surplus";

export interface MetabolicProfile {
  name: string;
  dob: string; // YYYY-MM-DD
  biological_sex: BiologicalSex;
  height_cm: number;
  weight_kg: number;
  activity_tier: METActivityTier;
  clinical_goal: ClinicalGoal;
  created_at?: string;
  onboarded?: boolean;
  isAdmin?: boolean;
}

export interface ComplaintIssue {
  id: string;
  uid: string;
  name: string;
  email: string;
  category: "Device Connection" | "Web Interface Bug" | "Calculations & Analytics" | "General Feedback" | "Other";
  severity: "Low" | "Medium" | "High" | "Critical";
  title: string;
  description: string;
  status: "New" | "Investigating" | "Resolved";
  created_at: string;
  admin_notes?: string;
}

export interface UserAccount {
  uid: string;
  email: string;
  displayName: string;
  photoURL: string;
  phoneNumber?: string;
  sex?: string;
  created_at: string;
  onboarded: boolean;
  isAdmin?: boolean;
  metabolic_profile?: MetabolicProfile;
}

export interface ParsedFoodItem {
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

export interface NutritionLog extends ParsedFoodItem {
  id: string;
  timestamp: string; // ISO String
}

export interface HydrationLog {
  id: string;
  timestamp: string;
  volume_ml: number;
}

export interface WeightLog {
  id: string;
  date: string; // YYYY-MM-DD
  weight_kg: number;
}

export interface ActivityMetrics {
  dateKey: string; // YYYY-MM-DD
  steps: number;
  stepsGoal: number;
  screenTimeHours: number;
  screenTimeLimit: number;
}

export interface ActivityHistoryEntry {
  dateKey: string; // YYYY-MM-DD
  dateLabel: string;
  steps: number;
  screenTime: number;
  device: "mobile" | "desktop";
}

export interface HealthAnalysisResult {
  score: number;
  statusLabel: string;
  thermodynamicInsight: string;
  recommendations: string[];
  expertPlanning: { timeOfDay: string; plan: string }[];
  alarmAnalysis: string;
}
