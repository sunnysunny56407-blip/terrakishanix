import React, { useMemo, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { BookOpen, Plus, Trash2, Wallet } from 'lucide-react';
import { useAuth } from '@/context/AuthContext';
import { supabase } from '@/lib/supabase';
import { Button } from '@/components/ui/button';
import { Badge, Card, EmptyState, Input, Label, Select, Textarea } from '@/components/ui/primitives';
import { PageHeader } from '@/components/ui/states';
import { formatDate, formatINR } from '@/lib/utils';
import type { Crop, Farm, FarmActivity, FarmExpense } from '@/types/database';

const EXPENSE_CATEGORIES = [
  'Seeds', 'Fertilizers', 'Crop Protection', 'Labour', 'Irrigation', 'Equipment Rental', 'Transportation', 'Other',
];

export function FarmDiaryPage() {
  const { user } = useAuth();
  const qc = useQueryClient();
  const [tab, setTab] = useState<'expenses' | 'activities'>('expenses');
  const [showExpForm, setShowExpForm] = useState(false);
  const [showActForm, setShowActForm] = useState(false);

  const [expForm, setExpForm] = useState({
    entry_type: 'expense' as 'expense' | 'income',
    category: 'Seeds',
    amount_inr: '',
    entry_date: new Date().toISOString().slice(0, 10),
    farm_id: '',
    crop_id: '',
    description: '',
  });

  const [actForm, setActForm] = useState({
    activity_type: 'Irrigation',
    title: '',
    activity_date: new Date().toISOString().slice(0, 10),
    farm_id: '',
    crop_id: '',
    description: '',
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

  const { data: expenses = [] } = useQuery({
    queryKey: ['farm-expenses', user?.id],
    enabled: Boolean(user?.id),
    queryFn: async () => {
      const { data } = await supabase.from('farm_expenses').select('*').eq('farmer_id', user!.id).order('entry_date', { ascending: false });
      return (data ?? []) as FarmExpense[];
    },
  });

  const { data: activities = [] } = useQuery({
    queryKey: ['farm-activities', user?.id],
    enabled: Boolean(user?.id),
    queryFn: async () => {
      const { data } = await supabase.from('farm_activities').select('*').eq('farmer_id', user!.id).order('activity_date', { ascending: false });
      return (data ?? []) as FarmActivity[];
    },
  });

  const addExpense = useMutation({
    mutationFn: async () => {
      if (!user) throw new Error('Login is temporarily disabled. Re-enable authentication later to save diary entries.');
      const amt = Number(expForm.amount_inr);
      if (!Number.isFinite(amt) || amt <= 0) throw new Error('Enter a valid amount');
      const { error } = await supabase.from('farm_expenses').insert({
        farmer_id: user!.id,
        farm_id: expForm.farm_id ? Number(expForm.farm_id) : null,
        crop_id: expForm.crop_id ? Number(expForm.crop_id) : null,
        entry_type: expForm.entry_type,
        category: expForm.entry_type === 'income' ? 'Harvest Sale / Income' : expForm.category,
        amount_inr: amt,
        entry_date: expForm.entry_date,
        description: expForm.description.trim() || null,
      });
      if (error) throw error;
    },
    onSuccess: () => {
      toast.success('Entry recorded.');
      setShowExpForm(false);
      setExpForm({ ...expForm, amount_inr: '', description: '' });
      qc.invalidateQueries({ queryKey: ['farm-expenses', user?.id] });
    },
    onError: (e: Error) => toast.error(e.message),
  });

  const deleteExpense = useMutation({
    mutationFn: async (id: number) => {
      const { error } = await supabase.from('farm_expenses').delete().eq('id', id);
      if (error) throw error;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ['farm-expenses', user?.id] }),
  });

  const addActivity = useMutation({
    mutationFn: async () => {
      if (!user) throw new Error('Login is temporarily disabled. Re-enable authentication later to save field activities.');
      if (!actForm.title.trim()) throw new Error('Title is required');
      const { error } = await supabase.from('farm_activities').insert({
        farmer_id: user!.id,
        farm_id: actForm.farm_id ? Number(actForm.farm_id) : null,
        crop_id: actForm.crop_id ? Number(actForm.crop_id) : null,
        activity_type: actForm.activity_type,
        title: actForm.title.trim(),
        activity_date: actForm.activity_date,
        description: actForm.description.trim() || null,
      });
      if (error) throw error;
    },
    onSuccess: () => {
      toast.success('Activity logged to Farm Diary & Health Journey.');
      setShowActForm(false);
      setActForm({ ...actForm, title: '', description: '' });
      qc.invalidateQueries({ queryKey: ['farm-activities', user?.id] });
    },
    onError: (e: Error) => toast.error(e.message),
  });

  const totalExpense = expenses.filter((e) => e.entry_type === 'expense').reduce((s, e) => s + Number(e.amount_inr), 0);
  const totalIncome = expenses.filter((e) => e.entry_type === 'income').reduce((s, e) => s + Number(e.amount_inr), 0);

  const chartData = useMemo(() => {
    const byCat: Record<string, number> = {};
    expenses
      .filter((e) => e.entry_type === 'expense')
      .forEach((e) => {
        byCat[e.category] = (byCat[e.category] || 0) + Number(e.amount_inr);
      });
    return Object.entries(byCat).map(([category, amount]) => ({ category, amount }));
  }, [expenses]);

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Real Farm Ledger"
        title="Farm Diary & Expenses"
        subtitle="Track actual expenses, harvest income, and daily field activities. Every chart reflects only your real recorded entries."
        action={
          <div className="flex gap-2">
            <Button size="sm" variant="emerald" onClick={() => { setTab('expenses'); setShowExpForm((v) => !v); }}>
              <Plus className="h-4 w-4" /> Expense / Income
            </Button>
            <Button size="sm" variant="outline" onClick={() => { setTab('activities'); setShowActForm((v) => !v); }}>
              <Plus className="h-4 w-4" /> Activity
            </Button>
          </div>
        }
      />

      {/* Real Summary Strip */}
      <div className="grid gap-4 sm:grid-cols-3">
        <Card>
          <p className="text-xs font-semibold text-[#4A5D52]">Total Expenses</p>
          <p className="mt-1 text-2xl font-extrabold text-[#0D3B26]">{formatINR(totalExpense)}</p>
        </Card>
        <Card>
          <p className="text-xs font-semibold text-[#4A5D52]">Total Recorded Income</p>
          <p className="mt-1 text-2xl font-extrabold text-[#15803D]">{formatINR(totalIncome)}</p>
        </Card>
        <Card>
          <p className="text-xs font-semibold text-[#4A5D52]">Net Balance</p>
          <p className={`mt-1 text-2xl font-extrabold ${totalIncome - totalExpense >= 0 ? 'text-[#15803D]' : 'text-red-700'}`}>
            {formatINR(totalIncome - totalExpense)}
          </p>
        </Card>
      </div>

      <div className="flex gap-2">
        <Button size="sm" variant={tab === 'expenses' ? 'primary' : 'outline'} onClick={() => setTab('expenses')}>
          Expenses &amp; Income ({expenses.length})
        </Button>
        <Button size="sm" variant={tab === 'activities' ? 'primary' : 'outline'} onClick={() => setTab('activities')}>
          Field Activities ({activities.length})
        </Button>
      </div>

      {showExpForm && (
        <Card className="border-emerald-200 bg-emerald-50/40 space-y-3">
          <h3 className="text-base font-bold text-[#0D3B26]">Record Expense or Income</h3>
          <div className="grid gap-3 sm:grid-cols-3">
            <div>
              <Label>Type</Label>
              <Select value={expForm.entry_type} onChange={(e) => setExpForm({ ...expForm, entry_type: e.target.value as 'expense' | 'income' })}>
                <option value="expense">Expense</option>
                <option value="income">Income / Harvest Sale</option>
              </Select>
            </div>
            {expForm.entry_type === 'expense' && (
              <div>
                <Label>Category</Label>
                <Select value={expForm.category} onChange={(e) => setExpForm({ ...expForm, category: e.target.value })}>
                  {EXPENSE_CATEGORIES.map((c) => <option key={c} value={c}>{c}</option>)}
                </Select>
              </div>
            )}
            <div>
              <Label>Amount (₹) *</Label>
              <Input type="number" value={expForm.amount_inr} onChange={(e) => setExpForm({ ...expForm, amount_inr: e.target.value })} placeholder="e.g. 2500" />
            </div>
            <div>
              <Label>Date</Label>
              <Input type="date" value={expForm.entry_date} onChange={(e) => setExpForm({ ...expForm, entry_date: e.target.value })} />
            </div>
            <div>
              <Label>Farm</Label>
              <Select value={expForm.farm_id} onChange={(e) => setExpForm({ ...expForm, farm_id: e.target.value })}>
                <option value="">General</option>
                {farms.map((f) => <option key={f.id} value={f.id}>{f.name}</option>)}
              </Select>
            </div>
            <div>
              <Label>Crop</Label>
              <Select value={expForm.crop_id} onChange={(e) => setExpForm({ ...expForm, crop_id: e.target.value })}>
                <option value="">General</option>
                {crops.map((c) => <option key={c.id} value={c.id}>{c.crop_name}</option>)}
              </Select>
            </div>
          </div>
          <Input value={expForm.description} onChange={(e) => setExpForm({ ...expForm, description: e.target.value })} placeholder="Optional description (vendor, quantity, unit)" />
          <div className="flex justify-end gap-2">
            <Button size="sm" variant="outline" onClick={() => setShowExpForm(false)}>Cancel</Button>
            <Button size="sm" loading={addExpense.isPending} onClick={() => addExpense.mutate()}>Save Entry</Button>
          </div>
        </Card>
      )}

      {showActForm && (
        <Card className="border-sky-200 bg-sky-50/40 space-y-3">
          <h3 className="text-base font-bold text-[#0D3B26]">Log Farm Activity</h3>
          <div className="grid gap-3 sm:grid-cols-3">
            <div>
              <Label>Activity Type</Label>
              <Select value={actForm.activity_type} onChange={(e) => setActForm({ ...actForm, activity_type: e.target.value })}>
                <option>Irrigation</option>
                <option>Fertilizer Application</option>
                <option>Weeding</option>
                <option>Sowing / Transplanting</option>
                <option>Scouting / Observation</option>
                <option>Harvesting</option>
                <option>Other</option>
              </Select>
            </div>
            <div>
              <Label>Title *</Label>
              <Input value={actForm.title} onChange={(e) => setActForm({ ...actForm, title: e.target.value })} placeholder="e.g. Drip irrigation 2 hrs" />
            </div>
            <div>
              <Label>Date</Label>
              <Input type="date" value={actForm.activity_date} onChange={(e) => setActForm({ ...actForm, activity_date: e.target.value })} />
            </div>
            <div>
              <Label>Farm</Label>
              <Select value={actForm.farm_id} onChange={(e) => setActForm({ ...actForm, farm_id: e.target.value })}>
                <option value="">General</option>
                {farms.map((f) => <option key={f.id} value={f.id}>{f.name}</option>)}
              </Select>
            </div>
            <div>
              <Label>Crop</Label>
              <Select value={actForm.crop_id} onChange={(e) => setActForm({ ...actForm, crop_id: e.target.value })}>
                <option value="">General</option>
                {crops.map((c) => <option key={c.id} value={c.id}>{c.crop_name}</option>)}
              </Select>
            </div>
          </div>
          <Textarea rows={2} value={actForm.description} onChange={(e) => setActForm({ ...actForm, description: e.target.value })} placeholder="Optional notes..." />
          <div className="flex justify-end gap-2">
            <Button size="sm" variant="outline" onClick={() => setShowActForm(false)}>Cancel</Button>
            <Button size="sm" loading={addActivity.isPending} onClick={() => addActivity.mutate()}>Save Activity</Button>
          </div>
        </Card>
      )}

      {tab === 'expenses' && (
        <div className="space-y-5">
          {chartData.length > 0 && (
            <Card>
              <h3 className="mb-3 text-sm font-bold text-[#0D3B26]">Recorded Expense Breakdown by Category</h3>
              <div className="h-64 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={chartData}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#E2EBE4" />
                    <XAxis dataKey="category" tick={{ fontSize: 11 }} />
                    <YAxis tick={{ fontSize: 11 }} />
                    <Tooltip formatter={(val: number) => formatINR(val)} />
                    <Bar dataKey="amount" fill="#15803D" radius={[6, 6, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </Card>
          )}

          {expenses.length === 0 ? (
            <EmptyState
              icon={<Wallet className="h-7 w-7" />}
              title="No expenses or income logged yet"
              description="Record your first seed, fertilizer, labour, or harvest income entry to unlock real crop-wise financial tracking."
              action={<Button onClick={() => setShowExpForm(true)}>Add First Entry</Button>}
            />
          ) : (
            <div className="space-y-2.5">
              {expenses.map((e) => (
                <Card key={e.id} className="flex flex-wrap items-center justify-between gap-3 p-4">
                  <div>
                    <div className="flex items-center gap-2">
                      <p className="text-sm font-bold text-[#0D3B26]">{e.category}</p>
                      <Badge variant={e.entry_type === 'income' ? 'green' : 'yellow'}>{e.entry_type}</Badge>
                    </div>
                    <p className="text-xs text-[#4A5D52]">
                      {formatDate(e.entry_date)}{e.description ? ` · ${e.description}` : ''}
                    </p>
                  </div>
                  <div className="flex items-center gap-3">
                    <span className={`text-base font-extrabold ${e.entry_type === 'income' ? 'text-[#15803D]' : 'text-[#132018]'}`}>
                      {e.entry_type === 'income' ? '+' : '-'}{formatINR(e.amount_inr)}
                    </span>
                    <button onClick={() => deleteExpense.mutate(e.id)} className="text-slate-400 hover:text-red-600 cursor-pointer" aria-label="Delete entry">
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </Card>
              ))}
            </div>
          )}
        </div>
      )}

      {tab === 'activities' && (
        activities.length === 0 ? (
          <EmptyState
            icon={<BookOpen className="h-7 w-7" />}
            title="No field activities recorded yet"
            description="Activities logged here also appear inside your Crop Health Journey and inform AI Saathi Farm Memory."
            action={<Button onClick={() => setShowActForm(true)}>Log First Activity</Button>}
          />
        ) : (
          <div className="space-y-2.5">
            {activities.map((a) => (
              <Card key={a.id} className="p-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h4 className="text-sm font-bold text-[#0D3B26]">{a.title}</h4>
                  <Badge variant="green">{a.activity_type}</Badge>
                </div>
                <p className="mt-1 text-xs text-[#4A5D52]">{formatDate(a.activity_date)}</p>
                {a.description && <p className="mt-1 text-xs text-[#2E4235]">{a.description}</p>}
              </Card>
            ))}
          </div>
        )
      )}
    </div>
  );
}
