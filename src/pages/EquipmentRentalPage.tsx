import React, { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { MapPin, Plus, Tractor } from 'lucide-react';
import { useAuth } from '@/context/AuthContext';
import { supabase } from '@/lib/supabase';
import { Button } from '@/components/ui/button';
import { Badge, Card, EmptyState, Input, Label, Select } from '@/components/ui/primitives';
import { PageHeader } from '@/components/ui/states';
import { formatINR } from '@/lib/utils';
import type { EquipmentBooking, EquipmentListing } from '@/types/database';

export function EquipmentRentalPage() {
  const { user, profile } = useAuth();
  const qc = useQueryClient();
  const [showCreate, setShowCreate] = useState(false);

  const [form, setForm] = useState({
    equipment_name: '',
    category: 'Tractor',
    rental_rate_inr: '',
    pricing_unit: 'hour',
    operator_included: false,
    village: profile?.village || '',
    district: profile?.district || 'Warangal',
    state: profile?.state || 'Telangana',
    description: '',
  });

  const { data: listings = [], isLoading } = useQuery({
    queryKey: ['equipment-listings'],
    queryFn: async () => {
      const { data } = await supabase.from('equipment_listings').select('*').order('created_at', { ascending: false });
      return (data ?? []) as EquipmentListing[];
    },
  });

  const { data: myBookings = [] } = useQuery({
    queryKey: ['equipment-bookings', user?.id],
    enabled: Boolean(user?.id),
    queryFn: async () => {
      const { data } = await supabase
        .from('equipment_bookings')
        .select('*')
        .or(`renter_id.eq.${user!.id},owner_id.eq.${user!.id}`)
        .order('created_at', { ascending: false });
      return (data ?? []) as EquipmentBooking[];
    },
  });

  const createListing = useMutation({
    mutationFn: async () => {
      if (!user) throw new Error('Login is temporarily disabled. Re-enable authentication later to list equipment.');
      if (!form.equipment_name.trim() || !form.rental_rate_inr) {
        throw new Error('Equipment name and rental rate are required');
      }
      const { error } = await supabase.from('equipment_listings').insert({
        owner_id: user!.id,
        equipment_name: form.equipment_name.trim(),
        category: form.category,
        description: form.description.trim() || null,
        village: form.village.trim() || form.district,
        district: form.district,
        state: form.state,
        rental_rate_inr: Number(form.rental_rate_inr),
        pricing_unit: form.pricing_unit,
        operator_included: form.operator_included,
        is_available: true,
      });
      if (error) throw error;
    },
    onSuccess: () => {
      toast.success('Equipment listing published.');
      setShowCreate(false);
      qc.invalidateQueries({ queryKey: ['equipment-listings'] });
    },
    onError: (e: Error) => toast.error(e.message),
  });

  const requestBooking = useMutation({
    mutationFn: async (eq: EquipmentListing) => {
      if (!user) throw new Error('Login is temporarily disabled. Re-enable authentication later to request bookings.');
      const today = new Date().toISOString().slice(0, 10);
      const { error } = await supabase.from('equipment_bookings').insert({
        equipment_id: eq.id,
        owner_id: eq.owner_id,
        renter_id: user!.id,
        start_date: today,
        end_date: today,
        duration_units: 1,
        pricing_unit: eq.pricing_unit,
        agreed_rate_inr: eq.rental_rate_inr,
        total_estimated_inr: eq.rental_rate_inr,
        status: 'pending',
        notes: 'Booking request submitted. Pending owner approval.',
      });
      if (error) throw error;
    },
    onSuccess: () => {
      toast.success('Booking request sent! The owner must approve before it is confirmed.');
      qc.invalidateQueries({ queryKey: ['equipment-bookings', user?.id] });
    },
    onError: (e: Error) => toast.error(e.message),
  });

  const updateBookingStatus = useMutation({
    mutationFn: async ({ id, status }: { id: number; status: string }) => {
      const { error } = await supabase.from('equipment_bookings').update({ status }).eq('id', id);
      if (error) throw error;
    },
    onSuccess: () => {
      toast.success('Booking status updated.');
      qc.invalidateQueries({ queryKey: ['equipment-bookings', user?.id] });
    },
    onError: (e: Error) => toast.error(e.message),
  });

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Machinery Sharing · Early Preview"
        title="Equipment Rental"
        subtitle="Discover tractors, rotavators, harvesters, and sprayers. Bookings require explicit owner approval before confirmation."
        action={
          <Button onClick={() => setShowCreate((v) => !v)}>
            <Plus className="h-4 w-4" /> List Equipment
          </Button>
        }
      />

      {showCreate && (
        <Card className="border-emerald-200 bg-emerald-50/40 space-y-3">
          <h3 className="text-base font-bold text-[#0D3B26]">List Your Agricultural Machinery</h3>
          <div className="grid gap-3 sm:grid-cols-3">
            <div><Label>Equipment Name *</Label><Input value={form.equipment_name} onChange={(e) => setForm({ ...form, equipment_name: e.target.value })} placeholder="e.g. John Deere 5050D Tractor" /></div>
            <div><Label>Category</Label><Select value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })}><option>Tractor</option><option>Rotavator</option><option>Harvester</option><option>Sprayer</option><option>Seed Drill</option><option>Other</option></Select></div>
            <div><Label>Rental Rate (₹) *</Label><Input type="number" value={form.rental_rate_inr} onChange={(e) => setForm({ ...form, rental_rate_inr: e.target.value })} placeholder="e.g. 900" /></div>
            <div><Label>Unit</Label><Select value={form.pricing_unit} onChange={(e) => setForm({ ...form, pricing_unit: e.target.value })}><option value="hour">Per Hour</option><option value="day">Per Day</option><option value="acre">Per Acre</option></Select></div>
            <div><Label>District</Label><Input value={form.district} onChange={(e) => setForm({ ...form, district: e.target.value })} /></div>
            <div><Label>State</Label><Input value={form.state} onChange={(e) => setForm({ ...form, state: e.target.value })} /></div>
          </div>
          <label className="flex items-center gap-2 text-xs text-[#2E4235] cursor-pointer">
            <input type="checkbox" checked={form.operator_included} onChange={(e) => setForm({ ...form, operator_included: e.target.checked })} className="accent-[#15803D]" />
            Operator / Driver included
          </label>
          <div className="flex justify-end gap-2">
            <Button size="sm" variant="outline" onClick={() => setShowCreate(false)}>Cancel</Button>
            <Button size="sm" loading={createListing.isPending} onClick={() => createListing.mutate()}>Publish Equipment</Button>
          </div>
        </Card>
      )}

      {!isLoading && listings.length === 0 ? (
        <EmptyState
          icon={<Tractor className="h-7 w-7" />}
          title="No machinery listed yet"
          description="Equipment owners can list tractors, rotavators, harvesters, and sprayers for local booking requests."
          action={<Button onClick={() => setShowCreate(true)}>List First Machine</Button>}
        />
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {listings.map((eq) => (
            <Card key={eq.id} className="space-y-3">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <h3 className="text-base font-extrabold text-[#0D3B26]">{eq.equipment_name}</h3>
                  <p className="text-xs text-[#4A5D52]">{eq.category}</p>
                </div>
                <Badge variant={eq.is_available ? 'green' : 'slate'}>{eq.is_available ? 'Listed' : 'Paused'}</Badge>
              </div>
              <p className="text-xl font-extrabold text-[#15803D]">
                {formatINR(eq.rental_rate_inr)} <span className="text-xs font-medium text-[#4A5D52]">/ {eq.pricing_unit}</span>
              </p>
              <p className="flex items-center gap-1 text-xs text-[#4A5D52]">
                <MapPin className="h-3.5 w-3.5" /> {eq.village}, {eq.district}, {eq.state}
              </p>
              {eq.owner_id !== user?.id && (
                <Button size="sm" className="w-full" onClick={() => requestBooking.mutate(eq)}>
                  Request Booking
                </Button>
              )}
            </Card>
          ))}
        </div>
      )}

      {myBookings.length > 0 && (
        <section className="space-y-3">
          <h2 className="text-lg font-extrabold text-[#0D3B26]">My Booking Requests ({myBookings.length})</h2>
          {myBookings.map((b) => (
            <Card key={b.id} className="flex flex-wrap items-center justify-between gap-3 p-4">
              <div>
                <p className="text-sm font-bold text-[#0D3B26]">Booking #{b.id} · {formatINR(b.total_estimated_inr)}</p>
                <p className="text-xs text-[#4A5D52]">{b.start_date} to {b.end_date} · Status: {b.status}</p>
              </div>
              <div className="flex items-center gap-2">
                <Badge variant={b.status === 'confirmed' ? 'green' : b.status === 'rejected' ? 'red' : 'yellow'}>{b.status}</Badge>
                {b.owner_id === user?.id && b.status === 'pending' && (
                  <>
                    <Button size="sm" variant="emerald" onClick={() => updateBookingStatus.mutate({ id: b.id, status: 'confirmed' })}>Approve</Button>
                    <Button size="sm" variant="dangerOutline" onClick={() => updateBookingStatus.mutate({ id: b.id, status: 'rejected' })}>Reject</Button>
                  </>
                )}
              </div>
            </Card>
          ))}
        </section>
      )}
    </div>
  );
}
