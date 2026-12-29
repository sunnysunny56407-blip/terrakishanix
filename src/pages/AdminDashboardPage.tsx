import React, { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import {
  Activity, BookOpenCheck, CheckCircle2, FileText, Plus, ShieldCheck,
  Users, Wheat, XCircle,
} from 'lucide-react';
import { useAuth } from '@/context/AuthContext';
import { callEdgeFunction, supabase } from '@/lib/supabase';
import { Button } from '@/components/ui/button';
import { Badge, Card, Input, Label, Select, Textarea } from '@/components/ui/primitives';
import { PageHeader } from '@/components/ui/states';
import { formatDateTime } from '@/lib/utils';
import type { CropCatalogueItem, ExpertProfile, KnowledgeDocument, Profile } from '@/types/database';

type AdminTab = 'overview' | 'experts' | 'knowledge' | 'users' | 'catalogue' | 'audit';

export function AdminDashboardPage() {
  const { user } = useAuth();
  const qc = useQueryClient();
  const [tab, setTab] = useState<AdminTab>('overview');

  const [docForm, setDocForm] = useState({
    title: '',
    sourceName: '',
    sourceUrl: '',
    sourceType: 'icar',
    cropTags: '',
    language: 'en',
    rawContent: '',
  });

  const [catForm, setCatForm] = useState({
    crop_name: '',
    telugu_name: '',
    hindi_name: '',
    category: 'Cereal',
  });

  const { data: stats } = useQuery({
    queryKey: ['admin-stats'],
    queryFn: async () => {
      const [profiles, farms, crops, scans, chats, queries, docs, experts] = await Promise.all([
        supabase.from('profiles').select('id', { count: 'exact', head: true }),
        supabase.from('farms').select('id', { count: 'exact', head: true }),
        supabase.from('crops').select('id', { count: 'exact', head: true }),
        supabase.from('crop_scans').select('id', { count: 'exact', head: true }),
        supabase.from('ai_conversations').select('id', { count: 'exact', head: true }),
        supabase.from('expert_queries').select('id', { count: 'exact', head: true }),
        supabase.from('knowledge_documents').select('id', { count: 'exact', head: true }),
        supabase.from('expert_profiles').select('id', { count: 'exact', head: true }).eq('verification_status', 'pending'),
      ]);
      return {
        users: profiles.count ?? 0,
        farms: farms.count ?? 0,
        crops: crops.count ?? 0,
        scans: scans.count ?? 0,
        chats: chats.count ?? 0,
        queries: queries.count ?? 0,
        docs: docs.count ?? 0,
        pendingExperts: experts.count ?? 0,
      };
    },
  });

  const { data: experts = [] } = useQuery({
    queryKey: ['admin-experts'],
    enabled: tab === 'experts' || tab === 'overview',
    queryFn: async () => {
      const { data } = await supabase.from('expert_profiles').select('*').order('created_at', { ascending: false });
      return (data ?? []) as ExpertProfile[];
    },
  });

  const { data: docs = [] } = useQuery({
    queryKey: ['admin-docs'],
    enabled: tab === 'knowledge',
    queryFn: async () => {
      const { data } = await supabase.from('knowledge_documents').select('*').order('created_at', { ascending: false });
      return (data ?? []) as KnowledgeDocument[];
    },
  });

  const { data: users = [] } = useQuery({
    queryKey: ['admin-users'],
    enabled: tab === 'users',
    queryFn: async () => {
      const { data } = await supabase.from('profiles').select('*').order('created_at', { ascending: false }).limit(100);
      return (data ?? []) as Profile[];
    },
  });

  const { data: catalogue = [] } = useQuery({
    queryKey: ['crop-catalogue-admin'],
    enabled: tab === 'catalogue',
    queryFn: async () => {
      const { data } = await supabase.from('crop_catalogue').select('*').order('crop_name');
      return (data ?? []) as CropCatalogueItem[];
    },
  });

  const { data: audits = [] } = useQuery({
    queryKey: ['admin-audits'],
    enabled: tab === 'audit',
    queryFn: async () => {
      const { data } = await supabase.from('admin_audit_logs').select('*').order('created_at', { ascending: false }).limit(50);
      return (data ?? []) as Array<{ id: number; action: string; target_type: string; target_id: string; created_at: string }>;
    },
  });

  const { data: usageLogs = [] } = useQuery({
    queryKey: ['admin-api-usage'],
    enabled: tab === 'audit',
    queryFn: async () => {
      const { data } = await supabase.from('api_usage_logs').select('*').order('created_at', { ascending: false }).limit(50);
      return (data ?? []) as Array<{ id: number; service_name: string; endpoint: string; model_used: string | null; status_code: number | null; created_at: string }>;
    },
  });

  const verifyExpert = useMutation({
    mutationFn: async ({ id, status }: { id: number; status: 'verified' | 'rejected' | 'suspended' }) => {
      if (!user) throw new Error('Admin authentication is required to verify or reject experts.');
      const { error } = await supabase
        .from('expert_profiles')
        .update({
          verification_status: status,
          verified_by: user.id,
          verified_at: status === 'verified' ? new Date().toISOString() : null,
        })
        .eq('id', id);
      if (error) throw error;
      await supabase.from('admin_audit_logs').insert({
        admin_id: user.id,
        action: `expert_${status}`,
        target_type: 'expert_profile',
        target_id: String(id),
        details: { status },
      });
    },
    onSuccess: () => {
      toast.success('Expert verification status updated & logged.');
      qc.invalidateQueries({ queryKey: ['admin-experts'] });
      qc.invalidateQueries({ queryKey: ['admin-stats'] });
    },
    onError: (e: Error) => toast.error(e.message),
  });

  const ingestDocument = useMutation({
    mutationFn: async () => {
      const { data, error } = await callEdgeFunction<{ status?: string; chunksCreated?: number; embeddingsGenerated?: boolean }>(
        'knowledge-ingest',
        {
          title: docForm.title.trim(),
          sourceName: docForm.sourceName.trim(),
          sourceUrl: docForm.sourceUrl.trim() || null,
          sourceType: docForm.sourceType,
          cropTags: docForm.cropTags.split(',').map((s) => s.trim()).filter(Boolean),
          language: docForm.language,
          rawContent: docForm.rawContent.trim(),
          isApproved: true,
        }
      );
      if (error) throw new Error(error);
      return data;
    },
    onSuccess: (res) => {
      toast.success(
        `Document ingested (${res?.chunksCreated ?? 0} chunks). Embeddings: ${res?.embeddingsGenerated ? 'generated' : 'pending GEMINI_API_KEY'}.`
      );
      setDocForm({ title: '', sourceName: '', sourceUrl: '', sourceType: 'icar', cropTags: '', language: 'en', rawContent: '' });
      qc.invalidateQueries({ queryKey: ['admin-docs'] });
      qc.invalidateQueries({ queryKey: ['admin-stats'] });
    },
    onError: (e: Error) => toast.error(e.message),
  });

  const addCatalogueCrop = useMutation({
    mutationFn: async () => {
      if (!catForm.crop_name.trim()) throw new Error('Crop name is required');
      const { error } = await supabase.from('crop_catalogue').insert({
        crop_name: catForm.crop_name.trim(),
        telugu_name: catForm.telugu_name.trim() || null,
        hindi_name: catForm.hindi_name.trim() || null,
        category: catForm.category,
        is_active: true,
      });
      if (error) throw error;
    },
    onSuccess: () => {
      toast.success('Crop added to catalogue.');
      setCatForm({ crop_name: '', telugu_name: '', hindi_name: '', category: 'Cereal' });
      qc.invalidateQueries({ queryKey: ['crop-catalogue-admin'] });
    },
    onError: (e: Error) => toast.error(e.message),
  });

  const tabs: Array<{ key: AdminTab; label: string; icon: React.ComponentType<{ className?: string }> }> = [
    { key: 'overview', label: 'Overview', icon: ShieldCheck },
    { key: 'experts', label: 'Expert Verification', icon: CheckCircle2 },
    { key: 'knowledge', label: 'Knowledge Base (RAG)', icon: BookOpenCheck },
    { key: 'users', label: 'Users', icon: Users },
    { key: 'catalogue', label: 'Crop Catalogue', icon: Wheat },
    { key: 'audit', label: 'Audit & API Usage', icon: Activity },
  ];

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Protected Operations Console"
        title="TerraKisanix Admin Dashboard"
        subtitle="Real database-driven metrics, expert verification, verified RAG knowledge ingestion, crop catalogue management, and audit logs. Protected by PostgreSQL RLS."
      />

      <div className="flex flex-wrap gap-2">
        {tabs.map((t) => (
          <Button
            key={t.key}
            size="sm"
            variant={tab === t.key ? 'primary' : 'outline'}
            onClick={() => setTab(t.key)}
          >
            <t.icon className="h-3.5 w-3.5" /> {t.label}
          </Button>
        ))}
      </div>

      {tab === 'overview' && (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {[
            { label: 'Registered Users', val: stats?.users ?? 0 },
            { label: 'Farms Recorded', val: stats?.farms ?? 0 },
            { label: 'Crop Cycles', val: stats?.crops ?? 0 },
            { label: 'Crop Scans', val: stats?.scans ?? 0 },
            { label: 'AI Conversations', val: stats?.chats ?? 0 },
            { label: 'Expert Enquiries', val: stats?.queries ?? 0 },
            { label: 'Knowledge Docs', val: stats?.docs ?? 0 },
            { label: 'Pending Experts', val: stats?.pendingExperts ?? 0, warn: (stats?.pendingExperts ?? 0) > 0 },
          ].map((k) => (
            <Card key={k.label} className={k.warn ? 'border-amber-300 bg-amber-50/60' : ''}>
              <p className="text-xs font-semibold text-[#4A5D52]">{k.label}</p>
              <p className="mt-1 text-3xl font-extrabold text-[#0D3B26]">{k.val}</p>
            </Card>
          ))}
        </div>
      )}

      {tab === 'experts' && (
        <div className="space-y-3">
          {experts.length === 0 ? (
            <Card><p className="text-sm text-[#4A5D52]">No expert applications yet.</p></Card>
          ) : (
            experts.map((ex) => (
              <Card key={ex.id} className="flex flex-wrap items-center justify-between gap-4 p-4">
                <div>
                  <div className="flex items-center gap-2">
                    <h3 className="text-sm font-extrabold text-[#0D3B26]">{ex.qualification}</h3>
                    <Badge variant={ex.verification_status === 'verified' ? 'green' : ex.verification_status === 'rejected' ? 'red' : 'yellow'}>
                      {ex.verification_status}
                    </Badge>
                  </div>
                  <p className="text-xs text-[#4A5D52]">{ex.organization || 'Independent'} · {ex.district || '—'}, {ex.state || '—'}</p>
                </div>
                <div className="flex flex-wrap gap-2">
                  <Button size="sm" variant="emerald" onClick={() => verifyExpert.mutate({ id: ex.id, status: 'verified' })}>
                    <CheckCircle2 className="h-3.5 w-3.5" /> Approve
                  </Button>
                  <Button size="sm" variant="dangerOutline" onClick={() => verifyExpert.mutate({ id: ex.id, status: 'rejected' })}>
                    <XCircle className="h-3.5 w-3.5" /> Reject
                  </Button>
                </div>
              </Card>
            ))
          )}
        </div>
      )}

      {tab === 'knowledge' && (
        <div className="grid gap-6 lg:grid-cols-12">
          <Card className="space-y-3 lg:col-span-6">
            <h3 className="text-base font-extrabold text-[#0D3B26]">Ingest Verified Document</h3>
            <div className="grid gap-3 sm:grid-cols-2">
              <div><Label>Title *</Label><Input value={docForm.title} onChange={(e) => setDocForm({ ...docForm, title: e.target.value })} placeholder="e.g. Paddy Blast Advisory" /></div>
              <div><Label>Source Name *</Label><Input value={docForm.sourceName} onChange={(e) => setDocForm({ ...docForm, sourceName: e.target.value })} placeholder="e.g. ICAR-IIRR" /></div>
              <div><Label>Source URL</Label><Input value={docForm.sourceUrl} onChange={(e) => setDocForm({ ...docForm, sourceUrl: e.target.value })} placeholder="https://..." /></div>
              <div><Label>Source Type</Label><Select value={docForm.sourceType} onChange={(e) => setDocForm({ ...docForm, sourceType: e.target.value })}><option value="icar">ICAR</option><option value="university">Agricultural University</option><option value="kvk">KVK</option><option value="gov_advisory">State/Central Dept</option></Select></div>
              <div><Label>Crop Tags (comma-separated)</Label><Input value={docForm.cropTags} onChange={(e) => setDocForm({ ...docForm, cropTags: e.target.value })} placeholder="paddy, rice" /></div>
              <div><Label>Language</Label><Select value={docForm.language} onChange={(e) => setDocForm({ ...docForm, language: e.target.value })}><option value="en">English</option><option value="te">Telugu</option><option value="hi">Hindi</option></Select></div>
            </div>
            <div>
              <Label>Verified Content *</Label>
              <Textarea rows={5} value={docForm.rawContent} onChange={(e) => setDocForm({ ...docForm, rawContent: e.target.value })} placeholder="Paste verified agricultural advisory text to chunk & index for RAG..." />
            </div>
            <Button loading={ingestDocument.isPending} onClick={() => ingestDocument.mutate()}>
              <FileText className="h-4 w-4" /> Chunk &amp; Ingest Document
            </Button>
          </Card>
          <div className="space-y-3 lg:col-span-6">
            <h3 className="text-base font-extrabold text-[#0D3B26]">Approved Knowledge Sources ({docs.length})</h3>
            {docs.map((d) => (
              <Card key={d.id} className="p-4">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <p className="text-sm font-bold text-[#0D3B26]">{d.title}</p>
                    <p className="text-xs text-[#4A5D52]">{d.source_name} · {d.language.toUpperCase()}</p>
                  </div>
                  <Badge variant={d.is_approved ? 'green' : 'yellow'}>{d.source_type}</Badge>
                </div>
              </Card>
            ))}
          </div>
        </div>
      )}

      {tab === 'users' && (
        <div className="overflow-x-auto tk-card p-0">
          <table className="w-full min-w-[600px] text-left text-xs">
            <thead className="border-b border-[#DCE6DE] bg-[#F6F9F6] text-[11px] font-bold uppercase text-[#4A5D52]">
              <tr><th className="px-4 py-3">Name</th><th className="px-4 py-3">Email</th><th className="px-4 py-3">Role</th><th className="px-4 py-3">Location</th><th className="px-4 py-3">Joined</th></tr>
            </thead>
            <tbody className="divide-y divide-[#EEF4EF]">
              {users.map((u) => (
                <tr key={u.id}>
                  <td className="px-4 py-3 font-bold text-[#0D3B26]">{u.full_name || '—'}</td>
                  <td className="px-4 py-3">{u.email || '—'}</td>
                  <td className="px-4 py-3"><Badge variant={u.primary_role === 'admin' ? 'yellow' : 'green'}>{u.primary_role}</Badge></td>
                  <td className="px-4 py-3">{u.district || '—'}, {u.state || '—'}</td>
                  <td className="px-4 py-3 text-[#4A5D52]">{formatDateTime(u.created_at)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {tab === 'catalogue' && (
        <div className="space-y-4">
          <Card className="grid items-end gap-3 sm:grid-cols-5 p-4">
            <div><Label>Crop Name *</Label><Input value={catForm.crop_name} onChange={(e) => setCatForm({ ...catForm, crop_name: e.target.value })} placeholder="e.g. Soybean" /></div>
            <div><Label>Telugu Name</Label><Input value={catForm.telugu_name} onChange={(e) => setCatForm({ ...catForm, telugu_name: e.target.value })} placeholder="సోయాబీన్" /></div>
            <div><Label>Hindi Name</Label><Input value={catForm.hindi_name} onChange={(e) => setCatForm({ ...catForm, hindi_name: e.target.value })} placeholder="सोयाबीन" /></div>
            <div><Label>Category</Label><Input value={catForm.category} onChange={(e) => setCatForm({ ...catForm, category: e.target.value })} /></div>
            <Button loading={addCatalogueCrop.isPending} onClick={() => addCatalogueCrop.mutate()}><Plus className="h-4 w-4" /> Add</Button>
          </Card>
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {catalogue.map((c) => (
              <Card key={c.id} className="p-4">
                <p className="font-bold text-[#0D3B26]">{c.crop_name}</p>
                <p className="text-xs text-[#4A5D52]">{[c.telugu_name, c.hindi_name].filter(Boolean).join(' · ')}</p>
                <Badge variant="slate" className="mt-2">{c.category}</Badge>
              </Card>
            ))}
          </div>
        </div>
      )}

      {tab === 'audit' && (
        <div className="grid gap-5 lg:grid-cols-2">
          <Card className="space-y-2.5">
            <h3 className="text-sm font-extrabold text-[#0D3B26]">Admin Audit Logs ({audits.length})</h3>
            {audits.length === 0 ? <p className="text-xs text-[#4A5D52]">No audit events logged yet.</p> : audits.map((a) => (
              <div key={a.id} className="rounded-lg bg-[#F6F9F6] p-2.5 text-xs">
                <span className="font-bold text-[#0D3B26]">{a.action}</span> · {a.target_type} #{a.target_id}
                <p className="text-[10px] text-[#4A5D52]">{formatDateTime(a.created_at)}</p>
              </div>
            ))}
          </Card>
          <Card className="space-y-2.5">
            <h3 className="text-sm font-extrabold text-[#0D3B26]">API Usage Telemetry ({usageLogs.length})</h3>
            {usageLogs.length === 0 ? <p className="text-xs text-[#4A5D52]">No API usage telemetry recorded yet.</p> : usageLogs.map((u) => (
              <div key={u.id} className="rounded-lg bg-[#F6F9F6] p-2.5 text-xs">
                <span className="font-bold">{u.service_name}</span> · {u.endpoint} {u.model_used ? `(${u.model_used})` : ''}
                <p className="text-[10px] text-[#4A5D52]">{formatDateTime(u.created_at)}</p>
              </div>
            ))}
          </Card>
        </div>
      )}
    </div>
  );
}
