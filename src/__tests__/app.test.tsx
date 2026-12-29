import { describe, expect, it } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { BRAND, daysSince, formatINR, weatherCodeLabel } from '@/lib/utils';
import { I18nProvider, useI18n } from '@/lib/i18n';
import { LandingPage } from '@/pages/LandingPage';

describe('TerraKisanix Brand Identity & Utils', () => {
  it('credits the Founder and Co-Founders accurately', () => {
    expect(BRAND.name).toBe('TerraKisanix');
    expect(BRAND.founder).toBe('D. Harshavardhan');
    expect(BRAND.coFounders).toEqual(['Mohit Agarwal', 'K. Vignesh']);
  });

  it('formats INR currency properly', () => {
    expect(formatINR(2500)).toBe('₹2,500');
    expect(formatINR(0)).toBe('₹0');
    expect(formatINR(null)).toBe('₹0');
  });

  it('maps WMO weather codes honestly', () => {
    expect(weatherCodeLabel(0)).toBe('Clear sky');
    expect(weatherCodeLabel(63)).toBe('Rain');
    expect(weatherCodeLabel(95)).toBe('Thunderstorm');
    expect(weatherCodeLabel(null)).toBe('Unknown');
  });

  it('calculates days since sowing safely', () => {
    const tenDaysAgo = new Date(Date.now() - 10 * 24 * 60 * 60 * 1000).toISOString();
    expect(daysSince(tenDaysAgo)).toBe(10);
    expect(daysSince(null)).toBeNull();
  });
});

function LanguageProbe() {
  const { language, setLanguage, t } = useI18n();
  return (
    <div>
      <span data-testid="lang">{language}</span>
      <span data-testid="home">{t('nav.home')}</span>
      <button onClick={() => setLanguage('te')}>TE</button>
      <button onClick={() => setLanguage('hi')}>HI</button>
    </div>
  );
}

describe('Multilingual i18n (EN / TE / HI)', () => {
  it('switches between English, Telugu, and Hindi', () => {
    render(
      <I18nProvider>
        <LanguageProbe />
      </I18nProvider>
    );
    expect(screen.getByTestId('home')).toHaveTextContent('Home');
    fireEvent.click(screen.getByText('TE'));
    expect(screen.getByTestId('lang')).toHaveTextContent('te');
    expect(screen.getByTestId('home')).toHaveTextContent('హోమ్');
    fireEvent.click(screen.getByText('HI'));
    expect(screen.getByTestId('lang')).toHaveTextContent('hi');
    expect(screen.getByTestId('home')).toHaveTextContent('होम');
  });
});

describe('Landing Page', () => {
  it('renders tagline, founder, and co-founders', () => {
    render(
      <MemoryRouter>
        <I18nProvider>
          <LandingPage />
        </I18nProvider>
      </MemoryRouter>
    );
    expect(screen.getAllByText(/Intelligence Rooted/i).length).toBeGreaterThan(0);
    expect(screen.getAllByText(/D\. Harshavardhan/i).length).toBeGreaterThan(0);
    expect(screen.getAllByText(/Mohit Agarwal/i).length).toBeGreaterThan(0);
    expect(screen.getAllByText(/K\. Vignesh/i).length).toBeGreaterThan(0);
  });
});
