import React, { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { Package, ShoppingBag, ShoppingCart } from 'lucide-react';
import { useAuth } from '@/context/AuthContext';
import { supabase } from '@/lib/supabase';
import { Button } from '@/components/ui/button';
import { Badge, Card, EmptyState } from '@/components/ui/primitives';
import { ConfigNotice, PageHeader } from '@/components/ui/states';
import { formatINR } from '@/lib/utils';
import type { Product, ProductCategory } from '@/types/database';

export function AgriStorePage() {
  const { user } = useAuth();
  const qc = useQueryClient();
  const [selectedCat, setSelectedCat] = useState<number | null>(null);

  const { data: categories = [] } = useQuery({
    queryKey: ['product-categories'],
    queryFn: async () => {
      const { data } = await supabase.from('product_categories').select('*').order('display_order');
      return (data ?? []) as ProductCategory[];
    },
  });

  const { data: products = [], isLoading } = useQuery({
    queryKey: ['store-products', selectedCat],
    queryFn: async () => {
      let q = supabase.from('products').select('*').eq('is_active', true).order('created_at', { ascending: false });
      if (selectedCat) q = q.eq('category_id', selectedCat);
      const { data } = await q;
      return (data ?? []) as Product[];
    },
  });

  const addToCart = useMutation({
    mutationFn: async (productId: number) => {
      if (!user) throw new Error('Login is temporarily disabled. Re-enable authentication later to save items to your cart.');
      const { error } = await supabase.from('cart_items').upsert(
        { user_id: user!.id, product_id: productId, quantity: 1 },
        { onConflict: 'user_id,product_id' }
      );
      if (error) throw error;
    },
    onSuccess: () => {
      toast.success('Added to enquiry cart.');
      qc.invalidateQueries({ queryKey: ['cart-items', user?.id] });
    },
    onError: (e: Error) => toast.error(e.message),
  });

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Future-Ready Input Catalogue"
        title="Agri Store"
        subtitle="Browse certified seeds, fertilizers, bio-inputs, irrigation supplies, and farming tools from verified sellers."
      />

      <ConfigNotice
        title="Live Payments Not Enabled Yet"
        message="Product enquiries and cart storage work against PostgreSQL, but live checkout payments remain disabled until verified merchant credentials (RAZORPAY_KEY_ID / RAZORPAY_KEY_SECRET) are configured in Supabase Edge Function secrets. No fake payment success states exist."
        secretName="RAZORPAY_KEY_ID"
      />

      <div className="flex flex-wrap gap-2">
        <Button size="sm" variant={selectedCat === null ? 'primary' : 'outline'} onClick={() => setSelectedCat(null)}>
          All Categories
        </Button>
        {categories.map((cat) => (
          <Button
            key={cat.id}
            size="sm"
            variant={selectedCat === cat.id ? 'primary' : 'outline'}
            onClick={() => setSelectedCat(cat.id)}
          >
            {cat.name}
          </Button>
        ))}
      </div>

      {!isLoading && products.length === 0 ? (
        <EmptyState
          icon={<ShoppingBag className="h-7 w-7" />}
          title="No verified seller products listed in this category yet"
          description="Service providers and approved agri-input dealers can add products via the backend catalogue."
        />
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {products.map((p) => (
            <Card key={p.id} className="flex flex-col justify-between space-y-3">
              <div>
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <h3 className="text-base font-extrabold text-[#0D3B26]">{p.name}</h3>
                    <p className="text-xs text-[#4A5D52]">{p.brand_or_manufacturer} · {p.pack_size}</p>
                  </div>
                  <Badge variant={p.stock_quantity > 0 ? 'green' : 'red'}>
                    {p.stock_quantity > 0 ? 'In Stock' : 'Out'}
                  </Badge>
                </div>
                <p className="mt-2 text-xs text-[#2E4235] line-clamp-3">{p.description}</p>
                <p className="mt-3 text-xl font-extrabold text-[#15803D]">{formatINR(p.price_inr)}</p>
              </div>
              <Button size="sm" className="w-full" disabled={p.stock_quantity <= 0} onClick={() => addToCart.mutate(p.id)}>
                <ShoppingCart className="h-4 w-4" /> Save to Enquiry Cart
              </Button>
            </Card>
          ))}
        </div>
      )}

      <Card className="bg-[#FBFDFB]">
        <h3 className="mb-2 flex items-center gap-2 text-sm font-bold text-[#0D3B26]">
          <Package className="h-4 w-4 text-[#15803D]" /> Supported Categories
        </h3>
        <div className="flex flex-wrap gap-2">
          {categories.map((c) => <Badge key={c.id} variant="slate">{c.name}</Badge>)}
        </div>
      </Card>
    </div>
  );
}
