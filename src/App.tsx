import React from 'react';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { Toaster } from 'sonner';
import { I18nProvider } from '@/lib/i18n';
import { AuthProvider } from '@/context/AuthContext';
import { AppErrorBoundary } from '@/components/ui/states';
import { AppShell } from '@/components/layout/AppShell';

import { LandingPage } from '@/pages/LandingPage';
import { OnboardingPage } from '@/pages/OnboardingPage';
import { DashboardPage } from '@/pages/DashboardPage';
import { MyFarmPage } from '@/pages/MyFarmPage';
import { AiSaathiPage } from '@/pages/AiSaathiPage';
import { CropScanPage } from '@/pages/CropScanPage';
import { CropHealthJourneyPage } from '@/pages/CropHealthJourneyPage';
import { ExpertConnectPage } from '@/pages/ExpertConnectPage';
import { WeatherPage } from '@/pages/WeatherPage';
import { FarmDiaryPage } from '@/pages/FarmDiaryPage';
import { NotificationsPage } from '@/pages/NotificationsPage';
import { SchemesPage } from '@/pages/SchemesPage';
import { MandiPricesPage } from '@/pages/MandiPricesPage';
import { MarketplacePage } from '@/pages/MarketplacePage';
import { EquipmentRentalPage } from '@/pages/EquipmentRentalPage';
import { AgriStorePage } from '@/pages/AgriStorePage';
import { ProfilePage } from '@/pages/ProfilePage';
import { AboutPage } from '@/pages/AboutPage';
import { AdminDashboardPage } from '@/pages/AdminDashboardPage';

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 30_000,
      retry: 1,
      refetchOnWindowFocus: false,
    },
  },
});

function ShellRoute({ children }: { children: React.ReactNode }) {
  return <AppShell>{children}</AppShell>;
}

/**
 * NOTE: Login/Signup routes and ProtectedRoute guards are temporarily removed
 * so visitors can explore the full platform directly.
 * AuthPages.tsx and ProtectedRoute.tsx remain in the codebase to re-enable auth later.
 */
export function App() {
  return (
    <AppErrorBoundary>
      <QueryClientProvider client={queryClient}>
        <I18nProvider>
          <AuthProvider>
            <BrowserRouter>
              <Routes>
                {/* Public Landing & About */}
                <Route path="/" element={<LandingPage />} />
                <Route path="/about" element={<ShellRoute><AboutPage /></ShellRoute>} />

                {/* Guided Setup */}
                <Route path="/onboarding" element={<OnboardingPage />} />

                {/* Open Platform Routes (Auth temporarily removed) */}
                <Route path="/dashboard" element={<ShellRoute><DashboardPage /></ShellRoute>} />
                <Route path="/farms" element={<ShellRoute><MyFarmPage /></ShellRoute>} />
                <Route path="/crop-scan" element={<ShellRoute><CropScanPage /></ShellRoute>} />
                <Route path="/ai-saathi" element={<ShellRoute><AiSaathiPage /></ShellRoute>} />
                <Route path="/journey" element={<ShellRoute><CropHealthJourneyPage /></ShellRoute>} />
                <Route path="/experts" element={<ShellRoute><ExpertConnectPage /></ShellRoute>} />
                <Route path="/weather" element={<ShellRoute><WeatherPage /></ShellRoute>} />
                <Route path="/diary" element={<ShellRoute><FarmDiaryPage /></ShellRoute>} />
                <Route path="/notifications" element={<ShellRoute><NotificationsPage /></ShellRoute>} />
                <Route path="/schemes" element={<ShellRoute><SchemesPage /></ShellRoute>} />
                <Route path="/mandi" element={<ShellRoute><MandiPricesPage /></ShellRoute>} />
                <Route path="/marketplace" element={<ShellRoute><MarketplacePage /></ShellRoute>} />
                <Route path="/equipment" element={<ShellRoute><EquipmentRentalPage /></ShellRoute>} />
                <Route path="/store" element={<ShellRoute><AgriStorePage /></ShellRoute>} />
                <Route path="/profile" element={<ShellRoute><ProfilePage /></ShellRoute>} />
                <Route path="/admin" element={<ShellRoute><AdminDashboardPage /></ShellRoute>} />

                {/* Redirect legacy auth URLs directly into the app */}
                <Route path="/login" element={<Navigate to="/dashboard" replace />} />
                <Route path="/register" element={<Navigate to="/dashboard" replace />} />
                <Route path="/forgot-password" element={<Navigate to="/dashboard" replace />} />

                <Route path="*" element={<Navigate to="/" replace />} />
              </Routes>
            </BrowserRouter>
            <Toaster position="top-right" richColors closeButton />
          </AuthProvider>
        </I18nProvider>
      </QueryClientProvider>
    </AppErrorBoundary>
  );
}

export default App;
