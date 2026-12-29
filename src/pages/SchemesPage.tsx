import React from 'react';
import { useQuery } from '@tanstack/react-query';
import { ExternalLink, Landmark } from 'lucide-react';
import { supabase } from '@/lib/supabase';
import { Badge, Card, EmptyState } from '@/components/ui/primitives';
import { PageHeader } from '@/components/ui/states';
import { formatDate } from '@/lib/utils';
import type { GovernmentScheme } from '@/types/database';

export function SchemesPage() {
  const { data: schemes = [], isLoading } = useQuery({
    queryKey: ['gov-schemes'],
    queryFn: async () => {
      const { data } = await supabase
        .from('government_schemes')
        .select('*')
        .eq('is_published', true)
        .order('id');
      return (data ?? []) as GovernmentScheme[];
    },
  });

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Verified Official Portals"
        title="Government Agricultural Schemes"
        subtitle="Direct links to official central and state portals. TerraKisanix never fabricates eligibility, payouts, or approval guarantees."
      />

      {!isLoading && schemes.length === 0 ? (
        <EmptyState
          icon={<Landmark className="h-7 w-7" />}
          title="No published schemes available"
          description="Verified government scheme summaries will appear here once published by administrators."
        />
      ) : (
        <div className="grid gap-5 md:grid-cols-2 lg:grid-cols-3">
          {schemes.map((s) => (
            <Card key={s.id} className="flex flex-col justify-between space-y-4">
              <div className="space-y-2.5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <Badge variant="green">{s.state_scope}</Badge>
                  <span className="text-[10px] text-[#4A5D52]">Verified: {formatDate(s.verified_date)}</span>
                </div>
                <h3 className="text-base font-extrabold text-[#0D3B26]">{s.title}</h3>
                <p className="text-xs leading-relaxed text-[#2E4235]">{s.summary}</p>
                <ul className="list-disc pl-4 space-y-1 text-xs text-[#4A5D52]">
                  {s.key_points.map((pt, i) => <li key={i}>{pt}</li>)}
                </ul>
              </div>
              <div className="space-y-2 border-t border-[#EEF4EF] pt-3">
                <a
                  href={s.official_source_url}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1.5 text-xs font-bold text-[#15803D] hover:underline"
                >
                  {s.official_source_name} <ExternalLink className="h-3.5 w-3.5" />
                </a>
                <p className="text-[10px] text-[#6C7F73]">{s.disclaimer}</p>
              </div>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
