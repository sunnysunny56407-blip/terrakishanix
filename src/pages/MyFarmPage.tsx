import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { CalendarHeart, Layers, MapPin, Plus, Sprout, Trash2, Wheat } from 'lucide-react';
import { useAuth } from '@/context/AuthContext';
import { supabase } from '@/lib/supabase';
import { Button } from '@/components/ui/button';
import { Badge, Card, EmptyState, Input, Label, Select, Textarea } from '@/components/ui/primitives';
import { PageHeader } from '@/components/ui/states';
import { daysSince, formatDate, GROWTH_STAGES, INDIAN_STATES, IRRIGATION_TYPES, SOIL_TYPES } from '@/lib/utils';
import type { Crop, CropCatalogueItem, Farm, FarmField } from '@/types/database';

export function MyFarmPage() {
  const { user, profile } = useAuth();
  const qc = useQueryClient();

  const [selectedFarmId, setSelectedFarmId] = useState<number | null>(null);
  const [showFarmForm, setShowFarmForm] = useState(false);
  const [showFieldForm, setShowFieldForm] = useState(false);
  const [showCropForm, setShowCropForm] = useState(false);

  const [farmForm, setFarmForm] = useState({
    name: '',
    state: profile?.state || 'Telangana',
    district: profile?.district || 'Warangal',
    village: profile?.village || '',
    area_acres: '',
    soil_type: 'Red Sandy Loam',
    irrigation_source: 'Borewell',
    notes: '',
  });

  const [fieldForm, setFieldForm] = useState({
    name: '',
    area_acres: '',
    soil_type: 'Red Sandy Loam',
    irrigation_type: 'Borewell',
    notes: '',
  });

  const [cropForm, setCropForm] = useState({
    crop_name: '',
    variety: '',
    field_id: '',
    cultivated_area_acres: '',
    sowing_date: '',
    expected_harvest_date: '',
    growth_stage: 'Sowing / Transplanting',
    irrigation_method: 'Borewell',
    notes: '',
  });

  const { data: farms = [], isLoading } = useQuery({
    queryKey: ['farms', user?.id],
    enabled: Boolean(user?.id),
    queryFn: async () => {
      const { data, error } = await supabase
        .from('farms')
        .select('*')
        .eq('farmer_id', user!.id)
        .order('created_at', { ascending: false });
      if (error) throw error;
      return (data ?? []) as Farm[];
    },
  });

  const activeFarmId = selectedFarmId ?? farms[0]?.id ?? null;
  const activeFarm = farms.find((f) => f.id === activeFarmId) ?? null;

  const { data: fields = [] } = useQuery({
    queryKey: ['farm-fields', activeFarmId],
    enabled: Boolean(activeFarmId),
    queryFn: async () => {
      const { data } = await supabase
        .from('farm_fields')
        .select('*')
        .eq('farm_id', activeFarmId!)
        .order('created_at', { ascending: true });
      return (data ?? []) as FarmField[];
    },
  });

  const { data: crops = [] } = useQuery({
    queryKey: ['crops', user?.id],
    enabled: Boolean(user?.id),
    queryFn: async () => {
      const { data } = await supabase
        .from('crops')
        .select('*')
        .eq('farmer_id', user!.id)
        .order('created_at', { ascending: false });
      return (data ?? []) as Crop[];
    },
  });

  const { data: catalogue = [] } = useQuery({
    queryKey: ['crop-catalogue'],
    queryFn: async () => {
      const { data } = await supabase.from('crop_catalogue').select('*').order('crop_name');
      return (data ?? []) as CropCatalogueItem[];
    },
  });

  const createFarm = useMutation({
    mutationFn: async () => {
      if (!user) throw new Error('Login is temporarily disabled. Re-enable authentication later to save farms to Supabase.');
      if (!farmForm.name.trim()) throw new Error('Farm name is required');
      const { data, error } = await supabase
        .from('farms')
        .insert({
          farmer_id: user!.id,
          name: farmForm.name.trim(),
          state: farmForm.state,
          district: farmForm.district,
          village: farmForm.village.trim() || farmForm.district,
          area_acres: farmForm.area_acres ? Number(farmForm.area_acres) : null,
          soil_type: farmForm.soil_type,
          irrigation_source: farmForm.irrigation_source,
          notes: farmForm.notes.trim() || null,
        })
        .select('*')
        .single();
      if (error) throw error;
      return data as Farm;
    },
    onSuccess: (created) => {
      toast.success(`Farm "${created.name}" added.`);
      qc.invalidateQueries({ queryKey: ['farms', user?.id] });
      setSelectedFarmId(created.id);
      setShowFarmForm(false);
      setFarmForm({ ...farmForm, name: '', area_acres: '', notes: '' });
    },
    onError: (e: Error) => toast.error(e.message),
  });

  const deleteFarm = useMutation({
    mutationFn: async (id: number) => {
      const { error } = await supabase.from('farms').delete().eq('id', id);
      if (error) throw error;
    },
    onSuccess: () => {
      toast.success('Farm deleted.');
      setSelectedFarmId(null);
      qc.invalidateQueries({ queryKey: ['farms', user?.id] });
      qc.invalidateQueries({ queryKey: ['crops', user?.id] });
    },
    onError: (e: Error) => toast.error(e.message),
  });

  const createField = useMutation({
    mutationFn: async () => {
      if (!user) throw new Error('Login is temporarily disabled. Re-enable authentication later to save fields.');
      if (!activeFarmId) throw new Error('Select a farm first');
      if (!fieldForm.name.trim()) throw new Error('Field name is required');
      const { error } = await supabase.from('farm_fields').insert({
        farm_id: activeFarmId,
        farmer_id: user!.id,
        name: fieldForm.name.trim(),
        area_acres: fieldForm.area_acres ? Number(fieldForm.area_acres) : null,
        soil_type: fieldForm.soil_type,
        irrigation_type: fieldForm.irrigation_type,
        notes: fieldForm.notes.trim() || null,
      });
      if (error) throw error;
    },
    onSuccess: () => {
      toast.success('Field added.');
      qc.invalidateQueries({ queryKey: ['farm-fields', activeFarmId] });
      setShowFieldForm(false);
      setFieldForm({ ...fieldForm, name: '', area_acres: '', notes: '' });
    },
    onError: (e: Error) => toast.error(e.message),
  });

  const createCrop = useMutation({
    mutationFn: async () => {
      if (!user) throw new Error('Login is temporarily disabled. Re-enable authentication later to save crops.');
      if (!activeFarmId) throw new Error('Select a farm first');
      if (!cropForm.crop_name.trim()) throw new Error('Crop name is required');
      const { error } = await supabase.from('crops').insert({
        farm_id: activeFarmId,
        field_id: cropForm.field_id ? Number(cropForm.field_id) : null,
        farmer_id: user!.id,
        crop_name: cropForm.crop_name.trim(),
        variety: cropForm.variety.trim() || null,
        cultivated_area_acres: cropForm.cultivated_area_acres ? Number(cropForm.cultivated_area_acres) : null,
        sowing_date: cropForm.sowing_date || null,
        expected_harvest_date: cropForm.expected_harvest_date || null,
        growth_stage: cropForm.growth_stage,
        irrigation_method: cropForm.irrigation_method,
        status: 'active',
        notes: cropForm.notes.trim() || null,
      });
      if (error) throw error;
    },
    onSuccess: () => {
      toast.success('Crop cycle registered! AI Saathi & Crop Scan can now use it.');
      qc.invalidateQueries({ queryKey: ['crops', user?.id] });
      setShowCropForm(false);
      setCropForm({
        crop_name: '',
        variety: '',
        field_id: '',
        cultivated_area_acres: '',
        sowing_date: '',
        expected_harvest_date: '',
        growth_stage: 'Sowing / Transplanting',
        irrigation_method: 'Borewell',
        notes: '',
      });
    },
    onError: (e: Error) => toast.error(e.message),
  });

  const updateCropStage = useMutation({
    mutationFn: async ({ id, growth_stage, status }: { id: number; growth_stage?: string; status?: string }) => {
      const patch: Record<string, string> = {};
      if (growth_stage) patch.growth_stage = growth_stage;
      if (status) patch.status = status;
      const { error } = await supabase.from('crops').update(patch).eq('id', id);
      if (error) throw error;
    },
    onSuccess: () => {
      toast.success('Crop updated.');
      qc.invalidateQueries({ queryKey: ['crops', user?.id] });
    },
  });

  const farmCrops = crops.filter((c) => c.farm_id === activeFarmId);

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Farm Memory Source of Truth"
        title="My Farm"
        subtitle="Manage your farms, individual fields, and persistent crop cycles. AI Saathi and Crop Scan reference these saved records with your consent."
        action={
          <Button onClick={() => setShowFarmForm((v) => !v)}>
            <Plus className="h-4 w-4" /> Add Farm
          </Button>
        }
      />

      {showFarmForm && (
        <Card className="border-emerald-200 bg-emerald-50/40">
          <h3 className="mb-4 text-base font-bold text-[#0D3B26]">Register a New Farm</h3>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            <div>
              <Label>Farm Name *</Label>
              <Input value={farmForm.name} onChange={(e) => setFarmForm({ ...farmForm, name: e.target.value })} placeholder="e.g. East Canal Farm" />
            </div>
            <div>
              <Label>State</Label>
              <Select
                value={farmForm.state}
                onChange={(e) =>
                  setFarmForm({
                    ...farmForm,
                    state: e.target.value,
                    district: INDIAN_STATES[e.target.value]?.[0] || '',
                  })
                }
              >
                {Object.keys(INDIAN_STATES).map((s) => <option key={s} value={s}>{s}</option>)}
              </Select>
            </div>
            <div>
              <Label>District</Label>
              <Select value={farmForm.district} onChange={(e) => setFarmForm({ ...farmForm, district: e.target.value })}>
                {(INDIAN_STATES[farmForm.state] || []).map((d) => <option key={d} value={d}>{d}</option>)}
              </Select>
            </div>
            <div>
              <Label>Village / Mandal</Label>
              <Input value={farmForm.village} onChange={(e) => setFarmForm({ ...farmForm, village: e.target.value })} placeholder="Village name" />
            </div>
            <div>
              <Label>Total Area (acres)</Label>
              <Input type="number" step="0.1" value={farmForm.area_acres} onChange={(e) => setFarmForm({ ...farmForm, area_acres: e.target.value })} placeholder="e.g. 5.5" />
            </div>
            <div>
              <Label>Soil Type</Label>
              <Select value={farmForm.soil_type} onChange={(e) => setFarmForm({ ...farmForm, soil_type: e.target.value })}>
                {SOIL_TYPES.map((s) => <option key={s} value={s}>{s}</option>)}
              </Select>
            </div>
            <div>
              <Label>Irrigation Source</Label>
              <Select value={farmForm.irrigation_source} onChange={(e) => setFarmForm({ ...farmForm, irrigation_source: e.target.value })}>
                {IRRIGATION_TYPES.map((i) => <option key={i} value={i}>{i}</option>)}
              </Select>
            </div>
            <div className="sm:col-span-2">
              <Label>Notes (optional)</Label>
              <Input value={farmForm.notes} onChange={(e) => setFarmForm({ ...farmForm, notes: e.target.value })} placeholder="Any soil test or water notes" />
            </div>
          </div>
          <div className="mt-4 flex justify-end gap-2">
            <Button variant="outline" onClick={() => setShowFarmForm(false)}>Cancel</Button>
            <Button loading={createFarm.isPending} onClick={() => createFarm.mutate()}>Save Farm</Button>
          </div>
        </Card>
      )}

      {!isLoading && farms.length === 0 ? (
        <EmptyState
          icon={<Sprout className="h-7 w-7" />}
          title="No farms added yet"
          description="Create your first farm to start tracking individual fields, crop cycles, scans, and farm expenses."
          action={<Button onClick={() => setShowFarmForm(true)}><Plus className="h-4 w-4" /> Add My First Farm</Button>}
        />
      ) : (
        <div className="grid gap-5 lg:grid-cols-12">
          {/* Farms List */}
          <div className="space-y-3 lg:col-span-4">
            <h2 className="text-xs font-bold uppercase tracking-wider text-[#4A5D52]">Your Farms ({farms.length})</h2>
            {farms.map((farm) => {
              const selected = farm.id === activeFarmId;
              const count = crops.filter((c) => c.farm_id === farm.id).length;
              return (
                <button
                  key={farm.id}
                  onClick={() => setSelectedFarmId(farm.id)}
                  className={`w-full rounded-2xl border p-4 text-left transition cursor-pointer ${
                    selected
                      ? 'border-[#16A34A] bg-[#0D3B26] text-white shadow-md'
                      : 'border-[#DCE6DE] bg-white text-[#132018] hover:border-[#B6CCB9]'
                  }`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <h3 className="font-extrabold">{farm.name}</h3>
                    <Badge variant={selected ? 'yellow' : 'green'}>{count} crops</Badge>
                  </div>
                  <p className={`mt-1 flex items-center gap-1 text-xs ${selected ? 'text-emerald-100/80' : 'text-[#4A5D52]'}`}>
                    <MapPin className="h-3.5 w-3.5" /> {farm.village}, {farm.district}, {farm.state}
                  </p>
                  <div className={`mt-2 flex flex-wrap gap-2 text-[11px] ${selected ? 'text-emerald-100/90' : 'text-[#4A5D52]'}`}>
                    {farm.area_acres && <span>{farm.area_acres} acres</span>}
                    {farm.soil_type && <span>· {farm.soil_type}</span>}
                    {farm.irrigation_source && <span>· {farm.irrigation_source}</span>}
                  </div>
                </button>
              );
            })}
          </div>

          {/* Selected Farm Detail: Fields & Crops */}
          {activeFarm && (
            <div className="space-y-5 lg:col-span-8">
              <Card>
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <h2 className="text-xl font-extrabold text-[#0D3B26]">{activeFarm.name}</h2>
                    <p className="text-xs text-[#4A5D52]">
                      {activeFarm.village}, {activeFarm.district}, {activeFarm.state} · {activeFarm.soil_type || 'Soil unspecified'} · {activeFarm.irrigation_source || 'Irrigation unspecified'}
                    </p>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    <Button size="sm" variant="outline" onClick={() => setShowFieldForm((v) => !v)}>
                      <Layers className="h-3.5 w-3.5" /> Add Field
                    </Button>
                    <Button size="sm" variant="emerald" onClick={() => setShowCropForm((v) => !v)}>
                      <Wheat className="h-3.5 w-3.5" /> Add Crop
                    </Button>
                    <Button
                      size="sm"
                      variant="dangerOutline"
                      onClick={() => {
                        if (window.confirm(`Delete farm "${activeFarm.name}" and its linked records?`)) {
                          deleteFarm.mutate(activeFarm.id);
                        }
                      }}
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </Button>
                  </div>
                </div>

                {/* Add Field Form */}
                {showFieldForm && (
                  <div className="mt-4 rounded-xl border border-[#DCE6DE] bg-[#F6F9F6] p-4 space-y-3">
                    <p className="text-sm font-bold text-[#0D3B26]">New Field / Plot</p>
                    <div className="grid gap-3 sm:grid-cols-2">
                      <div>
                        <Label>Field Name *</Label>
                        <Input value={fieldForm.name} onChange={(e) => setFieldForm({ ...fieldForm, name: e.target.value })} placeholder="e.g. South Plot" />
                      </div>
                      <div>
                        <Label>Area (acres)</Label>
                        <Input type="number" step="0.1" value={fieldForm.area_acres} onChange={(e) => setFieldForm({ ...fieldForm, area_acres: e.target.value })} />
                      </div>
                      <div>
                        <Label>Soil Type</Label>
                        <Select value={fieldForm.soil_type} onChange={(e) => setFieldForm({ ...fieldForm, soil_type: e.target.value })}>
                          {SOIL_TYPES.map((s) => <option key={s} value={s}>{s}</option>)}
                        </Select>
                      </div>
                      <div>
                        <Label>Irrigation Type</Label>
                        <Select value={fieldForm.irrigation_type} onChange={(e) => setFieldForm({ ...fieldForm, irrigation_type: e.target.value })}>
                          {IRRIGATION_TYPES.map((i) => <option key={i} value={i}>{i}</option>)}
                        </Select>
                      </div>
                    </div>
                    <div className="flex justify-end gap-2">
                      <Button size="sm" variant="outline" onClick={() => setShowFieldForm(false)}>Cancel</Button>
                      <Button size="sm" loading={createField.isPending} onClick={() => createField.mutate()}>Save Field</Button>
                    </div>
                  </div>
                )}

                {/* Add Crop Form */}
                {showCropForm && (
                  <div className="mt-4 rounded-xl border border-emerald-200 bg-emerald-50/50 p-4 space-y-3">
                    <p className="text-sm font-bold text-[#0D3B26]">Register Crop Cycle</p>
                    <div className="grid gap-3 sm:grid-cols-2">
                      <div>
                        <Label>Crop Name *</Label>
                        <Input list="farm-crop-catalogue" value={cropForm.crop_name} onChange={(e) => setCropForm({ ...cropForm, crop_name: e.target.value })} placeholder="e.g. Chilli" />
                        <datalist id="farm-crop-catalogue">
                          {catalogue.map((c) => <option key={c.id} value={c.crop_name} />)}
                        </datalist>
                      </div>
                      <div>
                        <Label>Variety</Label>
                        <Input value={cropForm.variety} onChange={(e) => setCropForm({ ...cropForm, variety: e.target.value })} placeholder="e.g. Teja / Guntur Sannam" />
                      </div>
                      <div>
                        <Label>Field / Plot (optional)</Label>
                        <Select value={cropForm.field_id} onChange={(e) => setCropForm({ ...cropForm, field_id: e.target.value })}>
                          <option value="">Whole farm / unassigned</option>
                          {fields.map((fl) => <option key={fl.id} value={fl.id}>{fl.name}</option>)}
                        </Select>
                      </div>
                      <div>
                        <Label>Area (acres)</Label>
                        <Input type="number" step="0.1" value={cropForm.cultivated_area_acres} onChange={(e) => setCropForm({ ...cropForm, cultivated_area_acres: e.target.value })} />
                      </div>
                      <div>
                        <Label>Sowing Date</Label>
                        <Input type="date" value={cropForm.sowing_date} onChange={(e) => setCropForm({ ...cropForm, sowing_date: e.target.value })} />
                      </div>
                      <div>
                        <Label>Expected Harvest Date</Label>
                        <Input type="date" value={cropForm.expected_harvest_date} onChange={(e) => setCropForm({ ...cropForm, expected_harvest_date: e.target.value })} />
                      </div>
                      <div>
                        <Label>Growth Stage</Label>
                        <Select value={cropForm.growth_stage} onChange={(e) => setCropForm({ ...cropForm, growth_stage: e.target.value })}>
                          {GROWTH_STAGES.map((g) => <option key={g} value={g}>{g}</option>)}
                        </Select>
                      </div>
                      <div>
                        <Label>Irrigation</Label>
                        <Select value={cropForm.irrigation_method} onChange={(e) => setCropForm({ ...cropForm, irrigation_method: e.target.value })}>
                          {IRRIGATION_TYPES.map((i) => <option key={i} value={i}>{i}</option>)}
                        </Select>
                      </div>
                      <div className="sm:col-span-2">
                        <Label>Notes</Label>
                        <Textarea rows={2} value={cropForm.notes} onChange={(e) => setCropForm({ ...cropForm, notes: e.target.value })} placeholder="Basal application, seed source, or observations..." />
                      </div>
                    </div>
                    <div className="flex justify-end gap-2">
                      <Button size="sm" variant="outline" onClick={() => setShowCropForm(false)}>Cancel</Button>
                      <Button size="sm" variant="emerald" loading={createCrop.isPending} onClick={() => createCrop.mutate()}>Save Crop</Button>
                    </div>
                  </div>
                )}

                {/* Fields List */}
                <div className="mt-5">
                  <h3 className="mb-2 text-xs font-bold uppercase tracking-wider text-[#4A5D52]">
                    Fields / Plots ({fields.length})
                  </h3>
                  {fields.length === 0 ? (
                    <p className="text-xs text-[#4A5D52]">No individual plots added yet.</p>
                  ) : (
                    <div className="grid gap-2.5 sm:grid-cols-2">
                      {fields.map((fl) => (
                        <div key={fl.id} className="rounded-xl border border-[#DCE6DE] bg-[#F6F9F6] p-3">
                          <p className="text-sm font-bold text-[#0D3B26]">{fl.name}</p>
                          <p className="text-[11px] text-[#4A5D52]">
                            {fl.area_acres ? `${fl.area_acres} acres · ` : ''}{fl.soil_type || '—'} · {fl.irrigation_type || '—'}
                          </p>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </Card>

              {/* Crops on this farm */}
              <div className="space-y-3">
                <h3 className="text-xs font-bold uppercase tracking-wider text-[#4A5D52]">
                  Crop Cycles on {activeFarm.name} ({farmCrops.length})
                </h3>
                {farmCrops.length === 0 ? (
                  <EmptyState
                    icon={<Wheat className="h-6 w-6" />}
                    title="No crops registered for this farm"
                    description="Register your current crop cycle so AI Saathi & Crop Scan remember variety, age, and stage."
                    action={<Button size="sm" variant="emerald" onClick={() => setShowCropForm(true)}>Add Crop Cycle</Button>}
                  />
                ) : (
                  farmCrops.map((crop) => {
                    const age = daysSince(crop.sowing_date);
                    const fl = fields.find((f) => f.id === crop.field_id);
                    return (
                      <Card key={crop.id} className="p-4">
                        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                          <div>
                            <div className="flex flex-wrap items-center gap-2">
                              <h4 className="text-base font-extrabold text-[#0D3B26]">{crop.crop_name}</h4>
                              {crop.variety && <Badge variant="slate">{crop.variety}</Badge>}
                              <Badge variant={crop.status === 'active' ? 'green' : 'slate'}>{crop.status}</Badge>
                              {age !== null && <Badge variant="blue">Day {age}</Badge>}
                            </div>
                            <p className="mt-1 text-xs text-[#4A5D52]">
                              {fl ? `Field: ${fl.name} · ` : ''}
                              Sown: {formatDate(crop.sowing_date)}
                              {crop.expected_harvest_date ? ` · Est. harvest: ${formatDate(crop.expected_harvest_date)}` : ''}
                            </p>
                          </div>
                          <div className="flex flex-wrap items-center gap-2">
                            <Select
                              className="w-44 py-1.5 text-xs"
                              value={crop.growth_stage}
                              onChange={(e) => updateCropStage.mutate({ id: crop.id, growth_stage: e.target.value })}
                            >
                              {GROWTH_STAGES.map((g) => <option key={g} value={g}>{g}</option>)}
                            </Select>
                            <Link to={`/journey?cropId=${crop.id}`}>
                              <Button size="sm" variant="outline">
                                <CalendarHeart className="h-3.5 w-3.5" /> Journey
                              </Button>
                            </Link>
                          </div>
                        </div>
                      </Card>
                    );
                  })
                )}
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
