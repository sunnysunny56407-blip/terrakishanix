import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { toast } from 'sonner';
import {
  ArrowLeft, ArrowRight, Check, Globe, Layers, MapPin, Sprout, User, Wheat,
} from 'lucide-react';
import { TerraLogo } from '@/components/brand/TerraLogo';
import { Button } from '@/components/ui/button';
import { Input, Label, Select } from '@/components/ui/primitives';
import { useAuth } from '@/context/AuthContext';
import { SUPPORTED_LANGUAGES, useI18n } from '@/lib/i18n';
import { supabase } from '@/lib/supabase';
import { GROWTH_STAGES, INDIAN_STATES, IRRIGATION_TYPES, SOIL_TYPES, cn } from '@/lib/utils';
import type { CropCatalogueItem, SupportedLanguage } from '@/types/database';

const STEPS = [
  { id: 1, title: 'Language', icon: Globe },
  { id: 2, title: 'Profile', icon: User },
  { id: 3, title: 'Location', icon: MapPin },
  { id: 4, title: 'First Farm', icon: Sprout },
  { id: 5, title: 'First Field', icon: Layers },
  { id: 6, title: 'First Crop', icon: Wheat },
];

export function OnboardingPage() {
  const navigate = useNavigate();
  const { user, profile, refreshProfile } = useAuth();
  const { setLanguage } = useI18n();
  const [step, setStep] = useState(1);
  const [saving, setSaving] = useState(false);

  const [selectedLang, setSelectedLang] = useState<SupportedLanguage>(profile?.preferred_language || 'en');
  const [fullName, setFullName] = useState(profile?.full_name || '');
  const [phone, setPhone] = useState(profile?.phone || '');
  const [aiMemoryConsent, setAiMemoryConsent] = useState(profile?.ai_memory_consent ?? true);
  const [state, setState] = useState(profile?.state || 'Telangana');
  const [district, setDistrict] = useState(profile?.district || 'Warangal');
  const [village, setVillage] = useState(profile?.village || '');

  const [farmName, setFarmName] = useState('');
  const [farmArea, setFarmArea] = useState('');
  const [farmSoil, setFarmSoil] = useState('Red Sandy Loam');
  const [farmIrrigation, setFarmIrrigation] = useState('Borewell');

  const [fieldName, setFieldName] = useState('North Plot');
  const [fieldArea, setFieldArea] = useState('');

  const [cropName, setCropName] = useState('Paddy (Rice)');
  const [variety, setVariety] = useState('');
  const [sowingDate, setSowingDate] = useState('');
  const [growthStage, setGrowthStage] = useState('Vegetative');

  const { data: catalogue = [] } = useQuery({
    queryKey: ['crop-catalogue'],
    queryFn: async () => {
      const { data } = await supabase.from('crop_catalogue').select('*').order('crop_name');
      return (data ?? []) as CropCatalogueItem[];
    },
  });

  const handleFinish = async (skipFarm = false) => {
    if (!user) {
      setLanguage(selectedLang);
      toast.info('Language saved! Account sign-in is temporarily turned off, opening dashboard preview.');
      navigate('/dashboard');
      return;
    }
    setSaving(true);
    try {
      await supabase
        .from('profiles')
        .update({
          preferred_language: selectedLang,
          full_name: fullName.trim() || profile?.full_name || '',
          phone: phone.trim() || null,
          state,
          district,
          village: village.trim() || null,
          ai_memory_consent: aiMemoryConsent,
          onboarding_completed: true,
        })
        .eq('id', user.id);

      await supabase.from('consents').upsert(
        {
          user_id: user.id,
          consent_type: 'farm_memory_ai',
          granted: aiMemoryConsent,
          version: '1.0',
          updated_at: new Date().toISOString(),
        },
        { onConflict: 'user_id,consent_type' }
      );

      setLanguage(selectedLang);

      if (!skipFarm && farmName.trim()) {
        const { data: farm, error: farmErr } = await supabase
          .from('farms')
          .insert({
            farmer_id: user.id,
            name: farmName.trim(),
            village: village.trim() || district,
            district,
            state,
            area_acres: farmArea ? Number(farmArea) : null,
            soil_type: farmSoil,
            irrigation_source: farmIrrigation,
          })
          .select('id')
          .single();

        if (!farmErr && farm) {
          let fieldId: number | null = null;
          if (fieldName.trim()) {
            const { data: field } = await supabase
              .from('farm_fields')
              .insert({
                farm_id: farm.id,
                farmer_id: user.id,
                name: fieldName.trim(),
                area_acres: fieldArea ? Number(fieldArea) : null,
                soil_type: farmSoil,
                irrigation_type: farmIrrigation,
              })
              .select('id')
              .single();
            fieldId = field?.id ?? null;
          }

          if (cropName.trim()) {
            await supabase.from('crops').insert({
              farm_id: farm.id,
              field_id: fieldId,
              farmer_id: user.id,
              crop_name: cropName.trim(),
              variety: variety.trim() || null,
              cultivated_area_acres: fieldArea ? Number(fieldArea) : farmArea ? Number(farmArea) : null,
              sowing_date: sowingDate || null,
              growth_stage: growthStage,
              irrigation_method: farmIrrigation,
              status: 'active',
            });
          }
        }
      }

      await refreshProfile();
      toast.success('Onboarding complete! Welcome to TerraKisanix.');
      navigate('/dashboard');
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Failed to save onboarding details');
    } finally {
      setSaving(false);
    }
  };

  const districts = INDIAN_STATES[state] || [];

  return (
    <div className="min-h-screen bg-[#F6F9F6] px-4 py-8 sm:px-6">
      <div className="mx-auto max-w-2xl">
        <div className="mb-6 flex items-center justify-between">
          <TerraLogo size="sm" />
          <button
            onClick={() => handleFinish(true)}
            className="text-xs font-semibold text-[#4A5D52] hover:text-[#0D3B26] cursor-pointer"
          >
            Skip for now
          </button>
        </div>

        {/* Stepper */}
        <div className="mb-6 grid grid-cols-6 gap-1.5 sm:gap-2">
          {STEPS.map((s) => {
            const done = step > s.id;
            const active = step === s.id;
            return (
              <div key={s.id} className="flex flex-col items-center gap-1">
                <div
                  className={cn(
                    'flex h-8 w-8 items-center justify-center rounded-full text-xs font-bold transition',
                    done
                      ? 'bg-[#16A34A] text-white'
                      : active
                      ? 'bg-[#0D3B26] text-white ring-4 ring-emerald-100'
                      : 'bg-white border border-[#DCE6DE] text-[#6C7F73]'
                  )}
                >
                  {done ? <Check className="h-4 w-4" /> : s.id}
                </div>
                <span className="hidden text-[10px] font-semibold text-[#4A5D52] sm:block">
                  {s.title}
                </span>
              </div>
            );
          })}
        </div>

        <div className="tk-card p-6 sm:p-8">
          {step === 1 && (
            <div className="space-y-5">
              <div>
                <h1 className="text-2xl font-extrabold text-[#0D3B26]">Choose your language</h1>
                <p className="mt-1 text-sm text-[#4A5D52]">
                  You can switch between Telugu, Hindi, and English anytime.
                </p>
              </div>
              <div className="grid gap-3 sm:grid-cols-3">
                {SUPPORTED_LANGUAGES.map((l) => (
                  <button
                    key={l.code}
                    type="button"
                    onClick={() => {
                      setSelectedLang(l.code);
                      setLanguage(l.code);
                    }}
                    className={cn(
                      'rounded-2xl border-2 p-5 text-left transition cursor-pointer',
                      selectedLang === l.code
                        ? 'border-[#16A34A] bg-emerald-50'
                        : 'border-[#DCE6DE] bg-white hover:border-[#B6CCB9]'
                    )}
                  >
                    <p className="text-lg font-extrabold text-[#0D3B26]">{l.nativeLabel}</p>
                    <p className="text-xs font-medium text-[#4A5D52]">{l.label}</p>
                  </button>
                ))}
              </div>
            </div>
          )}

          {step === 2 && (
            <div className="space-y-4">
              <div>
                <h1 className="text-2xl font-extrabold text-[#0D3B26]">Basic profile</h1>
                <p className="mt-1 text-sm text-[#4A5D52]">
                  Only your name is helpful — phone number is optional.
                </p>
              </div>
              <div>
                <Label>Full Name</Label>
                <Input value={fullName} onChange={(e) => setFullName(e.target.value)} placeholder="Your name" />
              </div>
              <div>
                <Label>Mobile Number (Optional)</Label>
                <Input value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="+91 ..." />
              </div>
              <label className="flex items-start gap-3 rounded-xl border border-[#DCE6DE] bg-[#F6F9F6] p-4 cursor-pointer">
                <input
                  type="checkbox"
                  checked={aiMemoryConsent}
                  onChange={(e) => setAiMemoryConsent(e.target.checked)}
                  className="mt-0.5 h-4 w-4 accent-[#15803D]"
                />
                <div className="text-xs leading-relaxed text-[#2E4235]">
                  <p className="font-bold text-[#0D3B26]">Enable Farm Memory Intelligence (Consent)</p>
                  Allow AI Saathi and Crop Scan to use your saved farm, field, crop, and scan records for relevant guidance. You can turn this off anytime in Profile.
                </div>
              </label>
            </div>
          )}

          {step === 3 && (
            <div className="space-y-4">
              <div>
                <h1 className="text-2xl font-extrabold text-[#0D3B26]">Where do you farm?</h1>
                <p className="mt-1 text-sm text-[#4A5D52]">
                  Used for live weather observations and regionally relevant guidance.
                </p>
              </div>
              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <Label>State</Label>
                  <Select
                    value={state}
                    onChange={(e) => {
                      setState(e.target.value);
                      setDistrict(INDIAN_STATES[e.target.value]?.[0] || '');
                    }}
                  >
                    {Object.keys(INDIAN_STATES).map((st) => (
                      <option key={st} value={st}>{st}</option>
                    ))}
                  </Select>
                </div>
                <div>
                  <Label>District</Label>
                  <Select value={district} onChange={(e) => setDistrict(e.target.value)}>
                    {districts.map((d) => (
                      <option key={d} value={d}>{d}</option>
                    ))}
                  </Select>
                </div>
              </div>
              <div>
                <Label>Village / Mandal (Optional)</Label>
                <Input value={village} onChange={(e) => setVillage(e.target.value)} placeholder="e.g. Narsampet" />
              </div>
            </div>
          )}

          {step === 4 && (
            <div className="space-y-4">
              <div>
                <h1 className="text-2xl font-extrabold text-[#0D3B26]">Add your first farm</h1>
                <p className="mt-1 text-sm text-[#4A5D52]">
                  You can add more farms and update details later in My Farm.
                </p>
              </div>
              <div>
                <Label>Farm Name</Label>
                <Input value={farmName} onChange={(e) => setFarmName(e.target.value)} placeholder="e.g. Home East Farm" />
              </div>
              <div className="grid gap-4 sm:grid-cols-3">
                <div>
                  <Label>Total Area (acres)</Label>
                  <Input type="number" step="0.1" value={farmArea} onChange={(e) => setFarmArea(e.target.value)} placeholder="e.g. 4.5" />
                </div>
                <div>
                  <Label>Soil Type</Label>
                  <Select value={farmSoil} onChange={(e) => setFarmSoil(e.target.value)}>
                    {SOIL_TYPES.map((s) => <option key={s} value={s}>{s}</option>)}
                  </Select>
                </div>
                <div>
                  <Label>Irrigation</Label>
                  <Select value={farmIrrigation} onChange={(e) => setFarmIrrigation(e.target.value)}>
                    {IRRIGATION_TYPES.map((i) => <option key={i} value={i}>{i}</option>)}
                  </Select>
                </div>
              </div>
            </div>
          )}

          {step === 5 && (
            <div className="space-y-4">
              <div>
                <h1 className="text-2xl font-extrabold text-[#0D3B26]">Add your first field / plot</h1>
                <p className="mt-1 text-sm text-[#4A5D52]">
                  Organize individual plots within your farm for accurate crop tracking.
                </p>
              </div>
              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <Label>Field Name</Label>
                  <Input value={fieldName} onChange={(e) => setFieldName(e.target.value)} placeholder="e.g. Borewell Plot A" />
                </div>
                <div>
                  <Label>Field Area (acres, optional)</Label>
                  <Input type="number" step="0.1" value={fieldArea} onChange={(e) => setFieldArea(e.target.value)} placeholder="e.g. 2" />
                </div>
              </div>
            </div>
          )}

          {step === 6 && (
            <div className="space-y-4">
              <div>
                <h1 className="text-2xl font-extrabold text-[#0D3B26]">Register your first crop</h1>
                <p className="mt-1 text-sm text-[#4A5D52]">
                  Creates a persistent crop cycle so AI Saathi &amp; Crop Scan remember this crop.
                </p>
              </div>
              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <Label>Crop Name</Label>
                  <Input list="tk-crop-list" value={cropName} onChange={(e) => setCropName(e.target.value)} placeholder="e.g. Paddy (Rice)" />
                  <datalist id="tk-crop-list">
                    {catalogue.map((c) => <option key={c.id} value={c.crop_name} />)}
                  </datalist>
                </div>
                <div>
                  <Label>Variety (Optional)</Label>
                  <Input value={variety} onChange={(e) => setVariety(e.target.value)} placeholder="e.g. BPT 5204 / Teja" />
                </div>
                <div>
                  <Label>Sowing Date (Optional)</Label>
                  <Input type="date" value={sowingDate} onChange={(e) => setSowingDate(e.target.value)} />
                </div>
                <div>
                  <Label>Current Growth Stage</Label>
                  <Select value={growthStage} onChange={(e) => setGrowthStage(e.target.value)}>
                    {GROWTH_STAGES.map((g) => <option key={g} value={g}>{g}</option>)}
                  </Select>
                </div>
              </div>
            </div>
          )}

          <div className="mt-8 flex items-center justify-between border-t border-[#DCE6DE] pt-5">
            <Button
              type="button"
              variant="outline"
              disabled={step === 1}
              onClick={() => setStep((s) => Math.max(1, s - 1))}
            >
              <ArrowLeft className="h-4 w-4" /> Back
            </Button>
            {step < 6 ? (
              <Button type="button" onClick={() => setStep((s) => s + 1)}>
                Next <ArrowRight className="h-4 w-4" />
              </Button>
            ) : (
              <Button type="button" variant="emerald" loading={saving} onClick={() => handleFinish(false)}>
                Complete Setup <Check className="h-4 w-4" />
              </Button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
