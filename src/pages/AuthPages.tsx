import React, { useState } from 'react';
import { Link, useLocation, useNavigate, useSearchParams } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { toast } from 'sonner';
import { ArrowLeft, CheckCircle2, Mail, ShieldCheck, Sprout } from 'lucide-react';
import { TerraLogo } from '@/components/brand/TerraLogo';
import { Button } from '@/components/ui/button';
import { Input, Label, Select } from '@/components/ui/primitives';
import { supabase } from '@/lib/supabase';
import { useI18n, SUPPORTED_LANGUAGES } from '@/lib/i18n';
import { BRAND, INDIAN_STATES } from '@/lib/utils';

const loginSchema = z.object({
  email: z.string().email('Enter a valid email address'),
  password: z.string().min(6, 'Password must be at least 6 characters'),
});

const registerSchema = z.object({
  full_name: z.string().min(2, 'Enter your full name'),
  email: z.string().email('Enter a valid email address'),
  password: z.string().min(8, 'Use at least 8 characters'),
  primary_role: z.enum(['farmer', 'expert', 'service_provider']),
  preferred_language: z.enum(['en', 'te', 'hi']),
  state: z.string().min(1, 'Select your state'),
  district: z.string().min(1, 'Select or enter your district'),
});

const forgotSchema = z.object({
  email: z.string().email('Enter a valid email address'),
});

function AuthLayout({ title, subtitle, children }: { title: string; subtitle: string; children: React.ReactNode }) {
  return (
    <div className="grid min-h-screen lg:grid-cols-12">
      <div className="tk-hero-gradient hidden flex-col justify-between p-10 text-white lg:col-span-5 lg:flex">
        <Link to="/">
          <TerraLogo size="md" theme="dark" showTagline />
        </Link>
        <div className="space-y-5">
          <h2 className="text-3xl font-extrabold leading-tight">
            Your farm deserves intelligent, honest guidance.
          </h2>
          <p className="text-sm leading-relaxed text-emerald-100/85">
            Track multiple farms &amp; fields, scan crops with transparent AI assessments, maintain your crop health journey, and consult verified experts in Telugu, Hindi, and English.
          </p>
          <div className="space-y-2.5 text-xs text-emerald-100/90">
            <div className="flex items-center gap-2">
              <CheckCircle2 className="h-4 w-4 text-[#4ADE80]" /> Private crop photo storage with signed access
            </div>
            <div className="flex items-center gap-2">
              <ShieldCheck className="h-4 w-4 text-[#EAB308]" /> Role-based security with PostgreSQL RLS
            </div>
            <div className="flex items-center gap-2">
              <Sprout className="h-4 w-4 text-[#4ADE80]" /> Designed for Telangana, AP &amp; Pan-India
            </div>
          </div>
        </div>
        <p className="text-xs text-emerald-200/70">
          Founder: {BRAND.founder} · Co-Founders: {BRAND.coFounders.join(' & ')}
        </p>
      </div>

      <div className="flex flex-col justify-center bg-[#F6F9F6] px-4 py-10 sm:px-8 lg:col-span-7">
        <div className="mx-auto w-full max-w-md">
          <div className="mb-6 flex items-center justify-between lg:hidden">
            <Link to="/">
              <TerraLogo size="sm" />
            </Link>
            <Link to="/" className="inline-flex items-center gap-1 text-xs font-semibold text-[#4A5D52]">
              <ArrowLeft className="h-3.5 w-3.5" /> Home
            </Link>
          </div>

          <div className="tk-card p-6 sm:p-8">
            <h1 className="text-2xl font-extrabold tracking-tight text-[#0D3B26]">{title}</h1>
            <p className="mt-1 text-sm text-[#4A5D52]">{subtitle}</p>
            <div className="mt-6">{children}</div>
          </div>
        </div>
      </div>
    </div>
  );
}

export function LoginPage() {
  const navigate = useNavigate();
  const location = useLocation();
  const { t } = useI18n();
  const [submitting, setSubmitting] = useState(false);

  const from = (location.state as { from?: string })?.from || '/dashboard';
  const form = useForm<z.infer<typeof loginSchema>>({
    resolver: zodResolver(loginSchema),
    defaultValues: { email: '', password: '' },
  });

  const onSubmit = async (values: z.infer<typeof loginSchema>) => {
    setSubmitting(true);
    const { data, error } = await supabase.auth.signInWithPassword({
      email: values.email.trim(),
      password: values.password,
    });
    setSubmitting(false);

    if (error) {
      toast.error(error.message);
      return;
    }

    if (data.user) {
      const { data: prof } = await supabase
        .from('profiles')
        .select('onboarding_completed')
        .eq('id', data.user.id)
        .maybeSingle();

      toast.success('Welcome back to TerraKisanix!');
      if (prof && !prof.onboarding_completed && from === '/dashboard') {
        navigate('/onboarding');
      } else {
        navigate(from);
      }
    }
  };

  return (
    <AuthLayout
      title={t('auth.loginTitle')}
      subtitle="Sign in to access your farms, AI Saathi, Crop Scan, and expert enquiries."
    >
      <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
        <div>
          <Label htmlFor="login-email">{t('auth.email')}</Label>
          <Input id="login-email" type="email" autoComplete="email" placeholder="farmer@example.com" {...form.register('email')} />
          {form.formState.errors.email && (
            <p className="mt-1 text-xs text-red-600">{form.formState.errors.email.message}</p>
          )}
        </div>

        <div>
          <div className="mb-1.5 flex items-center justify-between">
            <Label htmlFor="login-password" className="mb-0">{t('auth.password')}</Label>
            <Link to="/forgot-password" className="text-xs font-semibold text-[#15803D] hover:underline">
              {t('auth.forgotPassword')}
            </Link>
          </div>
          <Input id="login-password" type="password" autoComplete="current-password" placeholder="••••••••" {...form.register('password')} />
          {form.formState.errors.password && (
            <p className="mt-1 text-xs text-red-600">{form.formState.errors.password.message}</p>
          )}
        </div>

        <Button type="submit" className="w-full" size="lg" loading={submitting}>
          {t('nav.signIn')}
        </Button>

        <p className="pt-2 text-center text-xs text-[#4A5D52]">
          New to TerraKisanix?{' '}
          <Link to="/register" className="font-bold text-[#15803D] hover:underline">
            Create an account
          </Link>
        </p>
      </form>
    </AuthLayout>
  );
}

export function RegisterPage() {
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const { language, setLanguage, t } = useI18n();
  const [submitting, setSubmitting] = useState(false);
  const [emailSent, setEmailSent] = useState(false);

  const initialRole = params.get('role') === 'expert' ? 'expert' : 'farmer';

  const form = useForm<z.infer<typeof registerSchema>>({
    resolver: zodResolver(registerSchema),
    defaultValues: {
      full_name: '',
      email: '',
      password: '',
      primary_role: initialRole,
      preferred_language: language,
      state: 'Telangana',
      district: 'Hyderabad',
    },
  });

  const selectedState = form.watch('state');
  const districts = INDIAN_STATES[selectedState] || [];

  const onSubmit = async (values: z.infer<typeof registerSchema>) => {
    setSubmitting(true);
    const { data, error } = await supabase.auth.signUp({
      email: values.email.trim(),
      password: values.password,
      options: {
        emailRedirectTo: `${window.location.origin}/onboarding`,
        data: {
          full_name: values.full_name.trim(),
          primary_role: values.primary_role,
          preferred_language: values.preferred_language,
          state: values.state,
          district: values.district,
          also_buyer: true,
        },
      },
    });
    setSubmitting(false);

    if (error) {
      toast.error(error.message);
      return;
    }

    setLanguage(values.preferred_language);

    if (data.session) {
      toast.success('Account created! Let us set up your farm.');
      navigate('/onboarding');
    } else {
      setEmailSent(true);
    }
  };

  if (emailSent) {
    return (
      <AuthLayout title="Verify your email" subtitle="Check your inbox to activate your account.">
        <div className="space-y-4 text-center">
          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-emerald-50 text-[#15803D]">
            <Mail className="h-7 w-7" />
          </div>
          <p className="text-sm text-[#4A5D52]">
            We sent a confirmation link to your email address. Once confirmed, sign in to complete your farm onboarding.
          </p>
          <Link to="/login" className="block">
            <Button className="w-full">Go to Sign In</Button>
          </Link>
        </div>
      </AuthLayout>
    );
  }

  return (
    <AuthLayout
      title={t('auth.registerTitle')}
      subtitle="Choose your role and language to start with TerraKisanix."
    >
      <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-3.5">
        <div>
          <Label htmlFor="reg-name">{t('auth.fullName')}</Label>
          <Input id="reg-name" placeholder="e.g. Ramesh Reddy" {...form.register('full_name')} />
          {form.formState.errors.full_name && (
            <p className="mt-1 text-xs text-red-600">{form.formState.errors.full_name.message}</p>
          )}
        </div>

        <div>
          <Label htmlFor="reg-email">{t('auth.email')}</Label>
          <Input id="reg-email" type="email" placeholder="you@example.com" {...form.register('email')} />
          {form.formState.errors.email && (
            <p className="mt-1 text-xs text-red-600">{form.formState.errors.email.message}</p>
          )}
        </div>

        <div>
          <Label htmlFor="reg-pass">{t('auth.password')}</Label>
          <Input id="reg-pass" type="password" placeholder="At least 8 characters" {...form.register('password')} />
          {form.formState.errors.password && (
            <p className="mt-1 text-xs text-red-600">{form.formState.errors.password.message}</p>
          )}
        </div>

        <div className="grid gap-3 sm:grid-cols-2">
          <div>
            <Label htmlFor="reg-role">Account Role</Label>
            <Select id="reg-role" {...form.register('primary_role')}>
              <option value="farmer">Farmer</option>
              <option value="expert">Agricultural Expert</option>
              <option value="service_provider">Service Provider / Seller</option>
            </Select>
          </div>
          <div>
            <Label htmlFor="reg-lang">Preferred Language</Label>
            <Select id="reg-lang" {...form.register('preferred_language')}>
              {SUPPORTED_LANGUAGES.map((l) => (
                <option key={l.code} value={l.code}>
                  {l.nativeLabel} ({l.label})
                </option>
              ))}
            </Select>
          </div>
        </div>

        <div className="grid gap-3 sm:grid-cols-2">
          <div>
            <Label htmlFor="reg-state">State</Label>
            <Select
              id="reg-state"
              {...form.register('state', {
                onChange: (e) => {
                  const first = INDIAN_STATES[e.target.value]?.[0] || '';
                  form.setValue('district', first);
                },
              })}
            >
              {Object.keys(INDIAN_STATES).map((st) => (
                <option key={st} value={st}>{st}</option>
              ))}
            </Select>
          </div>
          <div>
            <Label htmlFor="reg-district">District</Label>
            <Select id="reg-district" {...form.register('district')}>
              {districts.map((d) => (
                <option key={d} value={d}>{d}</option>
              ))}
            </Select>
          </div>
        </div>

        <Button type="submit" className="mt-2 w-full" size="lg" loading={submitting}>
          Create Account
        </Button>

        <p className="pt-2 text-center text-xs text-[#4A5D52]">
          Already have an account?{' '}
          <Link to="/login" className="font-bold text-[#15803D] hover:underline">
            {t('nav.signIn')}
          </Link>
        </p>
      </form>
    </AuthLayout>
  );
}

export function ForgotPasswordPage() {
  const [sent, setSent] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const form = useForm<z.infer<typeof forgotSchema>>({
    resolver: zodResolver(forgotSchema),
  });

  const onSubmit = async (values: z.infer<typeof forgotSchema>) => {
    setSubmitting(true);
    const { error } = await supabase.auth.resetPasswordForEmail(values.email.trim(), {
      redirectTo: `${window.location.origin}/login`,
    });
    setSubmitting(false);
    if (error) {
      toast.error(error.message);
      return;
    }
    setSent(true);
  };

  return (
    <AuthLayout
      title="Reset your password"
      subtitle="We will email you a secure password recovery link."
    >
      {sent ? (
        <div className="space-y-4 text-center">
          <CheckCircle2 className="mx-auto h-10 w-10 text-[#16A34A]" />
          <p className="text-sm text-[#4A5D52]">
            If an account matches that email, a password reset link has been sent.
          </p>
          <Link to="/login" className="block">
            <Button variant="outline" className="w-full">Back to Sign In</Button>
          </Link>
        </div>
      ) : (
        <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
          <div>
            <Label htmlFor="forgot-email">Email address</Label>
            <Input id="forgot-email" type="email" placeholder="farmer@example.com" {...form.register('email')} />
            {form.formState.errors.email && (
              <p className="mt-1 text-xs text-red-600">{form.formState.errors.email.message}</p>
            )}
          </div>
          <Button type="submit" className="w-full" size="lg" loading={submitting}>
            Send Reset Link
          </Button>
          <Link to="/login" className="block text-center text-xs font-semibold text-[#15803D] hover:underline">
            Back to Sign In
          </Link>
        </form>
      )}
    </AuthLayout>
  );
}
