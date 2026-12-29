import React, { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Search, TrendingUp } from 'lucide-react';
import { supabase } from '@/lib/supabase';
import { Badge, Card, EmptyState, Input } from '@/components/ui/primitives';
import { ConfigNotice, PageHeader } from '@/components/ui/states';
import { formatDateTime, formatINR } from '@/lib/utils';
import type { MarketPrice } from '@/types/database';

export function MandiPricesPage() {
  const [search, setSearch] = useState('');

  const { data: prices = [], isLoading } = useQuery({
    queryKey: ['market-prices', search],
    queryFn: async () => {
      let q = supabase.from('market_prices').select('*').order('observed_at', { ascending: false }).limit(50);
      if (search.trim()) {
        q = q.ilike('crop_name', `%${search.trim()}%`);
      }
      const { data } = await q;
      return (data ?? []) as MarketPrice[];
    },
  });

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Future-Ready Module"
        title="Mandi Price Intelligence"
        subtitle="Displays only authorized, timestamped market records from official sources (e.g., AGMARKNET / eNAM when connected). Never invents live mandi prices."
      />

      <ConfigNotice
        title="Official Mandi Feed Integration Ready"
        message="Live automated ingestion from AGMARKNET / data.gov.in requires an authorized API key and scheduled backend sync. Any records shown below come strictly from timestamped rows in market_prices, distinguishing official market data from seller-listed prices."
      />

      <div className="relative max-w-md">
        <Search className="pointer-events-none absolute left-3.5 top-3 h-4 w-4 text-[#6C7F73]" />
        <Input className="pl-10" value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search commodity (e.g. Paddy, Chilli, Cotton)..." />
      </div>

      {!isLoading && prices.length === 0 ? (
        <EmptyState
          icon={<TrendingUp className="h-7 w-7" />}
          title="No verified mandi prices ingested yet"
          description="TerraKisanix does not display fabricated or stale commodity rates as current. Once an authorized mandi feed is connected by admins, live records will appear here with market name, min/max/modal price, and data date."
        />
      ) : (
        <div className="overflow-x-auto tk-card p-0">
          <table className="w-full min-w-[680px] text-left text-xs">
            <thead className="border-b border-[#DCE6DE] bg-[#F6F9F6] text-[11px] font-bold uppercase tracking-wider text-[#4A5D52]">
              <tr>
                <th className="px-4 py-3">Commodity</th>
                <th className="px-4 py-3">Market / Location</th>
                <th className="px-4 py-3">Min</th>
                <th className="px-4 py-3">Modal</th>
                <th className="px-4 py-3">Max</th>
                <th className="px-4 py-3">Source</th>
                <th className="px-4 py-3">Data Date</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#EEF4EF]">
              {prices.map((p) => (
                <tr key={p.id} className="hover:bg-[#FBFDFB]">
                  <td className="px-4 py-3 font-bold text-[#0D3B26]">
                    {p.crop_name} {p.variety ? <span className="font-normal text-[#4A5D52]">({p.variety})</span> : ''}
                  </td>
                  <td className="px-4 py-3">{p.market_name}, {p.district}, {p.state}</td>
                  <td className="px-4 py-3">{p.min_price_inr != null ? formatINR(p.min_price_inr) : '—'}</td>
                  <td className="px-4 py-3 font-extrabold text-[#15803D]">{formatINR(p.modal_price_inr)}/{p.unit}</td>
                  <td className="px-4 py-3">{p.max_price_inr != null ? formatINR(p.max_price_inr) : '—'}</td>
                  <td className="px-4 py-3"><Badge variant="green">{p.source_name}</Badge></td>
                  <td className="px-4 py-3 text-[#4A5D52]">{formatDateTime(p.observed_at)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
