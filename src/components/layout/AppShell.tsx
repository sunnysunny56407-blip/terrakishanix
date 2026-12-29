import React, { useEffect, useState } from 'react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import {
  Bell, BookOpen, Bot, CalendarHeart, CloudSun, Download, Globe, Home,
  Info, Landmark, LogOut, Menu, Package, ShieldCheck, ShoppingBag,
  Sprout, ScanLine, Store, Tractor, TrendingUp, User, Users, X,
} from 'lucide-react';
import { useQuery } from '@tanstack/react-query';
import { TerraLogo } from '@/components/brand/TerraLogo';
import { OfflineBanner } from '@/components/ui/states';
import { useAuth } from '@/context/AuthContext';
import { SUPPORTED_LANGUAGES, useI18n } from '@/lib/i18n';
import { supabase } from '@/lib/supabase';
import { cn, BRAND } from '@/lib/utils';

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>;
}

export function AppShell({ children }: { children: React.ReactNode }) {
  const { user, profile, isAdmin, signOut } = useAuth();
  const { language, setLanguage, t } = useI18n();
  const navigate = useNavigate();
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [installPrompt, setInstallPrompt] = useState<BeforeInstallPromptEvent | null>(null);

  useEffect(() => {
    const handler = (e: Event) => {
      e.preventDefault();
      setInstallPrompt(e as BeforeInstallPromptEvent);
    };
    window.addEventListener('beforeinstallprompt', handler);
    return () => window.removeEventListener('beforeinstallprompt', handler);
  }, []);

  const { data: unreadCount = 0 } = useQuery({
    queryKey: ['unread-notifications-count', user?.id],
    enabled: Boolean(user?.id),
    refetchInterval: 45_000,
    queryFn: async () => {
      const { count } = await supabase
        .from('notifications')
        .select('id', { count: 'exact', head: true })
        .eq('user_id', user!.id)
        .eq('is_read', false);
      return count ?? 0;
    },
  });

  const primaryNav = [
    { to: '/dashboard', label: t('nav.home'), icon: Home },
    { to: '/farms', label: t('nav.myFarm'), icon: Sprout },
    { to: '/crop-scan', label: t('nav.cropScan'), icon: ScanLine },
    { to: '/ai-saathi', label: t('nav.aiSaathi'), icon: Bot },
    { to: '/profile', label: t('nav.profile'), icon: User },
  ];

  const companionNav = [
    { to: '/journey', label: t('nav.journey'), icon: CalendarHeart },
    { to: '/experts', label: t('nav.experts'), icon: Users },
    { to: '/weather', label: t('nav.weather'), icon: CloudSun },
    { to: '/diary', label: t('nav.diary'), icon: BookOpen },
    { to: '/schemes', label: t('nav.schemes'), icon: Landmark },
  ];

  const ecosystemNav = [
    { to: '/mandi', label: t('nav.mandi'), icon: TrendingUp },
    { to: '/marketplace', label: t('nav.marketplace'), icon: Store },
    { to: '/equipment', label: t('nav.equipment'), icon: Tractor },
    { to: '/store', label: t('nav.store'), icon: ShoppingBag },
    { to: '/about', label: t('nav.about'), icon: Info },
  ];

  const handleInstall = async () => {
    if (!installPrompt) return;
    await installPrompt.prompt();
    setInstallPrompt(null);
  };

  const handleSignOut = async () => {
    await signOut();
    navigate('/');
  };

  const SidebarContent = ({ onNavigate }: { onNavigate?: () => void }) => (
    <div className="flex h-full flex-col bg-[#0D3B26] text-emerald-50">
      <div className="flex items-center justify-between border-b border-white/10 px-5 py-4">
        <Link to="/dashboard" onClick={onNavigate}>
          <TerraLogo size="sm" theme="dark" showTagline />
        </Link>
        {onNavigate && (
          <button
            onClick={onNavigate}
            className="rounded-lg p-1.5 text-emerald-200 hover:bg-white/10 lg:hidden"
            aria-label="Close navigation menu"
          >
            <X className="h-5 w-5" />
          </button>
        )}
      </div>

      <div className="flex-1 space-y-5 overflow-y-auto px-3 py-4">
        <div>
          <p className="mb-1.5 px-3 text-[10px] font-bold uppercase tracking-widest text-emerald-300/70">
            Core Platform
          </p>
          <nav className="space-y-0.5">
            {primaryNav.map((item) => (
              <NavLink
                key={item.to}
                to={item.to}
                onClick={onNavigate}
                className={({ isActive }) =>
                  cn(
                    'flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition-colors',
                    isActive
                      ? 'bg-[#16A34A] text-white shadow-sm'
                      : 'text-emerald-100/85 hover:bg-white/10 hover:text-white'
                  )
                }
              >
                <item.icon className="h-4.5 w-4.5 shrink-0" />
                <span>{item.label}</span>
              </NavLink>
            ))}
          </nav>
        </div>

        <div>
          <p className="mb-1.5 px-3 text-[10px] font-bold uppercase tracking-widest text-emerald-300/70">
            Intelligence & Help
          </p>
          <nav className="space-y-0.5">
            {companionNav.map((item) => (
              <NavLink
                key={item.to}
                to={item.to}
                onClick={onNavigate}
                className={({ isActive }) =>
                  cn(
                    'flex items-center gap-3 rounded-xl px-3 py-2 text-sm font-medium transition-colors',
                    isActive
                      ? 'bg-white/15 text-white font-semibold'
                      : 'text-emerald-100/80 hover:bg-white/10 hover:text-white'
                  )
                }
              >
                <item.icon className="h-4 w-4 shrink-0" />
                <span>{item.label}</span>
              </NavLink>
            ))}
          </nav>
        </div>

        <div>
          <p className="mb-1.5 px-3 text-[10px] font-bold uppercase tracking-widest text-emerald-300/70">
            Ecosystem
          </p>
          <nav className="space-y-0.5">
            {ecosystemNav.map((item) => (
              <NavLink
                key={item.to}
                to={item.to}
                onClick={onNavigate}
                className={({ isActive }) =>
                  cn(
                    'flex items-center gap-3 rounded-xl px-3 py-2 text-sm font-medium transition-colors',
                    isActive
                      ? 'bg-white/15 text-white font-semibold'
                      : 'text-emerald-100/80 hover:bg-white/10 hover:text-white'
                  )
                }
              >
                <item.icon className="h-4 w-4 shrink-0" />
                <span>{item.label}</span>
              </NavLink>
            ))}
          </nav>
        </div>

        <div className="border-t border-white/10 pt-4">
          <NavLink
            to="/admin"
            onClick={onNavigate}
            className={({ isActive }) =>
              cn(
                'flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-bold transition-colors',
                isActive
                  ? 'bg-[#EAB308] text-[#132018]'
                  : 'bg-amber-400/15 text-amber-200 hover:bg-amber-400/25'
              )
            }
          >
            <ShieldCheck className="h-4.5 w-4.5 shrink-0" />
            <span>{t('nav.admin')}</span>
          </NavLink>
        </div>
      </div>

      <div className="border-t border-white/10 p-3 space-y-2">
        {installPrompt && (
          <button
            onClick={handleInstall}
            className="flex w-full items-center justify-center gap-2 rounded-xl bg-[#EAB308] px-3 py-2 text-xs font-bold text-[#132018] hover:bg-[#FACC15] transition cursor-pointer"
          >
            <Download className="h-3.5 w-3.5" /> Install TerraKisanix App
          </button>
        )}
        <div className="flex items-center justify-between gap-2 rounded-xl bg-white/8 px-3 py-2">
          <div className="min-w-0">
            <p className="truncate text-xs font-bold text-white">
              {profile?.full_name || user?.email?.split('@')[0] || 'TerraKisanix Explorer'}
            </p>
            <p className="truncate text-[10px] capitalize text-emerald-200/80">
              {profile?.primary_role?.replace('_', ' ') || 'Open preview mode'}
              {profile?.district ? ` · ${profile.district}` : ''}
            </p>
          </div>
        </div>
        <p className="px-2 text-center text-[10px] text-emerald-200/50">
          Founder: {BRAND.founder}
        </p>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-[#F6F9F6]">
      <OfflineBanner />

      {/* Desktop Sidebar */}
      <aside className="fixed inset-y-0 left-0 z-30 hidden w-64 lg:block">
        <SidebarContent />
      </aside>

      {/* Mobile Drawer */}
      {drawerOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div
            className="fixed inset-0 bg-[#072216]/60 backdrop-blur-xs"
            onClick={() => setDrawerOpen(false)}
          />
          <div className="relative z-10 h-full w-72 max-w-[85vw] shadow-2xl">
            <SidebarContent onNavigate={() => setDrawerOpen(false)} />
          </div>
        </div>
      )}

      {/* Main Column */}
      <div className="lg:pl-64">
        {/* Top Utility Header */}
        <header className="sticky top-0 z-20 flex h-16 items-center justify-between border-b border-[#DCE6DE] bg-white/90 px-4 backdrop-blur-md lg:px-8">
          <div className="flex items-center gap-3">
            <button
              onClick={() => setDrawerOpen(true)}
              className="rounded-xl border border-[#DCE6DE] bg-white p-2 text-[#0D3B26] hover:bg-[#EEF4EF] lg:hidden cursor-pointer"
              aria-label="Open menu"
            >
              <Menu className="h-5 w-5" />
            </button>
            <Link to="/dashboard" className="lg:hidden">
              <TerraLogo size="sm" />
            </Link>
            <div className="hidden items-center gap-2 text-xs font-medium text-[#4A5D52] lg:flex">
              <span className="inline-flex h-2 w-2 rounded-full bg-[#22C55E]" />
              <span>{t('brand.tagline')}</span>
              {profile?.district && (
                <span className="rounded-full bg-[#EEF4EF] px-2.5 py-0.5 text-[11px] font-semibold text-[#0D3B26]">
                  {profile.district}{profile.state ? `, ${profile.state}` : ''}
                </span>
              )}
            </div>
          </div>

          <div className="flex items-center gap-2">
            {/* Language Switcher */}
            <div className="inline-flex items-center gap-1 rounded-xl border border-[#DCE6DE] bg-[#F6F9F6] p-0.5">
              <Globe className="ml-1.5 hidden h-3.5 w-3.5 text-[#4A5D52] sm:block" />
              {SUPPORTED_LANGUAGES.map((lang) => (
                <button
                  key={lang.code}
                  onClick={() => setLanguage(lang.code)}
                  className={cn(
                    'rounded-lg px-2 py-1 text-[11px] font-bold transition cursor-pointer',
                    language === lang.code
                      ? 'bg-[#0D3B26] text-white shadow-xs'
                      : 'text-[#4A5D52] hover:text-[#0D3B26]'
                  )}
                >
                  {lang.code === 'en' ? 'EN' : lang.code === 'te' ? 'తె' : 'हि'}
                </button>
              ))}
            </div>

            {installPrompt && (
              <button
                onClick={handleInstall}
                className="hidden items-center gap-1.5 rounded-xl bg-[#FEF9C3] border border-[#EAB308]/40 px-3 py-1.5 text-xs font-bold text-[#713F12] sm:inline-flex cursor-pointer"
              >
                <Download className="h-3.5 w-3.5" /> Install
              </button>
            )}

            <Link
              to="/notifications"
              className="relative flex h-9.5 w-9.5 items-center justify-center rounded-xl border border-[#DCE6DE] bg-white text-[#0D3B26] hover:bg-[#EEF4EF]"
              aria-label={t('nav.notifications')}
            >
              <Bell className="h-4.5 w-4.5" />
              {unreadCount > 0 && (
                <span className="absolute -right-1 -top-1 flex h-4.5 min-w-4.5 items-center justify-center rounded-full bg-red-600 px-1 text-[10px] font-bold text-white">
                  {unreadCount > 9 ? '9+' : unreadCount}
                </span>
              )}
            </Link>

            <Link
              to="/admin"
              className="hidden rounded-xl bg-amber-100 px-2.5 py-1.5 text-xs font-bold text-amber-900 hover:bg-amber-200 sm:inline-flex items-center gap-1"
            >
              <ShieldCheck className="h-3.5 w-3.5" /> Admin
            </Link>

            <Link
              to="/store"
              className="hidden h-9.5 w-9.5 items-center justify-center rounded-xl border border-[#DCE6DE] bg-white text-[#0D3B26] hover:bg-[#EEF4EF] sm:flex"
              title={t('nav.store')}
            >
              <Package className="h-4.5 w-4.5" />
            </Link>
          </div>
        </header>

        {/* Main View */}
        <main className="mx-auto max-w-7xl px-4 py-6 pb-mobile-nav sm:px-6 lg:px-8">
          {children}
        </main>
      </div>

      {/* Mobile Bottom Navigation — exact 5 primary items */}
      <nav
        className="fixed inset-x-0 bottom-0 z-30 border-t border-[#DCE6DE] bg-white/95 backdrop-blur-md safe-bottom lg:hidden"
        aria-label="Mobile navigation"
      >
        <div className="mx-auto grid max-w-lg grid-cols-5 px-1 pt-1.5">
          {primaryNav.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              className={({ isActive }) =>
                cn(
                  'flex flex-col items-center justify-center gap-0.5 rounded-xl py-1.5 text-[10px] font-semibold transition-colors',
                  isActive ? 'text-[#0D3B26]' : 'text-[#6C7F73]'
                )
              }
            >
              {({ isActive }) => (
                <>
                  <span
                    className={cn(
                      'flex h-8 w-12 items-center justify-center rounded-full transition-colors',
                      item.to === '/crop-scan'
                        ? isActive
                          ? 'bg-[#0D3B26] text-white shadow-sm'
                          : 'bg-emerald-100 text-[#15803D]'
                        : isActive
                        ? 'bg-emerald-100 text-[#0D3B26]'
                        : 'text-[#6C7F73]'
                    )}
                  >
                    <item.icon className="h-4.5 w-4.5" />
                  </span>
                  <span className="truncate">{item.label}</span>
                </>
              )}
            </NavLink>
          ))}
        </div>
      </nav>
    </div>
  );
}
