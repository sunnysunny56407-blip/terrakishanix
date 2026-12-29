import React, { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { MapPin, Plus, Store, Trash2 } from 'lucide-react';
import { useAuth } from '@/context/AuthContext';
import { supabase } from '@/lib/supabase';
import { Button } from '@/components/ui/button';
import { Badge, Card, EmptyState, Input, Label, Select, Textarea } from '@/components/ui/primitives';
import { PageHeader } from '@/components/ui/states';
import { formatDate, formatINR } from '@/lib/utils';
import type { CropListing } from '@/types/database';

export function MarketplacePage() {
  const { user, profile } = useAuth();
  const qc = useQueryClient();
  const [showCreate, setShowCreate] = useState(false);

  const [form, setForm] = useState({
    crop_name: '',
    variety: '',
    category: 'Grains',
    quantity: '',
    unit: 'quintal',
    price_per_unit_inr: '',
    quality_grade: 'Grade A',
    quality_notes: '',
    village: profile?.village || '',
    district: profile?.district || 'Warangal',
    state: profile?.state || 'Telangana',
    available_from: new Date().toISOString().slice(0, 10),
  });

  const { data: listings = [], isLoading } = useQuery({
    queryKey: ['crop-listings'],
    queryFn: async () => {
      const { data } = await supabase
        .from('crop_listings')
        .select('*')
        .order('created_at', { ascending: false });
      return (data ?? []) as CropListing[];
    },
  });

  const createListing = useMutation({
    mutationFn: async () => {
      if (!user) throw new Error('Login is temporarily disabled. Re-enable authentication later to publish listings.');
      if (!form.crop_name.trim() || !form.quantity || !form.price_per_unit_inr) {
        throw new Error('Crop name, quantity, and expected price are required');
      }
      const { error } = await supabase.from('crop_listings').insert({
        farmer_id: user!.id,
        crop_name: form.crop_name.trim(),
        variety: form.variety.trim() || null,
        category: form.category,
        quantity: Number(form.quantity),
        unit: form.unit,
        price_per_unit_inr: Number(form.price_per_unit_inr),
        quality_grade: form.quality_grade,
        quality_notes: form.quality_notes.trim() || null,
        village: form.village.trim() || form.district,
        district: form.district.trim(),
        state: form.state.trim(),
        available_from: form.available_from,
        status: 'active',
      });
      if (error) throw error;
    },
    onSuccess: () => {
      toast.success('Crop listing published.');
      setShowCreate(false);
      qc.invalidateQueries({ queryKey: ['crop-listings'] });
    },
    onError: (e: Error) => toast.error(e.message),
  });

  const sendEnquiry = useMutation({
    mutationFn: async (listing: CropListing) => {
      if (!user) throw new Error('Login is temporarily disabled. Re-enable authentication later to send buyer enquiries.');
      const { error } = await supabase.from('crop_orders').insert({
        listing_id: listing.id,
        farmer_id: listing.farmer_id,
        buyer_id: user!.id,
        requested_quantity: listing.quantity,
        unit: listing.unit,
        offered_price_per_unit_inr: listing.price_per_unit_inr,
        total_amount_inr: Number(listing.quantity) * Number(listing.price_per_unit_inr),
        buyer_notes: 'Buyer enquiry submitted via TerraKisanix Marketplace.',
        status: 'pending',
      });
      if (error) throw error;
    },
    onSuccess: () => toast.success('Enquiry sent to farmer! Order is pending farmer acceptance (no payment collected).'),
    onError: (e: Error) => toast.error(e.message),
  });

  const deleteListing = useMutation({
    mutationFn: async (id: number) => {
      const { error } = await supabase.from('crop_listings').delete().eq('id', id);
      if (error) throw error;
    },
    onSuccess: () => {
      toast.success('Listing removed.');
      qc.invalidateQueries({ queryKey: ['crop-listings'] });
    },
  });

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Direct Farmer-to-Buyer · Early Preview"
        title="Crop Marketplace"
        subtitle="Seller-listed produce directly from TerraKisanix farmers. Clearly separated from official mandi data; enquiries do not imply payment completion."
        action={
          <Button onClick={() => setShowCreate((v) => !v)}>
            <Plus className="h-4 w-4" /> Create Crop Listing
          </Button>
        }
      />

      {showCreate && (
        <Card className="border-emerald-200 bg-emerald-50/40 space-y-3">
          <h3 className="text-base font-bold text-[#0D3B26]">List Your Harvest for Buyers</h3>
          <div className="grid gap-3 sm:grid-cols-3">
            <div><Label>Crop Name *</Label><Input value={form.crop_name} onChange={(e) => setForm({ ...form, crop_name: e.target.value })} placeholder="e.g. Paddy" /></div>
            <div><Label>Variety</Label><Input value={form.variety} onChange={(e) => setForm({ ...form, variety: e.target.value })} placeholder="e.g. BPT 5204" /></div>
            <div><Label>Category</Label><Select value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })}><option>Grains</option><option>Spices</option><option>Vegetables</option><option>Fruits</option><option>Pulses</option><option>Oilseeds</option><option>Cotton</option></Select></div>
            <div><Label>Quantity *</Label><Input type="number" value={form.quantity} onChange={(e) => setForm({ ...form, quantity: e.target.value })} placeholder="e.g. 25" /></div>
            <div><Label>Unit</Label><Select value={form.unit} onChange={(e) => setForm({ ...form, unit: e.target.value })}><option value="quintal">Quintal</option><option value="kg">Kilogram (kg)</option><option value="ton">Ton</option><option value="bag">Bag</option></Select></div>
            <div><Label>Expected Price (₹ / unit) *</Label><Input type="number" value={form.price_per_unit_inr} onChange={(e) => setForm({ ...form, price_per_unit_inr: e.target.value })} placeholder="e.g. 2350" /></div>
            <div><Label>Available From</Label><Input type="date" value={form.available_from} onChange={(e) => setForm({ ...form, available_from: e.target.value })} /></div>
            <div><Label>District</Label><Input value={form.district} onChange={(e) => setForm({ ...form, district: e.target.value })} /></div>
            <div><Label>State</Label><Input value={form.state} onChange={(e) => setForm({ ...form, state: e.target.value })} /></div>
          </div>
          <Textarea rows={2} value={form.quality_notes} onChange={(e) => setForm({ ...form, quality_notes: e.target.value })} placeholder="Quality notes, moisture %, pickup terms..." />
          <div className="flex justify-end gap-2">
            <Button size="sm" variant="outline" onClick={() => setShowCreate(false)}>Cancel</Button>
            <Button size="sm" loading={createListing.isPending} onClick={() => createListing.mutate()}>Publish Listing</Button>
          </div>
        </Card>
      )}

      {!isLoading && listings.length === 0 ? (
        <EmptyState
          icon={<Store className="h-7 w-7" />}
          title="No crop listings published yet"
          description="Farmers can list harvested crops directly to receive buyer enquiries without middlemen."
          action={<Button onClick={() => setShowCreate(true)}>Create First Listing</Button>}
        />
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {listings.map((item) => {
            const isMine = item.farmer_id === user?.id;
            return (
              <Card key={item.id} className="flex flex-col justify-between space-y-3">
                <div>
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <h3 className="text-base font-extrabold text-[#0D3B26]">{item.crop_name}</h3>
                      <p className="text-xs text-[#4A5D52]">{item.variety || item.category}</p>
                    </div>
                    <Badge variant="yellow">Seller-Listed</Badge>
                  </div>
                  <p className="mt-3 text-xl font-extrabold text-[#15803D]">
                    {formatINR(item.price_per_unit_inr)} <span className="text-xs font-medium text-[#4A5D52]">/ {item.unit}</span>
                  </p>
                  <p className="mt-1 text-xs text-[#2E4235]">
                    Quantity: <strong>{item.quantity} {item.unit}</strong> · Available: {formatDate(item.available_from)}
                  </p>
                  <p className="mt-1 flex items-center gap-1 text-xs text-[#4A5D52]">
                    <MapPin className="h-3.5 w-3.5" /> {item.village}, {item.district}, {item.state}
                  </p>
                </div>
                <div className="flex items-center justify-between border-t border-[#EEF4EF] pt-3">
                  {isMine ? (
                    <Button size="sm" variant="dangerOutline" onClick={() => deleteListing.mutate(item.id)}>
                      <Trash2 className="h-3.5 w-3.5" /> Remove Listing
                    </Button>
                  ) : (
                    <Button size="sm" variant="primary" loading={sendEnquiry.isPending} onClick={() => sendEnquiry.mutate(item)}>
                      Send Buyer Enquiry
                    </Button>
                  )}
                </div>
              </Card>
            );
          })}
        </div>
      )}
    </div>
  );
}
