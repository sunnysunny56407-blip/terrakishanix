import React from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight, BookOpen, Bot, CalendarHeart, CheckCircle2, CloudSun,
  Globe, Landmark, Leaf, Lock, ScanLine, ShieldCheck, Sprout, Users,
} from 'lucide-react';
import { TerraLogo } from '@/components/brand/TerraLogo';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/primitives';
import { SUPPORTED_LANGUAGES, useI18n } from '@/lib/i18n';
import { BRAND, cn } from '@/lib/utils';
import { useAuth } from '@/context/AuthContext';

export function LandingPage() {
  const { language, setLanguage, t } = useI18n();
  const { user } = useAuth();

  const capabilities = [
    {
      icon: Bot,
      title: 'AI Saathi (TEL · HIN · ENG)',
      desc: 'Multilingual agricultural assistant grounded in ICAR & government advisories with source citations and consent-based Farm Memory.',
    },
    {
      icon: ScanLine,
      title: 'Crop Scan — AI Crop Doctor',
      desc: 'Capture or upload leaf photos for structured visual observations, possible causes, uncertainty notes, and safe agronomic next steps.',
    },
    {
      icon: Leaf,
      title: 'Farm Memory Intelligence',
      desc: 'Remembers your farms, fields, crop varieties, sowing dates, scans, and activities so you never repeat your crop history.',
    },
    {
      icon: CalendarHeart,
      title: 'Crop Health Journey',
      desc: 'Chronological timeline linking sowing, growth stages, scans, follow-up comparisons, expert notes, and diary logs.',
    },
    {
      icon: Users,
      title: 'Expert Connect',
      desc: 'Direct consultation workflow with admin-verified agricultural experts. Farmers control what crop records and photos they share.',
    },
    {
      icon: CloudSun,
      title: 'Live Weather Intelligence',
      desc: 'Real meteorological observations and 5-day forecasts by district via Open-Meteo, with timestamps and zero invented readings.',
    },
    {
      icon: BookOpen,
      title: 'Farm Diary & Expenses',
      desc: 'Track seeds, fertilizers, labour, irrigation, harvest quantities, and income with clean crop-wise real financial reports.',
    },
    {
      icon: Landmark,
      title: 'Official Scheme Directory',
      desc: 'Verified official portals for PM-KISAN, PMFBY, and Soil Health Card with clear disclaimers and source links.',
    },
  ];

  return (
    <div className="min-h-screen bg-[#F6F9F6] text-[#132018]">
      {/* Header */}
      <header className="sticky top-0 z-30 border-b border-[#DCE6DE] bg-white/90 backdrop-blur-md">
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8">
          <TerraLogo size="sm" />
          <div className="flex items-center gap-2 sm:gap-3">
            <div className="hidden items-center gap-1 rounded-xl border border-[#DCE6DE] bg-[#F6F9F6] p-0.5 sm:inline-flex">
              <Globe className="ml-1.5 h-3.5 w-3.5 text-[#4A5D52]" />
              {SUPPORTED_LANGUAGES.map((l) => (
                <button
                  key={l.code}
                  onClick={() => setLanguage(l.code)}
                  className={cn(
                    'rounded-lg px-2 py-1 text-[11px] font-bold transition cursor-pointer',
                    language === l.code ? 'bg-[#0D3B26] text-white' : 'text-[#4A5D52] hover:text-[#0D3B26]'
                  )}
                >
                  {l.nativeLabel}
                </button>
              ))}
            </div>
            <Link to="/dashboard">
              <Button size="sm" variant="primary">
                Open Platform <ArrowRight className="h-3.5 w-3.5" />
              </Button>
            </Link>
          </div>
        </div>
      </header>

      {/* Hero */}
      <section className="tk-hero-gradient relative overflow-hidden text-white">
        <div className="pointer-events-none absolute -right-24 -top-24 h-96 w-96 rounded-full bg-[#22C55E]/15 blur-3xl" />
        <div className="pointer-events-none absolute -bottom-28 left-12 h-80 w-80 rounded-full bg-[#EAB308]/10 blur-3xl" />

        <div className="relative mx-auto max-w-7xl px-4 py-16 sm:px-6 sm:py-24 lg:px-8">
          <div className="grid items-center gap-12 lg:grid-cols-12">
            <div className="lg:col-span-7">
              <div className="mb-5 inline-flex items-center gap-2 rounded-full border border-emerald-400/30 bg-white/10 px-3.5 py-1.5 text-xs font-semibold text-emerald-100 backdrop-blur-sm">
                <Sprout className="h-3.5 w-3.5 text-[#EAB308]" />
                Pan-India Launch · Starting in Telangana &amp; Andhra Pradesh
              </div>
              <h1 className="text-4xl font-extrabold leading-[1.08] tracking-tight sm:text-5xl lg:text-6xl">
                Intelligence Rooted <br />
                <span className="text-[#4ADE80]">in Agriculture.</span>
              </h1>
              <p className="mt-5 max-w-2xl text-base leading-relaxed text-emerald-100/90 sm:text-lg">
                An intelligent farming companion that understands your farm, remembers your crop journey, identifies possible agricultural problems responsibly, and connects you with verified agricultural guidance in Telugu, Hindi, and English.
              </p>

              <div className="mt-8 flex flex-wrap items-center gap-3">
                <Link to="/dashboard">
                  <Button size="lg" variant="harvest">
                    Open TerraKisanix <ArrowRight className="h-4.5 w-4.5" />
                  </Button>
                </Link>
                <Link to="/experts">
                  <Button
                    size="lg"
                    variant="outline"
                    className="border-white/30 bg-white/10 text-white hover:bg-white/20 hover:border-white/50"
                  >
                    Explore Expert Connect
                  </Button>
                </Link>
              </div>

              <div className="mt-8 flex flex-wrap items-center gap-x-6 gap-y-2 text-xs font-medium text-emerald-100/85">
                <span className="inline-flex items-center gap-1.5">
                  <CheckCircle2 className="h-4 w-4 text-[#4ADE80]" /> Grounded in ICAR &amp; Govt sources
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <Lock className="h-4 w-4 text-[#4ADE80]" /> Consent-based Farm Memory
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <ShieldCheck className="h-4 w-4 text-[#EAB308]" /> Zero fabricated diagnoses or prices
                </span>
              </div>
            </div>

            <div className="lg:col-span-5">
              <div className="rounded-3xl border border-white/15 bg-white/10 p-6 backdrop-blur-md shadow-2xl">
                <div className="mb-4 flex items-center justify-between">
                  <span className="text-xs font-bold uppercase tracking-wider text-[#EAB308]">
                    Platform Architecture
                  </span>
                  <Badge className="border-emerald-300/30 bg-emerald-400/20 text-emerald-50">
                    Installable PWA
                  </Badge>
                </div>
                <div className="space-y-3">
                  {[
                    ['01', 'My Farm & Fields', 'Track land parcels, soil types, irrigation & crop cycles'],
                    ['02', 'Farm Memory + RAG', 'Verified knowledge retrieval with consent controls'],
                    ['03', 'Crop Scan Workflow', 'Private image storage + honest uncertainty guidance'],
                    ['04', 'Expert Verification', 'Admin-vetted specialists & case-based sharing'],
                  ].map(([num, title, desc]) => (
                    <div
                      key={num}
                      className="flex items-start gap-3.5 rounded-2xl border border-white/10 bg-[#072216]/45 p-3.5"
                    >
                      <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-[#16A34A]/30 text-xs font-extrabold text-[#4ADE80]">
                        {num}
                      </span>
                      <div>
                        <p className="text-sm font-bold text-white">{title}</p>
                        <p className="text-xs text-emerald-100/75">{desc}</p>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Capabilities Grid */}
      <section className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
        <div className="mb-10 max-w-2xl">
          <p className="text-xs font-bold uppercase tracking-wider text-[#15803D]">
            Complete Smart Farming Stack
          </p>
          <h2 className="mt-2 text-3xl font-extrabold tracking-tight text-[#0D3B26]">
            Built for real Indian farm workflows — not just chat.
          </h2>
          <p className="mt-2 text-sm text-[#4A5D52]">
            Every module connects to a real PostgreSQL + Supabase backend with Row Level Security, private photo storage, and honest unavailable states whenever an external API key is not configured.
          </p>
        </div>

        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {capabilities.map((c) => (
            <div key={c.title} className="tk-card tk-card-hover p-5">
              <div className="mb-4 flex h-11 w-11 items-center justify-center rounded-xl bg-emerald-50 text-[#15803D]">
                <c.icon className="h-5 w-5" />
              </div>
              <h3 className="text-sm font-bold text-[#132018]">{c.title}</h3>
              <p className="mt-1.5 text-xs leading-relaxed text-[#4A5D52]">{c.desc}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Leadership / Founders Section */}
      <section className="border-y border-[#DCE6DE] bg-white py-14">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="mb-8 flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
            <div>
              <p className="text-xs font-bold uppercase tracking-wider text-[#15803D]">Leadership</p>
              <h2 className="text-2xl font-extrabold text-[#0D3B26]">Founding Team</h2>
            </div>
            <p className="text-xs font-medium text-[#4A5D52]">
              Focused on trustworthy AgriTech for Telangana, Andhra Pradesh, and Pan-India.
            </p>
          </div>
          <div className="grid gap-5 sm:grid-cols-3">
            <div className="rounded-2xl border border-[#DCE6DE] bg-[#F6F9F6] p-6">
              <Badge variant="forest">Founder</Badge>
              <h3 className="mt-3 text-lg font-extrabold text-[#0D3B26]">{BRAND.founder}</h3>
              <p className="mt-1 text-xs text-[#4A5D52]">
                Vision, Product Strategy &amp; Platform Architecture for TerraKisanix.
              </p>
            </div>
            {BRAND.coFounders.map((name) => (
              <div key={name} className="rounded-2xl border border-[#DCE6DE] bg-[#F6F9F6] p-6">
                <Badge variant="green">Co-Founder</Badge>
                <h3 className="mt-3 text-lg font-extrabold text-[#0D3B26]">{name}</h3>
                <p className="mt-1 text-xs text-[#4A5D52]">
                  Co-building TerraKisanix to serve Indian farmers with reliable, accessible technology.
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="bg-[#072216] py-10 text-emerald-100/80">
        <div className="mx-auto flex max-w-7xl flex-col gap-6 px-4 sm:flex-row sm:items-center sm:justify-between sm:px-6 lg:px-8">
          <div>
            <TerraLogo size="sm" theme="dark" showTagline />
            <p className="mt-2 text-xs text-emerald-200/65">
              Founder: {BRAND.founder} · Co-Founders: {BRAND.coFounders.join(' & ')}
            </p>
          </div>
          <div className="flex flex-wrap gap-4 text-xs font-medium">
            <Link to="/dashboard" className="hover:text-white">Dashboard</Link>
            <Link to="/ai-saathi" className="hover:text-white">AI Saathi</Link>
            <Link to="/crop-scan" className="hover:text-white">Crop Scan</Link>
            <Link to="/about" className="hover:text-white">About</Link>
          </div>
        </div>
      </footer>
    </div>
  );
}
