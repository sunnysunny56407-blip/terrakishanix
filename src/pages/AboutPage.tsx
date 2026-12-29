import React from 'react';
import { Link } from 'react-router-dom';
import { Award, ShieldCheck, Sprout } from 'lucide-react';
import { TerraLogo } from '@/components/brand/TerraLogo';
import { Badge, Card } from '@/components/ui/primitives';
import { Button } from '@/components/ui/button';
import { PageHeader } from '@/components/ui/states';
import { BRAND } from '@/lib/utils';

export function AboutPage() {
  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Our Mission & Leadership"
        title="About TerraKisanix"
        subtitle="Intelligence Rooted in Agriculture. Building India's trustworthy AI-first smart farming companion."
      />

      <Card className="tk-hero-gradient text-white p-6 sm:p-8 space-y-4">
        <TerraLogo size="lg" theme="dark" showTagline />
        <p className="max-w-3xl text-sm leading-relaxed text-emerald-100/90">
          TerraKisanix is designed as an intelligent digital companion that understands a farmer&apos;s farm, remembers every crop cycle, identifies possible agricultural problems responsibly, and connects farmers with verified agricultural knowledge and human experts — starting with Telangana and Andhra Pradesh and architected for Pan-India scale in Telugu, Hindi, and English.
        </p>
      </Card>

      <section className="space-y-3">
        <h2 className="flex items-center gap-2 text-xl font-extrabold text-[#0D3B26]">
          <Award className="h-5 w-5 text-[#EAB308]" /> Founding Team
        </h2>
        <div className="grid gap-5 sm:grid-cols-3">
          <Card className="border-emerald-200 bg-emerald-50/40 p-6">
            <Badge variant="forest">Founder</Badge>
            <h3 className="mt-3 text-xl font-extrabold text-[#0D3B26]">{BRAND.founder}</h3>
            <p className="mt-1.5 text-xs leading-relaxed text-[#4A5D52]">
              Founder of TerraKisanix. Leading product vision, AI-first smart farming architecture, and farmer-centric innovation.
            </p>
          </Card>
          {BRAND.coFounders.map((name) => (
            <Card key={name} className="p-6">
              <Badge variant="green">Co-Founder</Badge>
              <h3 className="mt-3 text-xl font-extrabold text-[#0D3B26]">{name}</h3>
              <p className="mt-1.5 text-xs leading-relaxed text-[#4A5D52]">
                Co-Founder of TerraKisanix. Driving platform growth, operational excellence, and agricultural ecosystem partnerships.
              </p>
            </Card>
          ))}
        </div>
      </section>

      <div className="grid gap-5 md:grid-cols-2">
        <Card className="space-y-2.5">
          <h3 className="flex items-center gap-2 text-base font-extrabold text-[#0D3B26]">
            <ShieldCheck className="h-5 w-5 text-[#15803D]" /> Our Honesty &amp; AI Safety Principles
          </h3>
          <ul className="space-y-1.5 text-xs leading-relaxed text-[#2E4235]">
            <li>• Never present uncertain AI observations as confirmed disease diagnoses.</li>
            <li>• Never fabricate confidence percentages, pesticide dosages, live weather, or mandi prices.</li>
            <li>• Clearly distinguish farmer-provided records, AI observations, and verified expert guidance.</li>
            <li>• Keep all API keys and privileged credentials strictly on the secure backend.</li>
          </ul>
        </Card>
        <Card className="space-y-3">
          <h3 className="flex items-center gap-2 text-base font-extrabold text-[#0D3B26]">
            <Sprout className="h-5 w-5 text-[#15803D]" /> Validation &amp; Languages
          </h3>
          <p className="text-xs leading-relaxed text-[#2E4235]">
            Initial field validation regions: <strong>Telangana</strong> and <strong>Andhra Pradesh</strong>. Target market: <strong>Pan-India</strong>. Extensible localization currently ships with <strong>Telugu (తెలుగు)</strong>, <strong>Hindi (हिन्दी)</strong>, and <strong>English</strong>.
          </p>
          <Link to="/dashboard">
            <Button size="sm" variant="primary">Open Platform</Button>
          </Link>
        </Card>
      </div>
    </div>
  );
}
