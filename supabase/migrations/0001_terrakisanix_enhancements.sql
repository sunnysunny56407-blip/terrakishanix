-- TerraKisanix Database Enhancements & Security Fixes
-- Migration: 0001_terrakisanix_enhancements.sql
-- Applies cleanly on top of the live TerraKisanix Supabase schema (hvuabduxnjhxpzhoggne).

-- 1. Fix RLS policy join condition on public.product_orders
DROP POLICY IF EXISTS "Buyers sellers and admins view product orders" ON public.product_orders;
CREATE POLICY "Buyers sellers and admins view product orders"
  ON public.product_orders
  FOR SELECT
  TO authenticated
  USING (
    (SELECT auth.uid()) = buyer_id
    OR (SELECT private.is_admin())
    OR EXISTS (
      SELECT 1 FROM public.product_order_items poi
      WHERE poi.order_id = product_orders.id
        AND poi.seller_id = (SELECT auth.uid())
    )
  );

DROP POLICY IF EXISTS "Sellers and admins update product orders" ON public.product_orders;
CREATE POLICY "Sellers and admins update product orders"
  ON public.product_orders
  FOR UPDATE
  TO authenticated
  USING (
    (SELECT private.is_admin())
    OR EXISTS (
      SELECT 1 FROM public.product_order_items poi
      WHERE poi.order_id = product_orders.id
        AND poi.seller_id = (SELECT auth.uid())
    )
  )
  WITH CHECK (
    (SELECT private.is_admin())
    OR EXISTS (
      SELECT 1 FROM public.product_order_items poi
      WHERE poi.order_id = product_orders.id
        AND poi.seller_id = (SELECT auth.uid())
    )
  );

-- 2. Add notification_preferences to profiles
ALTER TABLE public.profiles
  ADD COLUMN IF NOT EXISTS notification_preferences jsonb NOT NULL DEFAULT '{"crop_followups": true, "expert_responses": true, "weather_alerts": true, "farm_reminders": true, "marketplace_enquiries": true, "booking_updates": true, "promotional": false}'::jsonb;

-- 3. Add farm_fields table
CREATE TABLE IF NOT EXISTS public.farm_fields (
  id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  farm_id bigint NOT NULL REFERENCES public.farms(id) ON DELETE CASCADE,
  farmer_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  name text NOT NULL,
  area_acres numeric,
  soil_type text,
  irrigation_type text,
  notes text,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_farm_fields_farm_id ON public.farm_fields(farm_id);
CREATE INDEX IF NOT EXISTS idx_farm_fields_farmer_id ON public.farm_fields(farmer_id);

ALTER TABLE public.farm_fields ENABLE ROW LEVEL SECURITY;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.farm_fields TO authenticated;

CREATE POLICY "Farmers manage own farm fields"
  ON public.farm_fields
  FOR ALL
  TO authenticated
  USING ((SELECT auth.uid()) = farmer_id OR (SELECT private.is_admin()))
  WITH CHECK ((SELECT auth.uid()) = farmer_id OR (SELECT private.is_admin()));

CREATE TRIGGER trg_farm_fields_updated_at
  BEFORE UPDATE ON public.farm_fields
  FOR EACH ROW EXECUTE FUNCTION private.set_updated_at();

-- 4. Link crops and crop_scans optionally to farm_fields
ALTER TABLE public.crops
  ADD COLUMN IF NOT EXISTS field_id bigint REFERENCES public.farm_fields(id) ON DELETE SET NULL;
CREATE INDEX IF NOT EXISTS idx_crops_field_id ON public.crops(field_id);

ALTER TABLE public.crop_scans
  ADD COLUMN IF NOT EXISTS field_id bigint REFERENCES public.farm_fields(id) ON DELETE SET NULL,
  ADD COLUMN IF NOT EXISTS symptom_description text,
  ADD COLUMN IF NOT EXISTS symptoms_started_date date,
  ADD COLUMN IF NOT EXISTS growth_stage_input text,
  ADD COLUMN IF NOT EXISTS outcome_status text NOT NULL DEFAULT 'inconclusive',
  ADD COLUMN IF NOT EXISTS followup_reminder_date date;
CREATE INDEX IF NOT EXISTS idx_crop_scans_field_id ON public.crop_scans(field_id);

-- 5. Crop Health Journey follow-ups
CREATE TABLE IF NOT EXISTS public.crop_scan_followups (
  id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  crop_scan_id bigint NOT NULL REFERENCES public.crop_scans(id) ON DELETE CASCADE,
  crop_id bigint REFERENCES public.crops(id) ON DELETE SET NULL,
  farmer_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  image_path text,
  observation_notes text NOT NULL,
  farmer_status_note text NOT NULL DEFAULT 'monitoring',
  observed_at timestamptz NOT NULL DEFAULT now(),
  created_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT crop_scan_followups_status_chk CHECK (farmer_status_note IN ('monitoring', 'looks_better', 'looks_worse', 'no_change', 'resolved_by_expert'))
);

CREATE INDEX IF NOT EXISTS idx_crop_scan_followups_scan_id ON public.crop_scan_followups(crop_scan_id);
CREATE INDEX IF NOT EXISTS idx_crop_scan_followups_farmer_id ON public.crop_scan_followups(farmer_id);

ALTER TABLE public.crop_scan_followups ENABLE ROW LEVEL SECURITY;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.crop_scan_followups TO authenticated;

CREATE POLICY "Farmers manage own crop scan followups"
  ON public.crop_scan_followups
  FOR ALL
  TO authenticated
  USING ((SELECT auth.uid()) = farmer_id OR (SELECT private.is_admin()))
  WITH CHECK ((SELECT auth.uid()) = farmer_id OR (SELECT private.is_admin()));

-- 6. Granular consent ledger
CREATE TABLE IF NOT EXISTS public.consents (
  id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  user_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  consent_type text NOT NULL,
  granted boolean NOT NULL DEFAULT false,
  version text NOT NULL DEFAULT '1.0',
  updated_at timestamptz NOT NULL DEFAULT now(),
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (user_id, consent_type)
);

CREATE INDEX IF NOT EXISTS idx_consents_user_id ON public.consents(user_id);
ALTER TABLE public.consents ENABLE ROW LEVEL SECURITY;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.consents TO authenticated;

CREATE POLICY "Users manage own consents"
  ON public.consents
  FOR ALL
  TO authenticated
  USING ((SELECT auth.uid()) = user_id OR (SELECT private.is_admin()))
  WITH CHECK ((SELECT auth.uid()) = user_id OR (SELECT private.is_admin()));

-- 7. API Usage Logs
CREATE TABLE IF NOT EXISTS public.api_usage_logs (
  id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  user_id uuid REFERENCES public.profiles(id) ON DELETE SET NULL,
  service_name text NOT NULL,
  endpoint text NOT NULL,
  model_used text,
  status_code int,
  latency_ms int,
  estimated_tokens int,
  request_id text,
  error_summary text,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_api_usage_logs_created_at ON public.api_usage_logs(created_at DESC);
ALTER TABLE public.api_usage_logs ENABLE ROW LEVEL SECURITY;
GRANT SELECT, INSERT ON public.api_usage_logs TO authenticated;

CREATE POLICY "Admins view api usage logs"
  ON public.api_usage_logs
  FOR SELECT
  TO authenticated
  USING ((SELECT private.is_admin()));

CREATE POLICY "Authenticated users insert own usage telemetry"
  ON public.api_usage_logs
  FOR INSERT
  TO authenticated
  WITH CHECK ((SELECT auth.uid()) = user_id OR user_id IS NULL);

-- 8. Reference Crop Catalogue
CREATE TABLE IF NOT EXISTS public.crop_catalogue (
  id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  crop_name text NOT NULL UNIQUE,
  telugu_name text,
  hindi_name text,
  category text NOT NULL,
  typical_seasons text[] NOT NULL DEFAULT '{}',
  typical_duration_days_min int,
  typical_duration_days_max int,
  primary_regions text[] NOT NULL DEFAULT '{}',
  is_active boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE public.crop_catalogue ENABLE ROW LEVEL SECURITY;
GRANT SELECT ON public.crop_catalogue TO anon, authenticated;
GRANT INSERT, UPDATE, DELETE ON public.crop_catalogue TO authenticated;

CREATE POLICY "Public reads active crop catalogue"
  ON public.crop_catalogue
  FOR SELECT
  TO anon, authenticated
  USING (is_active = true OR (SELECT private.is_admin()));

CREATE POLICY "Admins manage crop catalogue"
  ON public.crop_catalogue
  FOR ALL
  TO authenticated
  USING ((SELECT private.is_admin()))
  WITH CHECK ((SELECT private.is_admin()));

-- 9. Private storage DELETE policy for user data deletion
CREATE POLICY "Owners delete own files in private agri buckets"
  ON storage.objects
  FOR DELETE
  TO authenticated
  USING (
    bucket_id = ANY (ARRAY['crop-scans'::text, 'diary-attachments'::text, 'expert-credentials'::text])
    AND ((storage.foldername(name))[1] = ((SELECT auth.uid())::text) OR (SELECT private.is_admin()))
  );
