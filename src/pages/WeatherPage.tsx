import React, { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { CloudRain, CloudSun, Droplets, MapPin, RefreshCw, Thermometer, Wind } from 'lucide-react';
import { useAuth } from '@/context/AuthContext';
import { callEdgeFunction, supabase } from '@/lib/supabase';
import { Button } from '@/components/ui/button';
import { Badge, Card, EmptyState, Input, Label } from '@/components/ui/primitives';
import { PageHeader } from '@/components/ui/states';
import { formatDate, formatDateTime, weatherCodeLabel } from '@/lib/utils';
import type { WeatherPayload } from '@/types/database';

export function WeatherPage() {
  const { user, profile } = useAuth();
  const qc = useQueryClient();

  const [district, setDistrict] = useState(profile?.district || 'Warangal');
  const [state, setState] = useState(profile?.state || 'Telangana');
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const { data: records = [] } = useQuery({
    queryKey: ['weather-history', user?.id],
    enabled: Boolean(user?.id),
    queryFn: async () => {
      const { data } = await supabase
        .from('weather_records')
        .select('*')
        .eq('user_id', user!.id)
        .order('fetched_at', { ascending: false })
        .limit(5);
      return (data ?? []) as Array<{ id: number; payload: WeatherPayload; fetched_at: string; provider_name: string }>;
    },
  });

  const fetchWeather = useMutation({
    mutationFn: async () => {
      setErrorMsg(null);
      const { data, error } = await callEdgeFunction<{ status: string; weather?: WeatherPayload; message?: string }>(
        'weather-proxy',
        { district: district.trim(), state: state.trim() }
      );
      if (error) throw new Error(error);
      if (data?.status !== 'ok' || !data?.weather) {
        throw new Error(data?.message || 'Weather service unavailable');
      }
      return data.weather;
    },
    onSuccess: () => {
      toast.success('Live weather fetched from Open-Meteo.');
      qc.invalidateQueries({ queryKey: ['weather-history', user?.id] });
      qc.invalidateQueries({ queryKey: ['latest-weather', user?.id] });
    },
    onError: (e: Error) => {
      setErrorMsg(e.message);
      toast.error(e.message);
    },
  });

  const latest = records[0];
  const daily = latest?.payload?.daily;

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Real Meteorological Feed"
        title="Weather Intelligence"
        subtitle="Live weather observations and 5-day forecasts fetched via Open-Meteo through a secure backend proxy. Zero fabricated weather data."
      />

      <Card className="p-4">
        <form
          onSubmit={(e) => {
            e.preventDefault();
            fetchWeather.mutate();
          }}
          className="grid items-end gap-3 sm:grid-cols-3"
        >
          <div>
            <Label>District / City</Label>
            <Input value={district} onChange={(e) => setDistrict(e.target.value)} placeholder="e.g. Guntur / Warangal" />
          </div>
          <div>
            <Label>State</Label>
            <Input value={state} onChange={(e) => setState(e.target.value)} placeholder="e.g. Telangana" />
          </div>
          <Button type="submit" loading={fetchWeather.isPending}>
            <RefreshCw className="h-4 w-4" /> Fetch Live Weather
          </Button>
        </form>
        {errorMsg && (
          <p className="mt-3 rounded-xl bg-amber-50 border border-amber-200 px-3 py-2 text-xs text-amber-900">
            Service unavailable: {errorMsg}
          </p>
        )}
      </Card>

      {!latest ? (
        <EmptyState
          icon={<CloudSun className="h-7 w-7" />}
          title="No weather record fetched yet"
          description="Click Fetch Live Weather above to retrieve real current observations and a 5-day forecast for your district."
        />
      ) : (
        <>
          <Card className="tk-hero-gradient text-white p-6">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <p className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-[#EAB308]">
                  <MapPin className="h-3.5 w-3.5" /> {latest.payload.resolved_location}
                </p>
                <p className="mt-2 text-4xl font-extrabold">
                  {latest.payload.current?.temperature_2m ?? '—'}°C
                </p>
                <p className="text-sm text-emerald-100">
                  {weatherCodeLabel(latest.payload.current?.weather_code)} · Current Observation
                </p>
              </div>
              <Badge className="bg-white/15 border-white/25 text-white">
                {latest.provider_name}
              </Badge>
            </div>

            <div className="mt-6 grid grid-cols-3 gap-3">
              <div className="rounded-xl bg-white/10 p-3">
                <p className="flex items-center gap-1 text-[11px] text-emerald-100/80"><Droplets className="h-3.5 w-3.5" /> Humidity</p>
                <p className="mt-1 text-lg font-bold">{latest.payload.current?.relative_humidity_2m ?? '—'}%</p>
              </div>
              <div className="rounded-xl bg-white/10 p-3">
                <p className="flex items-center gap-1 text-[11px] text-emerald-100/80"><CloudRain className="h-3.5 w-3.5" /> Precipitation</p>
                <p className="mt-1 text-lg font-bold">{latest.payload.current?.precipitation ?? 0} mm</p>
              </div>
              <div className="rounded-xl bg-white/10 p-3">
                <p className="flex items-center gap-1 text-[11px] text-emerald-100/80"><Wind className="h-3.5 w-3.5" /> Wind</p>
                <p className="mt-1 text-lg font-bold">{latest.payload.current?.wind_speed_10m ?? '—'} km/h</p>
              </div>
            </div>

            <p className="mt-4 text-[11px] text-emerald-100/75">
              Source: {latest.payload.provider} · Last updated: {formatDateTime(latest.fetched_at)}
            </p>
          </Card>

          {daily?.time && daily.time.length > 0 && (
            <section>
              <div className="mb-3 flex items-center justify-between">
                <h2 className="text-lg font-extrabold text-[#0D3B26]">5-Day Forecast</h2>
                <Badge variant="blue">Forecast (not observed)</Badge>
              </div>
              <div className="grid gap-3 sm:grid-cols-5">
                {daily.time.map((day, idx) => (
                  <Card key={day} className="p-4 text-center space-y-1.5">
                    <p className="text-xs font-bold text-[#0D3B26]">{formatDate(day)}</p>
                    <p className="flex items-center justify-center gap-1 text-sm font-extrabold text-[#132018]">
                      <Thermometer className="h-3.5 w-3.5 text-amber-600" />
                      {daily.temperature_2m_max?.[idx] ?? '—'}° / {daily.temperature_2m_min?.[idx] ?? '—'}°
                    </p>
                    <p className="text-[11px] text-sky-700 font-semibold">
                      Rain prob: {daily.precipitation_probability_max?.[idx] ?? 0}%
                    </p>
                    <p className="text-[10px] text-[#4A5D52]">
                      Est. {daily.precipitation_sum?.[idx] ?? 0} mm
                    </p>
                  </Card>
                ))}
              </div>
            </section>
          )}
        </>
      )}
    </div>
  );
}
