import React from 'react';
import { Link } from 'react-router-dom';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import {
  ArrowRight, Bell, Bot, CalendarHeart, CloudSun, Droplets, MapPin,
  Plus, RefreshCw, ScanLine, Sprout, Thermometer, Users, Wind,
} from 'lucide-react';
import { toast } from 'sonner';
import { useAuth } from '@/context/AuthContext';
import { useI18n } from '@/lib/i18n';
import { callEdgeFunction, supabase } from '@/lib/supabase';
import { Button } from '@/components/ui/button';
import { Badge, Card, CardHeader, CardTitle, EmptyState } from '@/components/ui/primitives';
import { daysSince, formatDate, formatDateTime, weatherCodeLabel } from '@/lib/utils';
import type {
  AiConversation, Crop, CropScan, ExpertQuery, Farm, NotificationItem, WeatherPayload,
} from '@/types/database';

export function DashboardPage() {
  const { user, profile } = useAuth();
  const { t } = useI18n();
  const qc = useQueryClient();

  const { data: farms = [], isLoading: farmsLoading } = useQuery({
    queryKey: ['farms', user?.id],
    enabled: Boolean(user?.id),
    queryFn: async () => {
      const { data } = await supabase
        .from('farms')
        .select('*')
        .eq('farmer_id', user!.id)
        .order('created_at', { ascending: false });
      return (data ?? []) as Farm[];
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

  const { data: scans = [] } = useQuery({
    queryKey: ['crop-scans-recent', user?.id],
    enabled: Boolean(user?.id),
    queryFn: async () => {
      const { data } = await supabase
        .from('crop_scans')
        .select('*')
        .eq('farmer_id', user!.id)
        .order('created_at', { ascending: false })
        .limit(4);
      return (data ?? []) as CropScan[];
    },
  });

  const { data: chats = [] } = useQuery({
    queryKey: ['ai-conversations-recent', user?.id],
    enabled: Boolean(user?.id),
    queryFn: async () => {
      const { data } = await supabase
        .from('ai_conversations')
        .select('*')
        .eq('user_id', user!.id)
        .order('updated_at', { ascending: false })
        .limit(4);
      return (data ?? []) as AiConversation[];
    },
  });

  const { data: notifications = [] } = useQuery({
    queryKey: ['notifications-recent', user?.id],
    enabled: Boolean(user?.id),
    queryFn: async () => {
      const { data } = await supabase
        .from('notifications')
        .select('*')
        .eq('user_id', user!.id)
        .order('created_at', { ascending: false })
        .limit(4);
      return (data ?? []) as NotificationItem[];
    },
  });

  const { data: expertQueries = [] } = useQuery({
    queryKey: ['expert-queries-recent', user?.id],
    enabled: Boolean(user?.id),
    queryFn: async () => {
      const { data } = await supabase
        .from('expert_queries')
        .select('*')
        .eq('farmer_id', user!.id)
        .order('updated_at', { ascending: false })
        .limit(3);
      return (data ?? []) as ExpertQuery[];
    },
  });

  const { data: latestWeather } = useQuery({
    queryKey: ['latest-weather', user?.id],
    enabled: Boolean(user?.id),
    queryFn: async () => {
      const { data } = await supabase
        .from('weather_records')
        .select('payload, fetched_at, provider_name')
        .eq('user_id', user!.id)
        .order('fetched_at', { ascending: false })
        .limit(1)
        .maybeSingle();
      return data as { payload: WeatherPayload; fetched_at: string; provider_name: string } | null;
    },
  });

  const weatherDistrict = farms[0]?.district || profile?.district || '';
  const weatherState = farms[0]?.state || profile?.state || '';

  const refreshWeather = useMutation({
    mutationFn: async () => {
      const { data, error } = await callEdgeFunction<{ status: string; weather?: WeatherPayload; message?: string }>(
        'weather-proxy',
        { district: weatherDistrict, state: weatherState }
      );
      if (error) throw new Error(error);
      if (data?.status !== 'ok') throw new Error(data?.message || 'Weather service unavailable');
      return data.weather;
    },
    onSuccess: () => {
      toast.success('Live weather updated from Open-Meteo.');
      qc.invalidateQueries({ queryKey: ['latest-weather', user?.id] });
    },
    onError: (err: Error) => toast.error(err.message),
  });

  const activeCrops = crops.filter((c) => c.status === 'active');
  const firstName = profile?.full_name?.split(' ')[0] || 'Farmer';
  const totalAcres = farms.reduce((acc, f) => acc + Number(f.area_acres ?? 0), 0);

  return (
    <div className="space-y-6">
      {/* Hero Greeting Card */}
      <div className="tk-hero-gradient relative overflow-hidden rounded-3xl p-6 text-white shadow-lg sm:p-8">
        <div className="pointer-events-none absolute -right-12 -top-12 h-56 w-56 rounded-full bg-[#22C55E]/20 blur-3xl" />
        <div className="relative flex flex-col gap-5 lg:flex-row lg:items-center lg:justify-between">
          <div>
            <p className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-[#EAB308]">
              <MapPin className="h-3.5 w-3.5" />
              {weatherDistrict ? `${weatherDistrict}${weatherState ? `, ${weatherState}` : ''}` : 'Pan-India Smart Farming'}
            </p>
            <h1 className="mt-1.5 text-2xl font-extrabold tracking-tight sm:text-3xl">
              {t('dashboard.welcome')}, {firstName}
            </h1>
            <p className="mt-1 max-w-xl text-sm text-emerald-100/85">
              {t('dashboard.subtitle')}
            </p>
          </div>
          <div className="flex flex-wrap gap-2.5">
            <Link to="/crop-scan">
              <Button variant="harvest" size="md">
                <ScanLine className="h-4 w-4" /> Scan a Crop
              </Button>
            </Link>
            <Link to="/ai-saathi">
              <Button
                variant="outline"
                size="md"
                className="border-white/30 bg-white/10 text-white hover:bg-white/20 hover:border-white/50"
              >
                <Bot className="h-4 w-4" /> Ask AI Saathi
              </Button>
            </Link>
          </div>
        </div>

        {/* Real DB Stats Strip */}
        <div className="relative mt-6 grid grid-cols-2 gap-3 sm:grid-cols-4">
          {[
            { label: t('dashboard.activeFarms'), value: farms.length, sub: totalAcres > 0 ? `${totalAcres.toFixed(1)} acres recorded` : 'Add acreage in My Farm' },
            { label: t('dashboard.activeCrops'), value: activeCrops.length, sub: `${crops.length} total crop cycles` },
            { label: 'Crop Scans', value: scans.length, sub: 'Private image records' },
            { label: 'Expert Cases', value: expertQueries.length, sub: 'Tracked consultations' },
          ].map((stat) => (
            <div key={stat.label} className="rounded-2xl border border-white/12 bg-white/10 p-3.5 backdrop-blur-sm">
              <p className="text-[11px] font-semibold text-emerald-100/80">{stat.label}</p>
              <p className="mt-1 text-2xl font-extrabold text-white">{stat.value}</p>
              <p className="text-[10px] text-emerald-100/70">{stat.sub}</p>
            </div>
          ))}
        </div>
      </div>

      {/* First-time farm onboarding invite */}
      {!farmsLoading && farms.length === 0 && (
        <EmptyState
          icon={<Sprout className="h-7 w-7" />}
          title={t('dashboard.addFirstFarm')}
          description={t('dashboard.addFirstFarmDesc')}
          action={
            <div className="flex flex-wrap justify-center gap-2.5">
              <Link to="/farms">
                <Button variant="primary">
                  <Plus className="h-4 w-4" /> Add My First Farm
                </Button>
              </Link>
              <Link to="/onboarding">
                <Button variant="outline">Open Guided Setup</Button>
              </Link>
            </div>
          }
        />
      )}

      {/* Middle Row: Weather + Quick Actions */}
      <div className="grid gap-5 lg:grid-cols-12">
        <Card className="lg:col-span-7">
          <CardHeader>
            <div>
              <CardTitle className="flex items-center gap-2">
                <CloudSun className="h-5 w-5 text-[#15803D]" /> {t('dashboard.weatherTitle')}
              </CardTitle>
              <p className="mt-0.5 text-xs text-[#4A5D52]">
                {latestWeather
                  ? `${latestWeather.payload.resolved_location} · ${latestWeather.payload.provider}`
                  : weatherDistrict
                  ? `Ready to fetch live forecast for ${weatherDistrict}`
                  : 'Set your state/district in Profile or My Farm'}
              </p>
            </div>
            <Button
              size="sm"
              variant="outline"
              loading={refreshWeather.isPending}
              disabled={!weatherDistrict && !weatherState}
              onClick={() => refreshWeather.mutate()}
            >
              <RefreshCw className="h-3.5 w-3.5" /> Refresh
            </Button>
          </CardHeader>

          {latestWeather?.payload?.current ? (
            <div className="space-y-4">
              <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                <div className="rounded-xl bg-[#F6F9F6] p-3">
                  <p className="flex items-center gap-1 text-[11px] font-semibold text-[#4A5D52]">
                    <Thermometer className="h-3.5 w-3.5 text-amber-600" /> Temp
                  </p>
                  <p className="mt-1 text-xl font-extrabold text-[#0D3B26]">
                    {latestWeather.payload.current.temperature_2m ?? '—'}°C
                  </p>
                </div>
                <div className="rounded-xl bg-[#F6F9F6] p-3">
                  <p className="flex items-center gap-1 text-[11px] font-semibold text-[#4A5D52]">
                    <Droplets className="h-3.5 w-3.5 text-sky-600" /> Humidity
                  </p>
                  <p className="mt-1 text-xl font-extrabold text-[#0D3B26]">
                    {latestWeather.payload.current.relative_humidity_2m ?? '—'}%
                  </p>
                </div>
                <div className="rounded-xl bg-[#F6F9F6] p-3">
                  <p className="flex items-center gap-1 text-[11px] font-semibold text-[#4A5D52]">
                    <Wind className="h-3.5 w-3.5 text-emerald-600" /> Wind
                  </p>
                  <p className="mt-1 text-xl font-extrabold text-[#0D3B26]">
                    {latestWeather.payload.current.wind_speed_10m ?? '—'} km/h
                  </p>
                </div>
                <div className="rounded-xl bg-[#F6F9F6] p-3">
                  <p className="text-[11px] font-semibold text-[#4A5D52]">Condition</p>
                  <p className="mt-1 text-sm font-bold text-[#0D3B26]">
                    {weatherCodeLabel(latestWeather.payload.current.weather_code)}
                  </p>
                </div>
              </div>
              <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-[#4A5D52]">
                <span>Last updated: {formatDateTime(latestWeather.fetched_at)}</span>
                <Link to="/weather" className="font-bold text-[#15803D] hover:underline">
                  View 5-day forecast →
                </Link>
              </div>
            </div>
          ) : (
            <div className="rounded-xl border border-dashed border-[#DCE6DE] bg-[#F6F9F6] p-5 text-center">
              <p className="text-sm font-semibold text-[#132018]">No cached live weather reading yet</p>
              <p className="mt-1 text-xs text-[#4A5D52]">
                TerraKisanix never shows invented weather numbers. Click Refresh to fetch real Open-Meteo data for your farm location.
              </p>
            </div>
          )}
        </Card>

        <Card className="lg:col-span-5">
          <CardHeader>
            <CardTitle>{t('dashboard.quickActions')}</CardTitle>
          </CardHeader>
          <div className="grid grid-cols-2 gap-2.5">
            {[
              { to: '/farms', label: 'Manage Farms', icon: Sprout, tone: 'bg-emerald-50 text-emerald-800' },
              { to: '/crop-scan', label: 'Crop Scan', icon: ScanLine, tone: 'bg-[#0D3B26] text-white' },
              { to: '/ai-saathi', label: 'AI Saathi', icon: Bot, tone: 'bg-amber-50 text-amber-900' },
              { to: '/journey', label: 'Health Journey', icon: CalendarHeart, tone: 'bg-sky-50 text-sky-900' },
              { to: '/experts', label: 'Expert Connect', icon: Users, tone: 'bg-violet-50 text-violet-900' },
              { to: '/diary', label: 'Farm Diary', icon: Plus, tone: 'bg-lime-50 text-lime-900' },
            ].map((q) => (
              <Link
                key={q.to}
                to={q.to}
                className="flex items-center gap-2.5 rounded-xl border border-[#DCE6DE] bg-white p-3 text-xs font-bold text-[#132018] transition hover:border-[#16A34A] hover:shadow-xs"
              >
                <span className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-lg ${q.tone}`}>
                  <q.icon className="h-4 w-4" />
                </span>
                <span className="truncate">{q.label}</span>
              </Link>
            ))}
          </div>
        </Card>
      </div>

      {/* Active Crops */}
      {crops.length > 0 && (
        <section>
          <div className="mb-3 flex items-center justify-between">
            <h2 className="text-lg font-extrabold text-[#0D3B26]">Your Active Crops</h2>
            <Link to="/farms" className="text-xs font-bold text-[#15803D] hover:underline">
              Manage all →
            </Link>
          </div>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {crops.slice(0, 6).map((crop) => {
              const farm = farms.find((f) => f.id === crop.farm_id);
              const age = daysSince(crop.sowing_date);
              return (
                <Card key={crop.id} className="tk-card-hover flex flex-col justify-between">
                  <div>
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <h3 className="text-base font-extrabold text-[#0D3B26]">{crop.crop_name}</h3>
                        <p className="text-xs text-[#4A5D52]">
                          {crop.variety || 'Standard variety'} {farm ? `· ${farm.name}` : ''}
                        </p>
                      </div>
                      <Badge variant={crop.status === 'active' ? 'green' : 'slate'}>{crop.status}</Badge>
                    </div>
                    <div className="mt-4 flex flex-wrap gap-2 text-xs">
                      <Badge variant="yellow">{crop.growth_stage}</Badge>
                      {age !== null && <Badge variant="blue">Day {age}</Badge>}
                      {crop.cultivated_area_acres && <Badge variant="slate">{crop.cultivated_area_acres} ac</Badge>}
                    </div>
                  </div>
                  <div className="mt-4 flex items-center justify-between border-t border-[#EEF4EF] pt-3 text-xs">
                    <span className="text-[#4A5D52]">Sown: {formatDate(crop.sowing_date)}</span>
                    <Link to={`/journey?cropId=${crop.id}`} className="font-bold text-[#15803D] hover:underline">
                      Timeline →
                    </Link>
                  </div>
                </Card>
              );
            })}
          </div>
        </section>
      )}

      {/* Bottom Row: Recent Scans, Chats, Notifications */}
      <div className="grid gap-5 lg:grid-cols-3">
        <Card>
          <CardHeader>
            <CardTitle>{t('dashboard.recentScans')}</CardTitle>
            <Link to="/crop-scan" className="text-xs font-bold text-[#15803D]">New</Link>
          </CardHeader>
          {scans.length === 0 ? (
            <p className="text-xs text-[#4A5D52]">No crop scans yet. Upload a leaf photo to begin monitoring.</p>
          ) : (
            <div className="space-y-2.5">
              {scans.map((s) => (
                <Link
                  key={s.id}
                  to="/crop-scan"
                  className="block rounded-xl border border-[#EEF4EF] bg-[#F6F9F6] p-3 hover:border-[#B6CCB9]"
                >
                  <div className="flex items-center justify-between gap-2">
                    <p className="truncate text-xs font-bold text-[#0D3B26]">
                      {s.crop_name_input || 'Crop observation'}
                    </p>
                    <Badge variant={s.analysis_status === 'completed' ? 'green' : 'yellow'}>
                      {s.analysis_status.replace('_', ' ')}
                    </Badge>
                  </div>
                  <p className="mt-1 line-clamp-2 text-[11px] text-[#4A5D52]">
                    {s.ai_identification || 'Pending analysis'}
                  </p>
                </Link>
              ))}
            </div>
          )}
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>{t('dashboard.recentChats')}</CardTitle>
            <Link to="/ai-saathi" className="text-xs font-bold text-[#15803D]">Open</Link>
          </CardHeader>
          {chats.length === 0 ? (
            <p className="text-xs text-[#4A5D52]">Start a conversation with AI Saathi in Telugu, Hindi, or English.</p>
          ) : (
            <div className="space-y-2.5">
              {chats.map((c) => (
                <Link
                  key={c.id}
                  to={`/ai-saathi?conv=${c.id}`}
                  className="flex items-center justify-between rounded-xl border border-[#EEF4EF] bg-[#F6F9F6] p-3 hover:border-[#B6CCB9]"
                >
                  <div className="min-w-0">
                    <p className="truncate text-xs font-bold text-[#0D3B26]">{c.title}</p>
                    <p className="text-[10px] text-[#4A5D52]">{formatDate(c.updated_at)} · {c.language.toUpperCase()}</p>
                  </div>
                  <ArrowRight className="h-3.5 w-3.5 shrink-0 text-[#4A5D52]" />
                </Link>
              ))}
            </div>
          )}
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-1.5">
              <Bell className="h-4 w-4 text-[#15803D]" /> Notifications
            </CardTitle>
            <Link to="/notifications" className="text-xs font-bold text-[#15803D]">View all</Link>
          </CardHeader>
          {notifications.length === 0 ? (
            <p className="text-xs text-[#4A5D52]">No alerts or expert replies right now.</p>
          ) : (
            <div className="space-y-2.5">
              {notifications.map((n) => (
                <div
                  key={n.id}
                  className={`rounded-xl border p-3 text-xs ${n.is_read ? 'border-[#EEF4EF] bg-white' : 'border-emerald-200 bg-emerald-50/70'}`}
                >
                  <p className="font-bold text-[#0D3B26]">{n.title}</p>
                  <p className="mt-0.5 text-[11px] text-[#4A5D52]">{n.body}</p>
                </div>
              ))}
            </div>
          )}
        </Card>
      </div>
    </div>
  );
}
