import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export function formatINR(amount: number | string | null | undefined): string {
  const num = Number(amount ?? 0);
  if (!Number.isFinite(num)) return '₹0';
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: num % 1 === 0 ? 0 : 2,
  }).format(num);
}

export function formatDate(dateStr: string | null | undefined): string {
  if (!dateStr) return '—';
  const d = new Date(dateStr);
  if (Number.isNaN(d.getTime())) return dateStr;
  return new Intl.DateTimeFormat('en-IN', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  }).format(d);
}

export function formatDateTime(dateStr: string | null | undefined): string {
  if (!dateStr) return '—';
  const d = new Date(dateStr);
  if (Number.isNaN(d.getTime())) return dateStr;
  return new Intl.DateTimeFormat('en-IN', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  }).format(d);
}

export function daysSince(dateStr: string | null | undefined): number | null {
  if (!dateStr) return null;
  const d = new Date(dateStr);
  if (Number.isNaN(d.getTime())) return null;
  const diff = Date.now() - d.getTime();
  return Math.max(0, Math.floor(diff / (1000 * 60 * 60 * 24)));
}

export function weatherCodeLabel(code: number | null | undefined): string {
  if (code == null) return 'Unknown';
  if (code === 0) return 'Clear sky';
  if (code <= 3) return 'Partly cloudy';
  if (code <= 48) return 'Fog / Mist';
  if (code <= 57) return 'Drizzle';
  if (code <= 67) return 'Rain';
  if (code <= 77) return 'Snow / Hail';
  if (code <= 82) return 'Rain showers';
  if (code <= 99) return 'Thunderstorm';
  return 'Variable conditions';
}

/**
 * Compress an uploaded image client-side for low-bandwidth rural mobile uploads.
 */
export async function compressImageFile(file: File, maxWidth = 1280, quality = 0.82): Promise<File> {
  if (!file.type.startsWith('image/')) return file;
  return new Promise((resolve) => {
    const img = new Image();
    const objectUrl = URL.createObjectURL(file);
    img.onload = () => {
      URL.revokeObjectURL(objectUrl);
      const scale = Math.min(1, maxWidth / img.width);
      const width = Math.max(1, Math.round(img.width * scale));
      const height = Math.max(1, Math.round(img.height * scale));
      const canvas = document.createElement('canvas');
      canvas.width = width;
      canvas.height = height;
      const ctx = canvas.getContext('2d');
      if (!ctx) return resolve(file);
      ctx.drawImage(img, 0, 0, width, height);
      canvas.toBlob(
        (blob) => {
          if (!blob || blob.size >= file.size) return resolve(file);
          const cleanName = file.name.replace(/\.[^.]+$/, '') + '.jpg';
          resolve(new File([blob], cleanName, { type: 'image/jpeg' }));
        },
        'image/jpeg',
        quality
      );
    };
    img.onerror = () => {
      URL.revokeObjectURL(objectUrl);
      resolve(file);
    };
    img.src = objectUrl;
  });
}

export const BRAND = {
  name: 'TerraKisanix',
  tagline: 'Intelligence Rooted in Agriculture.',
  founder: 'D. Harshavardhan',
  coFounders: ['Mohit Agarwal', 'K. Vignesh'],
  validationRegions: ['Telangana', 'Andhra Pradesh'],
};

export const INDIAN_STATES: Record<string, string[]> = {
  Telangana: [
    'Hyderabad', 'Warangal', 'Khammam', 'Nalgonda', 'Karimnagar', 'Nizamabad',
    'Mahabubnagar', 'Adilabad', 'Medak', 'Rangareddy', 'Siddipet', 'Suryapet',
    'Nirmal', 'Mancherial', 'Kamareddy', 'Sangareddy', 'Hanamkonda', 'Jagitial',
    'Bhadradri Kothagudem', 'Nagarkurnool', 'Wanaparthy', 'Yadadri Bhuvanagiri',
  ],
  'Andhra Pradesh': [
    'Guntur', 'Krishna', 'NTR (Vijayawada)', 'Visakhapatnam', 'East Godavari',
    'West Godavari', 'Kurnool', 'Anantapur', 'Kadapa (YSR)', 'Chittoor',
    'Tirupati', 'Nellore (SPSR)', 'Prakasam', 'Srikakulam', 'Vizianagaram',
    'Eluru', 'Kakinada', 'Palnadu', 'Bapatla', 'Nandyal', 'Sri Sathya Sai',
  ],
  Maharashtra: ['Pune', 'Nashik', 'Nagpur', 'Aurangabad', 'Solapur', 'Kolhapur', 'Amravati', 'Jalgaon'],
  Karnataka: ['Bengaluru Rural', 'Mysuru', 'Belagavi', 'Dharwad', 'Raichur', 'Ballari', 'Mandya', 'Shivamogga'],
  'Tamil Nadu': ['Coimbatore', 'Thanjavur', 'Madurai', 'Erode', 'Salem', 'Tiruchirappalli', 'Vellore'],
  'Madhya Pradesh': ['Indore', 'Bhopal', 'Ujjain', 'Jabalpur', 'Sehore', 'Dewas', 'Hoshangabad'],
  Punjab: ['Ludhiana', 'Amritsar', 'Patiala', 'Jalandhar', 'Bathinda', 'Sangrur'],
  Haryana: ['Karnal', 'Hisar', 'Rohtak', 'Ambala', 'Kurukshetra', 'Sirsa'],
  'Uttar Pradesh': ['Lucknow', 'Varanasi', 'Kanpur', 'Meerut', 'Agra', 'Gorakhpur', 'Prayagraj'],
  Gujarat: ['Ahmedabad', 'Rajkot', 'Surat', 'Anand', 'Vadodara', 'Junagadh'],
  Rajasthan: ['Jaipur', 'Kota', 'Udaipur', 'Jodhpur', 'Bikaner', 'Alwar'],
  Odisha: ['Cuttack', 'Khordha', 'Ganjam', 'Sambalpur', 'Puri', 'Balasore'],
  'West Bengal': ['Purba Bardhaman', 'Hooghly', 'Nadia', 'Murshidabad', 'Bankura'],
  Bihar: ['Patna', 'Muzaffarpur', 'Gaya', 'Bhagalpur', 'Purnia'],
  Kerala: ['Thrissur', 'Palakkad', 'Ernakulam', 'Wayanad', 'Kottayam'],
};

export const GROWTH_STAGES = [
  'Land Preparation',
  'Sowing / Transplanting',
  'Germination',
  'Seedling',
  'Vegetative',
  'Tillering / Branching',
  'Flowering',
  'Fruiting / Grain Filling',
  'Maturity',
  'Harvesting',
  'Post-Harvest',
];

export const SOIL_TYPES = [
  'Black Cotton (Regur)',
  'Red Sandy Loam',
  'Alluvial',
  'Clay Loam',
  'Sandy Loam',
  'Laterite',
  'Loamy',
  'Not sure yet',
];

export const IRRIGATION_TYPES = [
  'Rainfed',
  'Drip Irrigation',
  'Sprinkler',
  'Canal',
  'Borewell',
  'Open Well',
  'Tank / Pond',
];
