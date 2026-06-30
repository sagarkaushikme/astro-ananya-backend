export type OrderStatus =
  | "payment_pending"
  | "payment_confirmed"
  | "astrologer_assigned"
  | "chart_analysis"
  | "reading_in_progress"
  | "delivered"
  | "failed";

export type PackageType =
  | "lucky_number"
  | "daily_reading"
  | "weekly_rashifal"
  | "love_marriage"
  | "career_job"
  | "full_kundli"
  | "annual_prediction";

export type FocusArea =
  | "Love & Marriage"
  | "Career & Finance"
  | "Health"
  | "General Life"
  | "Family";

export interface BirthDetailsInput {
  full_name: string;
  date_of_birth: string;
  time_of_birth: string;
  time_approximate: boolean;
  place_of_birth: string;
  latitude?: number;
  longitude?: number;
  timezone?: string;
  gender: string;
  email: string;
  whatsapp_number: string;
  main_question: string;
  focus_area: FocusArea;
  relationship_status?: string;
  occupation?: string;
}

export interface CreateOrderInput extends BirthDetailsInput {
  package_type: PackageType;
}

export interface PlanetPosition {
  sign: string;
  house: number;
  degree: number;
  retrograde?: boolean;
  nakshatra?: string;
  pada?: number;
}

export interface BirthChart {
  ascendant: { sign: string; degree: number };
  moon: PlanetPosition;
  sun: PlanetPosition;
  mars: PlanetPosition;
  mercury: PlanetPosition;
  jupiter: PlanetPosition;
  venus: PlanetPosition;
  saturn: PlanetPosition;
  rahu: PlanetPosition;
  ketu: PlanetPosition;
  current_mahadasha: { planet: string; started: string; ends: string };
  current_antardasha: { planet: string; started: string; ends: string };
  houses: Record<number, string[]>;
  time_approximate: boolean;
  calculated_at: string;
}

export interface OrderRecord {
  id: string;
  razorpay_order_id: string | null;
  razorpay_payment_id: string | null;
  package_type: PackageType;
  amount: number;
  order_status: OrderStatus;
  status_updated_at: string;
  created_at: string;
}

export interface BirthDetailsRecord extends BirthDetailsInput {
  id: string;
  order_id: string;
}
