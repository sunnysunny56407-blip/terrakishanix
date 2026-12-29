import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import {
  AlertTriangle, Camera, CheckCircle2, Info, ScanLine, ShieldAlert, Upload, Users,
} from 'lucide-react';
import { useAuth } from '@/context/AuthContext';
import { callEdgeFunction, getSignedStorageUrl, supabase } from '@/lib/supabase';
import { Button } from '@/components/ui/button';
import { Badge, Card, EmptyState, Input, Label, Select, Textarea } from '@/components/ui/primitives';
import { ConfigNotice, PageHeader } from '@/components/ui/states';
import { compressImageFile, formatDateTime, GROWTH_STAGES } from '@/lib/utils';
import type { Crop, CropScan, Farm, FarmField } from '@/types/database';

function ScanThumbnail({ path }: { path: string }) {
  const [url, setUrl] = useState<string | null>(null);
  useEffect(() => {
    let active = true;
    getSignedStorageUrl('crop-scans', path, 3600).then((u) => {
      if (active) setUrl(u);
    });
    return () => {
      active = false;
    };
  }, [path]);
  if (!url) return <div className="h-36 w-full rounded-xl bg-[#EEF4EF] animate-pulse" />;
  return <img src={url} alt="Uploaded crop photograph" className="h-36 w-full rounded-xl object-cover border border-[#DCE6DE]" />;
}

export function CropScanPage() {
  const { user, profile } = useAuth();
  const qc = useQueryClient();

  const [file, setFile] = useState<File | null>(null);
  const [preview, setPreview] = useState<string | null>(null);
  const [farmId, setFarmId] = useState('');
  const [fieldId, setFieldId] = useState('');
  const [cropId, setCropId] = useState('');
  const [cropNameInput, setCropNameInput] = useState('');
  const [plantPart, setPlantPart] = useState('Leaves');
  const [growthStage, setGrowthStage] = useState('Vegetative');
  const [cropAgeDays, setCropAgeDays] = useState('');
  const [symptomDescription, setSymptomDescription] = useState('');
  const [symptomsStarted, setSymptomsStarted] = useState('');
  const [recentWeather, setRecentWeather] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [missingSecret, setMissingSecret] = useState<string | null>(null);
  const [latestResult, setLatestResult] = useState<CropScan | null>(null);

  const { data: farms = [] } = useQuery({
    queryKey: ['farms', user?.id],
    enabled: Boolean(user?.id),
    queryFn: async () => {
      const { data } = await supabase.from('farms').select('*').eq('farmer_id', user!.id);
      return (data ?? []) as Farm[];
    },
  });

  const { data: fields = [] } = useQuery({
    queryKey: ['farm-fields-scan', farmId],
    enabled: Boolean(farmId),
    queryFn: async () => {
      const { data } = await supabase.from('farm_fields').select('*').eq('farm_id', Number(farmId));
      return (data ?? []) as FarmField[];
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
      const { data } = await supabase
        .from('crop_scans')
        .select('*')
        .eq('farmer_id', user!.id)
        .order('created_at', { ascending: false });
      return (data ?? []) as CropScan[];
    },
  });

  const onFilePick = async (selected: File | null) => {
    if (!selected) return;
    if (!['image/jpeg', 'image/png', 'image/webp'].includes(selected.type)) {
      toast.error('Please upload a JPG, PNG, or WebP photograph.');
      return;
    }
    const compressed = await compressImageFile(selected);
    setFile(compressed);
    setPreview(URL.createObjectURL(compressed));
  };

  const handleAnalyze = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user || !file) {
      toast.error('Please capture or upload a crop photo first.');
      return;
    }

    setSubmitting(true);
    setMissingSecret(null);

    try {
      const safeName = file.name.replace(/[^a-zA-Z0-9._-]/g, '_');
      const path = `${user.id}/${Date.now()}-${safeName}`;
      const { error: uploadErr } = await supabase.storage
        .from('crop-scans')
        .upload(path, file, { upsert: true, contentType: file.type });

      if (uploadErr) throw uploadErr;

      const selectedCrop = crops.find((c) => c.id === Number(cropId));
      const loc = [profile?.district, profile?.state].filter(Boolean).join(', ');

      const { data, error } = await callEdgeFunction<{
        status?: string;
        missingSecret?: string;
        scan?: CropScan;
        message?: string;
      }>('crop-scan', {
        imagePath: path,
        imageUrl: path,
        farmId: farmId ? Number(farmId) : null,
        cropId: cropId ? Number(cropId) : null,
        cropNameInput: cropNameInput.trim() || selectedCrop?.crop_name || null,
        plantPart,
        cropAgeDays: cropAgeDays ? Number(cropAgeDays) : null,
        recentWeather: [
          recentWeather.trim(),
          symptomDescription.trim() ? `Symptoms: ${symptomDescription.trim()}` : '',
          symptomsStarted ? `Started: ${symptomsStarted}` : '',
          `Stage: ${growthStage}`,
        ].filter(Boolean).join(' | '),
        locationText: loc || null,
      });

      if (data?.status === 'configuration_required') {
        setMissingSecret(data.missingSecret || 'GEMINI_API_KEY');
        if (data.scan) setLatestResult(data.scan);
        toast.warning('Photo saved securely! Configure GEMINI_API_KEY for automated AI analysis, or share with Expert Connect.');
      } else if (error) {
        toast.error(error);
      } else if (data?.scan) {
        setLatestResult(data.scan);
        toast.success('Crop visual assessment completed!');
      }

      qc.invalidateQueries({ queryKey: ['crop-scans-all', user.id] });
      qc.invalidateQueries({ queryKey: ['crop-scans-recent', user.id] });
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Failed to submit crop scan');
    } finally {
      setSubmitting(false);
    }
  };

  const statusBadge = (scan: CropScan) => {
    if (scan.analysis_status === 'configuration_required') return <Badge variant="yellow">Config required</Badge>;
    if (scan.analysis_status === 'failed') return <Badge variant="red">Failed</Badge>;
    if (scan.confidence_level === 'uncertain') return <Badge variant="yellow">Inconclusive / Uncertain</Badge>;
    if (scan.confidence_level === 'low') return <Badge variant="yellow">Possible issue (low certainty)</Badge>;
    return <Badge variant="green">Assessment completed</Badge>;
  };

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="AI Crop Doctor · Private Storage"
        title="Crop Scan"
        subtitle="Capture or upload a crop photograph for structured preliminary visual observations. Uncertain findings are never presented as confirmed disease diagnoses or pesticide prescriptions."
      />

      {missingSecret && (
        <ConfigNotice
          title="Vision AI Provider Requires Backend Key"
          message="Your photograph was uploaded privately to Supabase Storage and saved in your crop history. To enable automated visual analysis, configure GEMINI_API_KEY in Supabase Edge Function secrets — or send this saved photo directly to an agricultural expert via Expert Connect."
          secretName={missingSecret}
        />
      )}

      <div className="grid gap-6 lg:grid-cols-12">
        {/* Intake Form */}
        <Card className="lg:col-span-6">
          <h2 className="mb-4 flex items-center gap-2 text-base font-extrabold text-[#0D3B26]">
            <ScanLine className="h-5 w-5 text-[#15803D]" /> Submit Crop Photograph
          </h2>

          <form onSubmit={handleAnalyze} className="space-y-4">
            {/* Image Picker */}
            <div>
              <Label>Crop Photograph *</Label>
              {preview ? (
                <div className="relative overflow-hidden rounded-2xl border border-[#DCE6DE]">
                  <img src={preview} alt="Preview" className="h-56 w-full object-cover" />
                  <button
                    type="button"
                    onClick={() => { setFile(null); setPreview(null); }}
                    className="absolute right-2.5 top-2.5 rounded-lg bg-[#0D3B26]/85 px-2.5 py-1 text-xs font-bold text-white cursor-pointer"
                  >
                    Change Photo
                  </button>
                </div>
              ) : (
                <div className="grid gap-3 sm:grid-cols-2">
                  <label className="flex flex-col items-center justify-center rounded-2xl border-2 border-dashed border-[#16A34A]/50 bg-emerald-50/40 p-6 text-center transition hover:bg-emerald-50 cursor-pointer">
                    <Camera className="mb-2 h-7 w-7 text-[#15803D]" />
                    <span className="text-xs font-bold text-[#0D3B26]">Capture with Camera</span>
                    <span className="mt-0.5 text-[10px] text-[#4A5D52]">Best in daylight</span>
                    <input
                      type="file"
                      accept="image/jpeg,image/png,image/webp"
                      capture="environment"
                      className="hidden"
                      onChange={(e) => onFilePick(e.target.files?.[0] ?? null)}
                    />
                  </label>
                  <label className="flex flex-col items-center justify-center rounded-2xl border-2 border-dashed border-[#DCE6DE] bg-[#F6F9F6] p-6 text-center transition hover:bg-white cursor-pointer">
                    <Upload className="mb-2 h-7 w-7 text-[#4A5D52]" />
                    <span className="text-xs font-bold text-[#132018]">Upload Existing Photo</span>
                    <span className="mt-0.5 text-[10px] text-[#4A5D52]">JPG, PNG or WebP (auto-compressed)</span>
                    <input
                      type="file"
                      accept="image/jpeg,image/png,image/webp"
                      className="hidden"
                      onChange={(e) => onFilePick(e.target.files?.[0] ?? null)}
                    />
                  </label>
                </div>
              )}
            </div>

            <div className="grid gap-3 sm:grid-cols-2">
              <div>
                <Label>Farm (optional)</Label>
                <Select value={farmId} onChange={(e) => { setFarmId(e.target.value); setFieldId(''); }}>
                  <option value="">Not linked to a farm</option>
                  {farms.map((f) => <option key={f.id} value={f.id}>{f.name}</option>)}
                </Select>
              </div>
              <div>
                <Label>Field / Plot (optional)</Label>
                <Select value={fieldId} onChange={(e) => setFieldId(e.target.value)} disabled={!farmId}>
                  <option value="">Select field</option>
                  {fields.map((fl) => <option key={fl.id} value={fl.id}>{fl.name}</option>)}
                </Select>
              </div>
              <div>
                <Label>Saved Crop Cycle</Label>
                <Select
                  value={cropId}
                  onChange={(e) => {
                    setCropId(e.target.value);
                    const found = crops.find((c) => c.id === Number(e.target.value));
                    if (found) {
                      setCropNameInput(found.crop_name);
                      setGrowthStage(found.growth_stage);
                    }
                  }}
                >
                  <option value="">Select crop cycle</option>
                  {crops.map((c) => <option key={c.id} value={c.id}>{c.crop_name} ({c.growth_stage})</option>)}
                </Select>
              </div>
              <div>
                <Label>Crop Name</Label>
                <Input value={cropNameInput} onChange={(e) => setCropNameInput(e.target.value)} placeholder="e.g. Chilli / Paddy" />
              </div>
              <div>
                <Label>Plant Part</Label>
                <Select value={plantPart} onChange={(e) => setPlantPart(e.target.value)}>
                  <option>Leaves</option>
                  <option>Stem / Trunk</option>
                  <option>Fruit / Pod / Grain</option>
                  <option>Flower</option>
                  <option>Roots</option>
                  <option>Whole plant / Field view</option>
                </Select>
              </div>
              <div>
                <Label>Growth Stage</Label>
                <Select value={growthStage} onChange={(e) => setGrowthStage(e.target.value)}>
                  {GROWTH_STAGES.map((g) => <option key={g} value={g}>{g}</option>)}
                </Select>
              </div>
              <div>
                <Label>Crop Age (days)</Label>
                <Input type="number" value={cropAgeDays} onChange={(e) => setCropAgeDays(e.target.value)} placeholder="e.g. 45" />
              </div>
              <div>
                <Label>When Symptoms Started</Label>
                <Input type="date" value={symptomsStarted} onChange={(e) => setSymptomsStarted(e.target.value)} />
              </div>
            </div>

            <div>
              <Label>Describe Visible Symptoms</Label>
              <Textarea rows={2} value={symptomDescription} onChange={(e) => setSymptomDescription(e.target.value)} placeholder="e.g. Yellowing at leaf margins, curling upwards, small brown spots..." />
            </div>

            <div>
              <Label>Recent Weather (optional)</Label>
              <Input value={recentWeather} onChange={(e) => setRecentWeather(e.target.value)} placeholder="e.g. Heavy rain 3 days ago, humid mornings" />
            </div>

            <div className="rounded-xl border border-amber-200 bg-amber-50 p-3 text-[11px] text-amber-950 flex gap-2">
              <ShieldAlert className="h-4 w-4 shrink-0 text-amber-600 mt-0.5" />
              <span>
                Photos are stored in a <strong>private</strong> bucket accessible only to you and admins (or experts you explicitly share with). Assessments never replace certified agronomist confirmation.
              </span>
            </div>

            <Button type="submit" size="lg" className="w-full" loading={submitting} disabled={!file}>
              <ScanLine className="h-4 w-4" /> Analyze Crop Photograph
            </Button>
          </form>
        </Card>

        {/* Structured Result Display */}
        <div className="space-y-4 lg:col-span-6">
          {latestResult ? (
            <Card className="border-emerald-200 space-y-4">
              <div className="flex flex-wrap items-start justify-between gap-2">
                <div>
                  <p className="text-[11px] font-bold uppercase tracking-wider text-[#15803D]">
                    Structured Assessment Result
                  </p>
                  <h3 className="text-lg font-extrabold text-[#0D3B26]">
                    {latestResult.ai_identification || 'Preliminary Observation'}
                  </h3>
                </div>
                {statusBadge(latestResult)}
              </div>

              <ScanThumbnail path={latestResult.image_path} />

              {latestResult.visible_symptoms?.length > 0 && (
                <div>
                  <p className="text-xs font-bold text-[#0D3B26]">Visible Symptoms Observed</p>
                  <ul className="mt-1 list-disc pl-5 text-xs text-[#2E4235] space-y-0.5">
                    {latestResult.visible_symptoms.map((s, i) => <li key={i}>{s}</li>)}
                  </ul>
                </div>
              )}

              {latestResult.possible_causes?.length > 0 && (
                <div>
                  <p className="text-xs font-bold text-[#0D3B26]">Possible Causes (not confirmed diagnosis)</p>
                  <ul className="mt-1 list-disc pl-5 text-xs text-[#2E4235] space-y-0.5">
                    {latestResult.possible_causes.map((s, i) => <li key={i}>{s}</li>)}
                  </ul>
                </div>
              )}

              {latestResult.safe_next_steps?.length > 0 && (
                <div className="rounded-xl bg-emerald-50 p-3.5">
                  <p className="flex items-center gap-1.5 text-xs font-bold text-emerald-900">
                    <CheckCircle2 className="h-4 w-4" /> Recommended Safe Next Steps
                  </p>
                  <ul className="mt-1.5 list-disc pl-5 text-xs text-emerald-900/90 space-y-0.5">
                    {latestResult.safe_next_steps.map((s, i) => <li key={i}>{s}</li>)}
                  </ul>
                </div>
              )}

              {latestResult.uncertainty_notes && (
                <div className="rounded-xl border border-amber-200 bg-amber-50 p-3 text-xs text-amber-950">
                  <p className="flex items-center gap-1 font-bold">
                    <AlertTriangle className="h-3.5 w-3.5 text-amber-600" /> Limitations &amp; Uncertainty
                  </p>
                  <p className="mt-0.5">{latestResult.uncertainty_notes}</p>
                </div>
              )}

              {latestResult.when_to_consult_expert && (
                <div className="rounded-xl border border-sky-200 bg-sky-50 p-3 text-xs text-sky-950">
                  <p className="flex items-center gap-1 font-bold">
                    <Info className="h-3.5 w-3.5 text-sky-600" /> When to Consult an Expert
                  </p>
                  <p className="mt-0.5">{latestResult.when_to_consult_expert}</p>
                </div>
              )}

              <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[#DCE6DE] pt-3">
                <span className="text-[11px] text-[#4A5D52]">
                  {formatDateTime(latestResult.created_at)}
                  {latestResult.model_used ? ` · ${latestResult.model_used}` : ''}
                </span>
                <Link to={`/experts?scanId=${latestResult.id}`}>
                  <Button size="sm" variant="primary">
                    <Users className="h-3.5 w-3.5" /> Request Expert Review
                  </Button>
                </Link>
              </div>
            </Card>
          ) : (
            <EmptyState
              icon={<ScanLine className="h-7 w-7" />}
              title="No active scan selected"
              description="Submit a clear daylight photo on the left, or click any previous scan below to inspect its saved assessment."
            />
          )}
        </div>
      </div>

      {/* Scan History */}
      <section>
        <h2 className="mb-3 text-lg font-extrabold text-[#0D3B26]">Previous Crop Scans ({scans.length})</h2>
        {scans.length === 0 ? (
          <p className="text-xs text-[#4A5D52]">Your saved crop scans will appear here.</p>
        ) : (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {scans.map((scan) => (
              <Card
                key={scan.id}
                className="tk-card-hover cursor-pointer p-3.5 space-y-2.5"
                onClick={() => setLatestResult(scan)}
              >
                <ScanThumbnail path={scan.image_path} />
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <p className="truncate text-sm font-bold text-[#0D3B26]">
                      {scan.crop_name_input || 'Crop photo'}
                    </p>
                    <p className="text-[11px] text-[#4A5D52]">{formatDateTime(scan.created_at)}</p>
                  </div>
                  {statusBadge(scan)}
                </div>
                <p className="line-clamp-2 text-xs text-[#4A5D52]">
                  {scan.ai_identification || 'Saved for review'}
                </p>
              </Card>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
