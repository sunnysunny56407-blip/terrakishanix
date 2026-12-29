import React, { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import {
  BookOpen, CalendarHeart, Plus, ScanLine, Sprout, Users,
} from 'lucide-react';
import { useAuth } from '@/context/AuthContext';
import { getSignedStorageUrl, supabase } from '@/lib/supabase';
import { Button } from '@/components/ui/button';
import { Badge, Card, EmptyState, Label, Select, Textarea } from '@/components/ui/primitives';
import { PageHeader } from '@/components/ui/states';
import { compressImageFile, formatDate, formatDateTime } from '@/lib/utils';
import type { Crop, CropScan, CropScanFollowup, ExpertQuery, FarmActivity } from '@/types/database';

function PrivateImage({ path, alt }: { path: string; alt: string }) {
  const [url, setUrl] = useState<string | null>(null);
  useEffect(() => {
    let active = true;
    getSignedStorageUrl('crop-scans', path, 3600).then((u) => active && setUrl(u));
    return () => { active = false; };
  }, [path]);
  if (!url) return null;
  return <img src={url} alt={alt} className="mt-2 h-36 w-full max-w-xs rounded-xl object-cover border border-[#DCE6DE]" />;
}

interface TimelineEntry {
  id: string;
  date: string;
  kind: 'sowing' | 'scan' | 'followup' | 'activity' | 'expert';
  title: string;
  detail: string;
  badge?: string;
  imagePath?: string | null;
}

export function CropHealthJourneyPage() {
  const { user } = useAuth();
  const qc = useQueryClient();
  const [params, setParams] = useSearchParams();
  const cropIdParam = params.get('cropId') || '';

  const [showFollowup, setShowFollowup] = useState(false);
  const [selectedScanId, setSelectedScanId] = useState('');
  const [notes, setNotes] = useState('');
  const [statusNote, setStatusNote] = useState<CropScanFollowup['farmer_status_note']>('monitoring');
  const [photo, setPhoto] = useState<File | null>(null);

  const { data: crops = [] } = useQuery({
    queryKey: ['crops', user?.id],
    enabled: Boolean(user?.id),
    queryFn: async () => {
      const { data } = await supabase.from('crops').select('*').eq('farmer_id', user!.id).order('created_at', { ascending: false });
      return (data ?? []) as Crop[];
    },
  });

  const activeCropId = cropIdParam ? Number(cropIdParam) : null;

  const { data: scans = [] } = useQuery({
    queryKey: ['journey-scans', user?.id, activeCropId],
    enabled: Boolean(user?.id),
    queryFn: async () => {
      let q = supabase.from('crop_scans').select('*').eq('farmer_id', user!.id).order('created_at', { ascending: false });
      if (activeCropId) q = q.eq('crop_id', activeCropId);
      const { data } = await q;
      return (data ?? []) as CropScan[];
    },
  });

  const { data: followups = [] } = useQuery({
    queryKey: ['journey-followups', user?.id, activeCropId],
    enabled: Boolean(user?.id),
    queryFn: async () => {
      let q = supabase.from('crop_scan_followups').select('*').eq('farmer_id', user!.id).order('observed_at', { ascending: false });
      if (activeCropId) q = q.eq('crop_id', activeCropId);
      const { data } = await q;
      return (data ?? []) as CropScanFollowup[];
    },
  });

  const { data: activities = [] } = useQuery({
    queryKey: ['journey-activities', user?.id, activeCropId],
    enabled: Boolean(user?.id),
    queryFn: async () => {
      let q = supabase.from('farm_activities').select('*').eq('farmer_id', user!.id).order('activity_date', { ascending: false });
      if (activeCropId) q = q.eq('crop_id', activeCropId);
      const { data } = await q;
      return (data ?? []) as FarmActivity[];
    },
  });

  const { data: expertQueries = [] } = useQuery({
    queryKey: ['journey-experts', user?.id, activeCropId],
    enabled: Boolean(user?.id),
    queryFn: async () => {
      let q = supabase.from('expert_queries').select('*').eq('farmer_id', user!.id).order('created_at', { ascending: false });
      if (activeCropId) q = q.eq('crop_id', activeCropId);
      const { data } = await q;
      return (data ?? []) as ExpertQuery[];
    },
  });

  const addFollowup = useMutation({
    mutationFn: async () => {
      if (!user) throw new Error('Login is temporarily disabled. Re-enable authentication later to log follow-ups.');
      if (!selectedScanId) throw new Error('Choose a previous crop scan to follow up on');
      if (!notes.trim()) throw new Error('Enter your field observation notes');
      let uploadedPath: string | null = null;
      if (photo) {
        const compressed = await compressImageFile(photo);
        const safe = compressed.name.replace(/[^a-zA-Z0-9._-]/g, '_');
        uploadedPath = `${user!.id}/followups/${Date.now()}-${safe}`;
        const { error: upErr } = await supabase.storage
          .from('crop-scans')
          .upload(uploadedPath, compressed, { upsert: true, contentType: compressed.type });
        if (upErr) throw upErr;
      }
      const linkedScan = scans.find((s) => s.id === Number(selectedScanId));
      const { error } = await supabase.from('crop_scan_followups').insert({
        crop_scan_id: Number(selectedScanId),
        crop_id: linkedScan?.crop_id ?? activeCropId,
        farmer_id: user!.id,
        image_path: uploadedPath,
        observation_notes: notes.trim(),
        farmer_status_note: statusNote,
      });
      if (error) throw error;
    },
    onSuccess: () => {
      toast.success('Follow-up observation added to Crop Health Journey.');
      setShowFollowup(false);
      setNotes('');
      setPhoto(null);
      qc.invalidateQueries({ queryKey: ['journey-followups', user?.id, activeCropId] });
    },
    onError: (e: Error) => toast.error(e.message),
  });

  // Build chronological timeline
  const entries: TimelineEntry[] = [];
  const filteredCrops = activeCropId ? crops.filter((c) => c.id === activeCropId) : crops;
  filteredCrops.forEach((c) => {
    if (c.sowing_date) {
      entries.push({
        id: `sow-${c.id}`,
        date: c.sowing_date,
        kind: 'sowing',
        title: `Sown: ${c.crop_name}`,
        detail: `${c.variety || 'Standard variety'} · Current stage: ${c.growth_stage}`,
        badge: 'Farmer Record',
      });
    }
  });
  scans.forEach((s) => {
    entries.push({
      id: `scan-${s.id}`,
      date: s.created_at,
      kind: 'scan',
      title: `Crop Scan: ${s.crop_name_input || 'Observation'}`,
      detail: s.ai_identification || s.uncertainty_notes || 'Photo uploaded',
      badge: 'AI Observation',
      imagePath: s.image_path,
    });
  });
  followups.forEach((f) => {
    entries.push({
      id: `fu-${f.id}`,
      date: f.observed_at,
      kind: 'followup',
      title: `Follow-up Check (${f.farmer_status_note.replace(/_/g, ' ')})`,
      detail: f.observation_notes,
      badge: 'Farmer Follow-up',
      imagePath: f.image_path,
    });
  });
  activities.forEach((a) => {
    entries.push({
      id: `act-${a.id}`,
      date: a.activity_date,
      kind: 'activity',
      title: a.title,
      detail: `${a.activity_type}${a.description ? ` — ${a.description}` : ''}`,
      badge: 'Farm Diary',
    });
  });
  expertQueries.forEach((eq) => {
    entries.push({
      id: `eq-${eq.id}`,
      date: eq.created_at,
      kind: 'expert',
      title: `Expert Case: ${eq.subject}`,
      detail: eq.description,
      badge: `Expert · ${eq.status}`,
    });
  });
  entries.sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());

  const iconFor = (k: TimelineEntry['kind']) => {
    if (k === 'sowing') return <Sprout className="h-4 w-4 text-emerald-700" />;
    if (k === 'scan') return <ScanLine className="h-4 w-4 text-amber-700" />;
    if (k === 'followup') return <CalendarHeart className="h-4 w-4 text-sky-700" />;
    if (k === 'expert') return <Users className="h-4 w-4 text-violet-700" />;
    return <BookOpen className="h-4 w-4 text-[#0D3B26]" />;
  };

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Persistent Crop Timeline"
        title="Crop Health Journey"
        subtitle="Clearly distinguishes farmer-provided records, AI-generated observations, and expert consultations in chronological order. No automatic health improvement claims are made without evidence."
        action={
          <div className="flex flex-wrap items-center gap-2">
            <Select
              className="w-52 py-2 text-xs"
              value={cropIdParam}
              onChange={(e) => setParams(e.target.value ? { cropId: e.target.value } : {})}
            >
              <option value="">All Crop Cycles</option>
              {crops.map((c) => <option key={c.id} value={c.id}>{c.crop_name} ({c.growth_stage})</option>)}
            </Select>
            {scans.length > 0 && (
              <Button size="sm" variant="emerald" onClick={() => setShowFollowup((v) => !v)}>
                <Plus className="h-4 w-4" /> Add Follow-up
              </Button>
            )}
          </div>
        }
      />

      {showFollowup && (
        <Card className="border-sky-200 bg-sky-50/40 space-y-3">
          <h3 className="text-base font-bold text-[#0D3B26]">Log Follow-up Observation &amp; Photo</h3>
          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <Label>Original Crop Scan *</Label>
              <Select value={selectedScanId} onChange={(e) => setSelectedScanId(e.target.value)}>
                <option value="">Select scan to compare with...</option>
                {scans.map((s) => (
                  <option key={s.id} value={s.id}>
                    #{s.id} · {s.crop_name_input || 'Crop'} ({formatDate(s.created_at)})
                  </option>
                ))}
              </Select>
            </div>
            <div>
              <Label>Farmer Observation Status</Label>
              <Select value={statusNote} onChange={(e) => setStatusNote(e.target.value as CropScanFollowup['farmer_status_note'])}>
                <option value="monitoring">Still monitoring</option>
                <option value="looks_better">Looks better (farmer observation)</option>
                <option value="no_change">No noticeable change</option>
                <option value="looks_worse">Looks worse (farmer observation)</option>
                <option value="resolved_by_expert">Resolved after expert visit</option>
              </Select>
            </div>
          </div>
          <div>
            <Label>Observation Notes *</Label>
            <Textarea rows={2} value={notes} onChange={(e) => setNotes(e.target.value)} placeholder="Describe what changed since the last scan..." />
          </div>
          <div>
            <Label>Follow-up Photo (optional)</Label>
            <input type="file" accept="image/jpeg,image/png,image/webp" onChange={(e) => setPhoto(e.target.files?.[0] ?? null)} className="text-xs" />
          </div>
          <div className="flex justify-end gap-2">
            <Button size="sm" variant="outline" onClick={() => setShowFollowup(false)}>Cancel</Button>
            <Button size="sm" variant="primary" loading={addFollowup.isPending} onClick={() => addFollowup.mutate()}>Save Follow-up</Button>
          </div>
        </Card>
      )}

      {entries.length === 0 ? (
        <EmptyState
          icon={<CalendarHeart className="h-7 w-7" />}
          title="Your crop timeline is empty"
          description="Register a crop in My Farm, record a farm activity in Farm Diary, or upload a Crop Scan to start building your crop's health journey."
        />
      ) : (
        <div className="relative space-y-4 pl-6 before:absolute before:bottom-2 before:left-2.5 before:top-2 before:w-0.5 before:bg-[#DCE6DE]">
          {entries.map((entry) => (
            <div key={entry.id} className="relative">
              <div className="absolute -left-6 top-3 flex h-5.5 w-5.5 items-center justify-center rounded-full border border-[#DCE6DE] bg-white shadow-xs">
                {iconFor(entry.kind)}
              </div>
              <Card className="p-4">
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div>
                    <p className="text-sm font-extrabold text-[#0D3B26]">{entry.title}</p>
                    <p className="text-[11px] text-[#4A5D52]">{formatDateTime(entry.date)}</p>
                  </div>
                  <Badge variant={entry.kind === 'scan' ? 'yellow' : entry.kind === 'expert' ? 'blue' : 'green'}>
                    {entry.badge}
                  </Badge>
                </div>
                <p className="mt-2 text-xs leading-relaxed text-[#2E4235]">{entry.detail}</p>
                {entry.imagePath && <PrivateImage path={entry.imagePath} alt={entry.title} />}
              </Card>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
