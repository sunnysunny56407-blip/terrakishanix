import React, { useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { CheckCircle2, MessageSquarePlus, Send, ShieldCheck, Upload, Users } from 'lucide-react';
import { useAuth } from '@/context/AuthContext';
import { supabase } from '@/lib/supabase';
import { Button } from '@/components/ui/button';
import { Badge, Card, EmptyState, Input, Label, Select, Textarea } from '@/components/ui/primitives';
import { PageHeader } from '@/components/ui/states';
import { formatDateTime } from '@/lib/utils';
import type { Crop, CropScan, ExpertProfile, ExpertQuery, ExpertResponse, Farm } from '@/types/database';

export function ExpertConnectPage() {
  const { user, profile } = useAuth();
  const qc = useQueryClient();
  const [params] = useSearchParams();
  const prelinkedScanId = params.get('scanId') || '';

  const [tab, setTab] = useState<'cases' | 'experts' | 'apply'>(prelinkedScanId ? 'cases' : 'cases');
  const [showNewCase, setShowNewCase] = useState(Boolean(prelinkedScanId));

  const [caseForm, setCaseForm] = useState({
    subject: prelinkedScanId ? `Review Crop Scan #${prelinkedScanId}` : '',
    description: '',
    crop_id: '',
    crop_name: '',
    crop_scan_id: prelinkedScanId,
    assigned_expert_id: '',
    save_to_farm_memory: true,
  });

  const [replyText, setReplyText] = useState<Record<number, string>>({});

  const [expertForm, setExpertForm] = useState({
    qualification: '',
    organization: '',
    specialization_areas: '',
    languages: 'English, Telugu',
    district: profile?.district || '',
    state: profile?.state || 'Telangana',
    bio: '',
  });
  const [credFile, setCredFile] = useState<File | null>(null);

  const { data: verifiedExperts = [] } = useQuery({
    queryKey: ['verified-experts'],
    queryFn: async () => {
      const { data } = await supabase
        .from('expert_profiles')
        .select('*')
        .eq('verification_status', 'verified')
        .order('verified_at', { ascending: false });
      const rows = (data ?? []) as ExpertProfile[];
      if (rows.length === 0) return [];
      const userIds = rows.map((r) => r.user_id);
      const { data: pubProfiles } = await supabase
        .from('public_profiles')
        .select('id, full_name, district, state, avatar_url')
        .in('id', userIds);
      return rows.map((r) => ({
        ...r,
        public_profile: pubProfiles?.find((p) => p.id === r.user_id) ?? null,
      }));
    },
  });

  const { data: myExpertProfile } = useQuery({
    queryKey: ['my-expert-profile', user?.id],
    enabled: Boolean(user?.id),
    queryFn: async () => {
      const { data } = await supabase
        .from('expert_profiles')
        .select('*')
        .eq('user_id', user!.id)
        .maybeSingle();
      return data as ExpertProfile | null;
    },
  });

  const { data: queries = [] } = useQuery({
    queryKey: ['expert-queries', user?.id],
    enabled: Boolean(user?.id),
    queryFn: async () => {
      const { data } = await supabase
        .from('expert_queries')
        .select('*')
        .or(`farmer_id.eq.${user!.id},assigned_expert_id.eq.${user!.id}`)
        .order('created_at', { ascending: false });
      return (data ?? []) as ExpertQuery[];
    },
  });

  const { data: responses = [] } = useQuery({
    queryKey: ['expert-responses', queries.map((q) => q.id).join(',')],
    enabled: queries.length > 0,
    queryFn: async () => {
      const { data } = await supabase
        .from('expert_responses')
        .select('*')
        .in('query_id', queries.map((q) => q.id))
        .order('created_at', { ascending: true });
      return (data ?? []) as ExpertResponse[];
    },
  });

  const { data: farms = [] } = useQuery({
    queryKey: ['farms', user?.id],
    enabled: Boolean(user?.id),
    queryFn: async () => {
      const { data } = await supabase.from('farms').select('*').eq('farmer_id', user!.id);
      return (data ?? []) as Farm[];
    },
  });

  const { data: crops = [] } = useQuery({
    queryKey: ['crops', user?.id],
    enabled: Boolean(user?.id),
    queryFn: async () => {
      const { data } = await supabase.from('crops').select('*').eq('farmer_id', user!.id);
      return (data ?? []) as Crop[];
    },
  });

  const { data: scans = [] } = useQuery({
    queryKey: ['crop-scans-all', user?.id],
    enabled: Boolean(user?.id),
    queryFn: async () => {
      const { data } = await supabase.from('crop_scans').select('*').eq('farmer_id', user!.id).order('created_at', { ascending: false });
      return (data ?? []) as CropScan[];
    },
  });

  const createQuery = useMutation({
    mutationFn: async () => {
      if (!user) throw new Error('Login is temporarily disabled. Re-enable authentication later to submit expert enquiries.');
      if (!caseForm.subject.trim() || !caseForm.description.trim()) {
        throw new Error('Subject and description are required');
      }
      const crop = crops.find((c) => c.id === Number(caseForm.crop_id));
      const { error } = await supabase.from('expert_queries').insert({
        farmer_id: user!.id,
        farm_id: crop?.farm_id ?? farms[0]?.id ?? null,
        crop_id: crop?.id ?? null,
        crop_scan_id: caseForm.crop_scan_id ? Number(caseForm.crop_scan_id) : null,
        assigned_expert_id: caseForm.assigned_expert_id || null,
        subject: caseForm.subject.trim(),
        description: caseForm.description.trim(),
        crop_name: caseForm.crop_name.trim() || crop?.crop_name || null,
        location_text: [profile?.district, profile?.state].filter(Boolean).join(', ') || null,
        save_to_farm_memory: caseForm.save_to_farm_memory,
        status: 'open',
      });
      if (error) throw error;
    },
    onSuccess: () => {
      toast.success('Consultation request submitted.');
      setShowNewCase(false);
      setCaseForm({ subject: '', description: '', crop_id: '', crop_name: '', crop_scan_id: '', assigned_expert_id: '', save_to_farm_memory: true });
      qc.invalidateQueries({ queryKey: ['expert-queries', user?.id] });
    },
    onError: (e: Error) => toast.error(e.message),
  });

  const sendResponse = useMutation({
    mutationFn: async (queryId: number) => {
      if (!user) throw new Error('Login is temporarily disabled. Re-enable authentication later to send replies.');
      const text = (replyText[queryId] || '').trim();
      if (!text) throw new Error('Enter a response message');
      const { error } = await supabase.from('expert_responses').insert({
        query_id: queryId,
        author_id: user!.id,
        response_text: text,
      });
      if (error) throw error;
    },
    onSuccess: (_d, qid) => {
      toast.success('Response sent.');
      setReplyText((prev) => ({ ...prev, [qid]: '' }));
      qc.invalidateQueries({ queryKey: ['expert-responses'] });
    },
    onError: (e: Error) => toast.error(e.message),
  });

  const applyAsExpert = useMutation({
    mutationFn: async () => {
      if (!user) throw new Error('Login is temporarily disabled. Re-enable authentication later to submit an expert application.');
      if (!expertForm.qualification.trim()) throw new Error('Qualification is required');
      let credUrl: string | null = null;
      if (credFile) {
        const safe = credFile.name.replace(/[^a-zA-Z0-9._-]/g, '_');
        const path = `${user!.id}/${Date.now()}-${safe}`;
        const { error: upErr } = await supabase.storage
          .from('expert-credentials')
          .upload(path, credFile, { upsert: true });
        if (upErr) throw upErr;
        credUrl = path;
      }
      const { error } = await supabase.from('expert_profiles').upsert(
        {
          user_id: user!.id,
          qualification: expertForm.qualification.trim(),
          organization: expertForm.organization.trim() || null,
          specialization_areas: expertForm.specialization_areas.split(',').map((s) => s.trim()).filter(Boolean),
          languages: expertForm.languages.split(',').map((s) => s.trim()).filter(Boolean),
          district: expertForm.district.trim() || null,
          state: expertForm.state.trim() || null,
          bio: expertForm.bio.trim() || null,
          credential_doc_url: credUrl ?? myExpertProfile?.credential_doc_url ?? null,
          verification_status: 'pending',
        },
        { onConflict: 'user_id' }
      );
      if (error) throw error;
    },
    onSuccess: () => {
      toast.success('Expert application submitted! Verification is performed by TerraKisanix admins.');
      qc.invalidateQueries({ queryKey: ['my-expert-profile', user?.id] });
    },
    onError: (e: Error) => toast.error(e.message),
  });

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Verified Human Agronomy"
        title="Expert Connect"
        subtitle="Only experts approved through real administrative verification display the Verified badge. Farmers explicitly control which crop scans are shared."
        action={
          <Button onClick={() => { setTab('cases'); setShowNewCase((v) => !v); }}>
            <MessageSquarePlus className="h-4 w-4" /> New Enquiry
          </Button>
        }
      />

      <div className="flex flex-wrap gap-2">
        {[
          { key: 'cases', label: `My Cases (${queries.length})` },
          { key: 'experts', label: `Verified Experts (${verifiedExperts.length})` },
          { key: 'apply', label: myExpertProfile ? 'My Expert Profile' : 'Apply as Expert' },
        ].map((t) => (
          <Button
            key={t.key}
            size="sm"
            variant={tab === t.key ? 'primary' : 'outline'}
            onClick={() => setTab(t.key as typeof tab)}
          >
            {t.label}
          </Button>
        ))}
      </div>

      {tab === 'cases' && (
        <div className="space-y-5">
          {showNewCase && (
            <Card className="border-emerald-200 bg-emerald-50/40 space-y-3">
              <h3 className="text-base font-bold text-[#0D3B26]">Submit Agricultural Consultation Enquiry</h3>
              <div className="grid gap-3 sm:grid-cols-2">
                <div>
                  <Label>Subject *</Label>
                  <Input value={caseForm.subject} onChange={(e) => setCaseForm({ ...caseForm, subject: e.target.value })} placeholder="e.g. Chilli leaf curling after rain" />
                </div>
                <div>
                  <Label>Crop Name</Label>
                  <Input value={caseForm.crop_name} onChange={(e) => setCaseForm({ ...caseForm, crop_name: e.target.value })} placeholder="e.g. Chilli" />
                </div>
                <div>
                  <Label>Link Saved Crop Cycle (optional)</Label>
                  <Select value={caseForm.crop_id} onChange={(e) => setCaseForm({ ...caseForm, crop_id: e.target.value })}>
                    <option value="">None</option>
                    {crops.map((c) => <option key={c.id} value={c.id}>{c.crop_name} ({c.growth_stage})</option>)}
                  </Select>
                </div>
                <div>
                  <Label>Share Previous Crop Scan (consent)</Label>
                  <Select value={caseForm.crop_scan_id} onChange={(e) => setCaseForm({ ...caseForm, crop_scan_id: e.target.value })}>
                    <option value="">Do not attach a scan</option>
                    {scans.map((s) => <option key={s.id} value={s.id}>Scan #{s.id} — {s.crop_name_input || 'Crop'}</option>)}
                  </Select>
                </div>
                {verifiedExperts.length > 0 && (
                  <div className="sm:col-span-2">
                    <Label>Preferred Verified Expert (optional)</Label>
                    <Select value={caseForm.assigned_expert_id} onChange={(e) => setCaseForm({ ...caseForm, assigned_expert_id: e.target.value })}>
                      <option value="">Auto-assign by TerraKisanix team</option>
                      {verifiedExperts.map((ex) => (
                        <option key={ex.user_id} value={ex.user_id}>
                          {ex.public_profile?.full_name || 'Verified Expert'} — {ex.qualification}
                        </option>
                      ))}
                    </Select>
                  </div>
                )}
              </div>
              <div>
                <Label>Describe your question or field symptoms *</Label>
                <Textarea rows={3} value={caseForm.description} onChange={(e) => setCaseForm({ ...caseForm, description: e.target.value })} placeholder="Share crop age, symptoms, recent irrigation or rain..." />
              </div>
              <label className="flex items-center gap-2 text-xs text-[#2E4235] cursor-pointer">
                <input
                  type="checkbox"
                  checked={caseForm.save_to_farm_memory}
                  onChange={(e) => setCaseForm({ ...caseForm, save_to_farm_memory: e.target.checked })}
                  className="accent-[#15803D]"
                />
                Allow AI Saathi Farm Memory to remember this expert case summary
              </label>
              <div className="flex justify-end gap-2">
                <Button size="sm" variant="outline" onClick={() => setShowNewCase(false)}>Cancel</Button>
                <Button size="sm" loading={createQuery.isPending} onClick={() => createQuery.mutate()}>Submit Enquiry</Button>
              </div>
            </Card>
          )}

          {queries.length === 0 ? (
            <EmptyState
              icon={<Users className="h-7 w-7" />}
              title="No consultation enquiries yet"
              description="Submit an enquiry to get reviewed by a verified agricultural expert, optionally attaching a saved Crop Scan."
              action={<Button onClick={() => setShowNewCase(true)}>Create First Enquiry</Button>}
            />
          ) : (
            <div className="space-y-4">
              {queries.map((q) => {
                const qResps = responses.filter((r) => r.query_id === q.id);
                return (
                  <Card key={q.id} className="space-y-3">
                    <div className="flex flex-wrap items-start justify-between gap-2">
                      <div>
                        <h3 className="text-base font-extrabold text-[#0D3B26]">{q.subject}</h3>
                        <p className="text-xs text-[#4A5D52]">
                          Case #{q.id} {q.crop_name ? `· ${q.crop_name}` : ''} · {formatDateTime(q.created_at)}
                        </p>
                      </div>
                      <Badge variant={q.status === 'resolved' ? 'green' : 'yellow'}>{q.status}</Badge>
                    </div>
                    <p className="text-sm text-[#2E4235]">{q.description}</p>
                    {q.crop_scan_id && <Badge variant="blue">Linked Crop Scan #{q.crop_scan_id}</Badge>}

                    {qResps.length > 0 && (
                      <div className="space-y-2 border-t border-[#EEF4EF] pt-3">
                        {qResps.map((r) => (
                          <div
                            key={r.id}
                            className={`rounded-xl p-3 text-xs ${
                              r.author_id === user?.id ? 'bg-[#F6F9F6]' : 'border border-emerald-200 bg-emerald-50'
                            }`}
                          >
                            <p className="font-bold text-[#0D3B26]">
                              {r.author_id === user?.id ? 'You' : 'Agricultural Expert'} · {formatDateTime(r.created_at)}
                            </p>
                            <p className="mt-1 whitespace-pre-wrap text-[#132018]">{r.response_text}</p>
                          </div>
                        ))}
                      </div>
                    )}

                    <div className="flex gap-2 pt-2">
                      <Input
                        value={replyText[q.id] || ''}
                        onChange={(e) => setReplyText((p) => ({ ...p, [q.id]: e.target.value }))}
                        placeholder="Add a follow-up message or expert response..."
                      />
                      <Button size="sm" loading={sendResponse.isPending} onClick={() => sendResponse.mutate(q.id)}>
                        <Send className="h-3.5 w-3.5" />
                      </Button>
                    </div>
                  </Card>
                );
              })}
            </div>
          )}
        </div>
      )}

      {tab === 'experts' && (
        verifiedExperts.length === 0 ? (
          <EmptyState
            icon={<ShieldCheck className="h-7 w-7" />}
            title="No verified experts onboarded yet"
            description="TerraKisanix never displays fake or unverified expert profiles. Qualified agronomists can apply below and appear here only after admin verification."
            action={<Button variant="outline" onClick={() => setTab('apply')}>Apply as an Expert</Button>}
          />
        ) : (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {verifiedExperts.map((ex) => (
              <Card key={ex.id} className="space-y-3">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <h3 className="text-base font-extrabold text-[#0D3B26]">
                      {ex.public_profile?.full_name || 'Verified Agronomist'}
                    </h3>
                    <p className="text-xs font-medium text-[#4A5D52]">{ex.qualification}</p>
                  </div>
                  <Badge variant="green"><CheckCircle2 className="h-3 w-3" /> Verified</Badge>
                </div>
                {ex.organization && <p className="text-xs text-[#2E4235]">{ex.organization}</p>}
                {ex.bio && <p className="text-xs text-[#4A5D52]">{ex.bio}</p>}
                <div className="flex flex-wrap gap-1.5">
                  {ex.specialization_areas.map((s) => <Badge key={s} variant="slate">{s}</Badge>)}
                </div>
                <p className="text-[11px] text-[#4A5D52]">
                  {ex.district || 'Pan-India'}{ex.state ? `, ${ex.state}` : ''} · {ex.languages.join(', ')}
                </p>
              </Card>
            ))}
          </div>
        )
      )}

      {tab === 'apply' && (
        <Card className="max-w-2xl space-y-4">
          <div className="flex items-center justify-between gap-2">
            <div>
              <h3 className="text-lg font-extrabold text-[#0D3B26]">Agricultural Expert Application</h3>
              <p className="text-xs text-[#4A5D52]">
                Upload credentials privately for TerraKisanix admin review.
              </p>
            </div>
            {myExpertProfile && (
              <Badge
                variant={
                  myExpertProfile.verification_status === 'verified'
                    ? 'green'
                    : myExpertProfile.verification_status === 'rejected'
                    ? 'red'
                    : 'yellow'
                }
              >
                Status: {myExpertProfile.verification_status}
              </Badge>
            )}
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <Label>Qualification *</Label>
              <Input value={expertForm.qualification} onChange={(e) => setExpertForm({ ...expertForm, qualification: e.target.value })} placeholder="e.g. M.Sc. Agronomy, PJTSAU" />
            </div>
            <div>
              <Label>Organization / KVK</Label>
              <Input value={expertForm.organization} onChange={(e) => setExpertForm({ ...expertForm, organization: e.target.value })} placeholder="e.g. KVK / Independent" />
            </div>
            <div>
              <Label>Specializations (comma-separated)</Label>
              <Input value={expertForm.specialization_areas} onChange={(e) => setExpertForm({ ...expertForm, specialization_areas: e.target.value })} placeholder="Paddy, Chilli, Soil Health" />
            </div>
            <div>
              <Label>Languages (comma-separated)</Label>
              <Input value={expertForm.languages} onChange={(e) => setExpertForm({ ...expertForm, languages: e.target.value })} />
            </div>
            <div>
              <Label>State</Label>
              <Input value={expertForm.state} onChange={(e) => setExpertForm({ ...expertForm, state: e.target.value })} />
            </div>
            <div>
              <Label>District</Label>
              <Input value={expertForm.district} onChange={(e) => setExpertForm({ ...expertForm, district: e.target.value })} />
            </div>
          </div>

          <div>
            <Label>Short Bio</Label>
            <Textarea rows={3} value={expertForm.bio} onChange={(e) => setExpertForm({ ...expertForm, bio: e.target.value })} placeholder="Share your field experience and regions supported..." />
          </div>

          <div>
            <Label>Credential Document (private PDF/Image)</Label>
            <label className="inline-flex items-center gap-2 rounded-xl border border-[#DCE6DE] bg-[#F6F9F6] px-4 py-2.5 text-xs font-semibold text-[#0D3B26] hover:bg-emerald-50 cursor-pointer">
              <Upload className="h-4 w-4" />
              {credFile ? credFile.name : 'Upload Certificate / ID'}
              <input type="file" accept=".pdf,image/jpeg,image/png,image/webp" className="hidden" onChange={(e) => setCredFile(e.target.files?.[0] ?? null)} />
            </label>
          </div>

          <Button loading={applyAsExpert.isPending} onClick={() => applyAsExpert.mutate()}>
            Submit for Verification
          </Button>
        </Card>
      )}
    </div>
  );
}
