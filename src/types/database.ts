export type UserRole = 'farmer' | 'buyer' | 'expert' | 'service_provider' | 'admin';
export type SupportedLanguage = 'en' | 'te' | 'hi';

export interface NotificationPreferences {
  crop_followups: boolean;
  expert_responses: boolean;
  weather_alerts: boolean;
  farm_reminders: boolean;
  marketplace_enquiries: boolean;
  booking_updates: boolean;
  promotional: boolean;
}

export interface Profile {
  id: string;
  full_name: string;
  phone: string | null;
  email: string | null;
  preferred_language: SupportedLanguage;
  primary_role: UserRole;
  also_buyer: boolean;
  village: string | null;
  district: string | null;
  state: string | null;
  farm_size_acres: number | null;
  farming_experience_years: number | null;
  common_crops: string[];
  ai_memory_consent: boolean;
  onboarding_completed: boolean;
  avatar_url: string | null;
  is_suspended: boolean;
  notification_preferences?: NotificationPreferences;
  created_at: string;
  updated_at: string;
}

export interface Farm {
  id: number;
  farmer_id: string;
  name: string;
  village: string;
  district: string;
  state: string;
  area_acres: number | null;
  soil_type: string | null;
  soil_ph: number | null;
  irrigation_source: string | null;
  water_availability: string | null;
  notes: string | null;
  created_at: string;
  updated_at: string;
}

export interface FarmField {
  id: number;
  farm_id: number;
  farmer_id: string;
  name: string;
  area_acres: number | null;
  soil_type: string | null;
  irrigation_type: string | null;
  notes: string | null;
  created_at: string;
  updated_at: string;
}

export interface Crop {
  id: number;
  farm_id: number;
  field_id: number | null;
  farmer_id: string;
  crop_name: string;
  variety: string | null;
  cultivated_area_acres: number | null;
  sowing_date: string | null;
  expected_harvest_date: string | null;
  growth_stage: string;
  irrigation_method: string | null;
  status: string;
  notes: string | null;
  created_at: string;
  updated_at: string;
}

export interface CropScan {
  id: number;
  farmer_id: string;
  farm_id: number | null;
  field_id: number | null;
  crop_id: number | null;
  image_path: string;
  image_url: string;
  crop_name_input: string | null;
  plant_part: string | null;
  crop_age_days: number | null;
  growth_stage_input: string | null;
  symptom_description: string | null;
  symptoms_started_date: string | null;
  recent_weather: string | null;
  location_text: string | null;
  ai_identification: string | null;
  visible_symptoms: string[];
  possible_causes: string[];
  confidence_level: 'high' | 'medium' | 'low' | 'uncertain';
  uncertainty_notes: string | null;
  safe_next_steps: string[];
  when_to_consult_expert: string | null;
  follow_up_questions: string[];
  model_used: string | null;
  analysis_status: string;
  outcome_status?: string;
  followup_reminder_date?: string | null;
  created_at: string;
}

export interface CropScanFollowup {
  id: number;
  crop_scan_id: number;
  crop_id: number | null;
  farmer_id: string;
  image_path: string | null;
  observation_notes: string;
  farmer_status_note: 'monitoring' | 'looks_better' | 'looks_worse' | 'no_change' | 'resolved_by_expert';
  observed_at: string;
  created_at: string;
}

export interface AiConversation {
  id: number;
  user_id: string;
  title: string;
  language: SupportedLanguage;
  use_farm_memory: boolean;
  created_at: string;
  updated_at: string;
}

export interface AiSource {
  chunk_id?: number;
  document_id?: number;
  title: string;
  source_name: string;
  source_url?: string | null;
  source_type?: string;
  excerpt?: string;
}

export interface AiMessage {
  id: number;
  conversation_id: number;
  user_id: string;
  role: 'user' | 'assistant';
  content: string;
  sources: AiSource[];
  farm_context_used: Record<string, unknown> | null;
  model_used: string | null;
  feedback_status: string;
  feedback_note: string | null;
  created_at: string;
}

export interface FarmActivity {
  id: number;
  farm_id: number | null;
  crop_id: number | null;
  farmer_id: string;
  activity_type: string;
  activity_date: string;
  title: string;
  description: string | null;
  photo_url: string | null;
  created_at: string;
}

export interface FarmExpense {
  id: number;
  farm_id: number | null;
  crop_id: number | null;
  farmer_id: string;
  entry_type: 'expense' | 'income';
  category: string;
  amount_inr: number;
  entry_date: string;
  description: string | null;
  attachment_url: string | null;
  created_at: string;
}

export interface ExpertProfile {
  id: number;
  user_id: string;
  qualification: string;
  organization: string | null;
  specialization_areas: string[];
  languages: string[];
  district: string | null;
  state: string | null;
  bio: string | null;
  credential_doc_url: string | null;
  verification_status: 'pending' | 'verified' | 'rejected' | 'suspended';
  verified_by: string | null;
  verified_at: string | null;
  verification_notes: string | null;
  created_at: string;
  updated_at: string;
  public_profile?: {
    full_name: string;
    district: string | null;
    state: string | null;
    avatar_url: string | null;
  } | null;
}

export interface ExpertQuery {
  id: number;
  farmer_id: string;
  farm_id: number | null;
  crop_id: number | null;
  crop_scan_id: number | null;
  assigned_expert_id: string | null;
  subject: string;
  description: string;
  crop_name: string | null;
  location_text: string | null;
  photo_urls: string[];
  status: string;
  save_to_farm_memory: boolean;
  created_at: string;
  updated_at: string;
}

export interface ExpertResponse {
  id: number;
  query_id: number;
  author_id: string;
  response_text: string;
  recommendations: string | null;
  is_flagged: boolean;
  created_at: string;
}

export interface WeatherPayload {
  provider: string;
  resolved_location: string;
  latitude: number;
  longitude: number;
  observed_time: string;
  current: {
    time?: string;
    temperature_2m?: number;
    relative_humidity_2m?: number;
    precipitation?: number;
    rain?: number;
    wind_speed_10m?: number;
    weather_code?: number;
  } | null;
  daily: {
    time?: string[];
    temperature_2m_max?: number[];
    temperature_2m_min?: number[];
    precipitation_probability_max?: number[];
    precipitation_sum?: number[];
  } | null;
}

export interface NotificationItem {
  id: number;
  user_id: string;
  type: string;
  title: string;
  body: string;
  link_path: string | null;
  related_entity_type: string | null;
  related_entity_id: number | null;
  is_read: boolean;
  created_at: string;
}

export interface KnowledgeDocument {
  id: number;
  title: string;
  source_name: string;
  source_url: string | null;
  source_type: string;
  crop_tags: string[];
  language: SupportedLanguage;
  raw_content: string;
  is_approved: boolean;
  uploaded_by: string | null;
  created_at: string;
}

export interface GovernmentScheme {
  id: number;
  title: string;
  state_scope: string;
  summary: string;
  key_points: string[];
  official_source_name: string;
  official_source_url: string;
  verified_date: string;
  disclaimer: string;
  is_published: boolean;
}

export interface MarketPrice {
  id: number;
  crop_name: string;
  variety: string | null;
  market_name: string;
  district: string;
  state: string;
  min_price_inr: number | null;
  max_price_inr: number | null;
  modal_price_inr: number;
  unit: string;
  source_name: string;
  source_type: string;
  observed_at: string;
}

export interface CropListing {
  id: number;
  farmer_id: string;
  crop_name: string;
  variety: string | null;
  category: string;
  quantity: number;
  unit: string;
  price_per_unit_inr: number;
  quality_grade: string | null;
  quality_notes: string | null;
  village: string;
  district: string;
  state: string;
  available_from: string;
  image_urls: string[];
  status: string;
  created_at: string;
}

export interface EquipmentListing {
  id: number;
  owner_id: string;
  equipment_name: string;
  category: string;
  description: string | null;
  image_urls: string[];
  village: string;
  district: string;
  state: string;
  rental_rate_inr: number;
  pricing_unit: string;
  operator_included: boolean;
  rental_terms: string | null;
  is_available: boolean;
  created_at: string;
}

export interface EquipmentBooking {
  id: number;
  equipment_id: number;
  owner_id: string;
  renter_id: string;
  start_date: string;
  end_date: string;
  duration_units: number;
  pricing_unit: string;
  agreed_rate_inr: number;
  total_estimated_inr: number;
  payment_status: string;
  notes: string | null;
  status: string;
  created_at: string;
}

export interface ProductCategory {
  id: number;
  slug: string;
  name: string;
  description: string | null;
  display_order: number;
}

export interface Product {
  id: number;
  seller_id: string;
  category_id: number;
  name: string;
  brand_or_manufacturer: string;
  description: string;
  pack_size: string;
  price_inr: number;
  stock_quantity: number;
  image_urls: string[];
  usage_instructions: string | null;
  safety_label_info: string | null;
  is_sponsored: boolean;
  is_active: boolean;
  created_at: string;
}

export interface CropCatalogueItem {
  id: number;
  crop_name: string;
  telugu_name: string | null;
  hindi_name: string | null;
  category: string;
  typical_seasons: string[];
  typical_duration_days_min: number | null;
  typical_duration_days_max: number | null;
  primary_regions: string[];
  is_active: boolean;
}
