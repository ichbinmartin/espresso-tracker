export interface Coffee {
  id: string;
  user_id: string;
  roastery: string;
  name: string;
  roast_date: string;
  variety: string | null;
  created_at: string;
  updated_at: string;
}

export interface Shot {
  id: string;
  user_id: string;
  coffee_id: string;
  timestamp: string;
  grind_size: number;
  dose: number;
  duration: number;
  yield_grams: number;
  brew_ratio: number;
  created_at: string;
  updated_at: string;
  coffee?: Coffee;
}

export interface ShotFormData {
  coffee_id: string;
  timestamp: string;
  grind_size: number | null;
  dose: number | null;
  duration: number | null;
  yield_grams: number | null;
}

export interface CoffeeFormData {
  roastery: string;
  name: string;
  roast_date: string;
  variety: string;
}
