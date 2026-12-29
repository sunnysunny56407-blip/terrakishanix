import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { useMutation } from '@tanstack/react-query';
import { toast } from 'sonner';
import { Brain, LogOut, Save, ShieldCheck, User } from 'lucide-react';
import { useAuth } from '@/context/AuthContext';
import { SUPPORTED_LANGUAGES, useI18n } from '@/lib/i18n';
import { supabase } from '@/lib/supabase';
import { Button } from '@/components/ui/button';
import { Badge, Card, Input, Label, Select } from '@/components/ui/primitives';
import { PageHeader } from '@/components/ui/states';
import { INDIAN_STATES } from '@/lib/utils';
import type { SupportedLanguage } from '@/types/database';

export function ProfilePage() {
  const { user, profile, refreshProfile, signOut } = useAuth();
  const { setLanguage } = useI18n();

  const [form, setForm] = useState({
    full_name: profile?.full_name || '',
    phone: profile?.phone || '',
    preferred_language: (profile?.preferred_language || 'en') as SupportedLanguage,
    state: profile?.state || 'Telangana',
    district: profile?.district || 'Hyderabad',
    village: profile?.village || '',
    ai_memory_consent: profile?.ai_memory_consent ?? true,
  });

  const saveProfile = useMutation({
    mutationFn: async () => {
      if (!user) throw new Error('Account login is temporarily disabled. Re-enable authentication to save profile changes.');
      const { error } = await supabase
        .from('profiles')
        .update({
          full_name: form.full_name.trim(),
          phone: form.phone.trim() || null,
          preferred_language: form.preferred_language,
          state: form.state,
          district: form.district,
          village: form.village.trim() || null,
          ai_memory_consent: form.ai_memory_consent,
        })
        .eq('id', user!.id);
      if (error) throw error;

      await supabase.from('consents').upsert(
        {
          user_id: user!.id,
          consent_type: 'farm_memory_ai',
          granted: form.ai_memory_consent,
          version: '1.0',
          updated_at: new Date().toISOString(),
        },
        { onConflict: 'user_id,consent_type' }
      );
    },
    onSuccess: async () => {
      setLanguage(form.preferred_language);
      await refreshProfile();
      toast.success('Profile and privacy settings saved.');
    },
    onError: (e: Error) => toast.error(e.message),
  });

  return (
    <div className="space-y-6">
      <PageHeader
        title="Profile & Privacy"
        subtitle="Manage your account details, preferred language, location, and Farm Memory consent settings."
      />

      <div className="grid gap-6 lg:grid-cols-12">
        <Card className="space-y-4 lg:col-span-8">
          <div className="flex items-center gap-3 border-b border-[#EEF4EF] pb-4">
            <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-[#0D3B26] text-[#4ADE80]">
              <User className="h-6 w-6" />
            </div>
            <div>
              <h2 className="text-lg font-extrabold text-[#0D3B26]">{profile?.full_name || user?.email}</h2>
              <div className="flex items-center gap-2 text-xs text-[#4A5D52]">
                <span>{user?.email}</span>
                <Badge variant="green" className="capitalize">{profile?.primary_role?.replace('_', ' ') || 'farmer'}</Badge>
              </div>
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <Label>Full Name</Label>
              <Input value={form.full_name} onChange={(e) => setForm({ ...form, full_name: e.target.value })} />
            </div>
            <div>
              <Label>Mobile Number (Optional)</Label>
              <Input value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} placeholder="+91 ..." />
            </div>
            <div>
              <Label>Preferred Language</Label>
              <Select value={form.preferred_language} onChange={(e) => setForm({ ...form, preferred_language: e.target.value as SupportedLanguage })}>
                {SUPPORTED_LANGUAGES.map((l) => <option key={l.code} value={l.code}>{l.nativeLabel} ({l.label})</option>)}
              </Select>
            </div>
            <div>
              <Label>State</Label>
              <Select
                value={form.state}
                onChange={(e) => setForm({ ...form, state: e.target.value, district: INDIAN_STATES[e.target.value]?.[0] || '' })}
              >
                {Object.keys(INDIAN_STATES).map((s) => <option key={s} value={s}>{s}</option>)}
              </Select>
            </div>
            <div>
              <Label>District</Label>
              <Select value={form.district} onChange={(e) => setForm({ ...form, district: e.target.value })}>
                {(INDIAN_STATES[form.state] || []).map((d) => <option key={d} value={d}>{d}</option>)}
              </Select>
            </div>
            <div>
              <Label>Village / Mandal</Label>
              <Input value={form.village} onChange={(e) => setForm({ ...form, village: e.target.value })} />
            </div>
          </div>

          <label className="flex items-start gap-3 rounded-2xl border border-[#DCE6DE] bg-[#F6F9F6] p-4 cursor-pointer">
            <input
              type="checkbox"
              checked={form.ai_memory_consent}
              onChange={(e) => setForm({ ...form, ai_memory_consent: e.target.checked })}
              className="mt-1 h-4 w-4 accent-[#15803D]"
            />
            <div className="text-xs leading-relaxed text-[#2E4235]">
              <p className="flex items-center gap-1.5 font-bold text-[#0D3B26]">
                <Brain className="h-4 w-4 text-[#15803D]" /> Farm Memory Intelligence Consent
              </p>
              Allow AI Saathi and Crop Scan to read your saved farms, fields, crop cycles, scans, and activities to personalize guidance. Private farmer data is never used for AI model training without explicit permission.
            </div>
          </label>

          <Button loading={saveProfile.isPending} onClick={() => saveProfile.mutate()}>
            <Save className="h-4 w-4" /> Save Changes
          </Button>
        </Card>

        <Card className="h-fit space-y-4 lg:col-span-4">
          <h3 className="flex items-center gap-2 text-sm font-extrabold text-[#0D3B26]">
            <ShieldCheck className="h-4.5 w-4.5 text-[#15803D]" /> Security &amp; Transparency
          </h3>
          <ul className="space-y-2 text-xs text-[#4A5D52]">
            <li>• All farm &amp; crop records are protected by PostgreSQL Row Level Security.</li>
            <li>• Crop photographs are stored in private buckets with short-lived signed URLs.</li>
            <li>• Role escalation is blocked by database triggers.</li>
          </ul>
          <Link to="/about" className="block pt-2">
            <Button variant="outline" className="w-full" size="sm">About TerraKisanix &amp; Team</Button>
          </Link>
        </Card>
      </div>
    </div>
  );
}
