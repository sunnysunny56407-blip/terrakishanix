import { createClient } from '@supabase/supabase-js';

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL as string | undefined;
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined;

export const isSupabaseConfigured = Boolean(
  supabaseUrl && supabaseAnonKey && supabaseUrl.startsWith('http')
);

export const supabase = createClient(
  supabaseUrl || 'https://placeholder.supabase.co',
  supabaseAnonKey || 'placeholder-key',
  {
    auth: {
      persistSession: true,
      autoRefreshToken: true,
      detectSessionInUrl: true,
    },
  }
);

/**
 * Generates a short-lived signed URL for files inside private Supabase Storage buckets.
 */
export async function getSignedStorageUrl(
  bucket: 'crop-scans' | 'diary-attachments' | 'expert-credentials',
  path: string | null | undefined,
  expiresInSeconds = 3600
): Promise<string | null> {
  if (!path) return null;
  if (path.startsWith('http://') || path.startsWith('https://')) return path;
  const { data, error } = await supabase.storage.from(bucket).createSignedUrl(path, expiresInSeconds);
  if (error || !data?.signedUrl) return null;
  return data.signedUrl;
}

/**
 * Invokes a Supabase Edge Function with the current authenticated user's session token.
 */
export async function callEdgeFunction<T = unknown>(
  functionName: 'ai-saathi' | 'crop-scan' | 'knowledge-ingest' | 'weather-proxy' | 'agri-checkout',
  body: Record<string, unknown>
): Promise<{ data: T | null; error: string | null; status: number }> {
  const { data: sessionData } = await supabase.auth.getSession();
  const token = sessionData?.session?.access_token;
  if (!token) {
    return {
      data: null,
      error: 'Account login is temporarily turned off. Re-enable authentication later to call live backend AI and weather functions.',
      status: 401,
    };
  }

  try {
    const res = await fetch(`${supabaseUrl}/functions/v1/${functionName}`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
        apikey: supabaseAnonKey || '',
      },
      body: JSON.stringify(body),
    });

    const json = await res.json().catch(() => ({}));
    if (!res.ok) {
      return {
        data: json as T,
        error: json?.error || json?.message || `Service returned status ${res.status}`,
        status: res.status,
      };
    }
    return { data: json as T, error: null, status: res.status };
  } catch (err) {
    return {
      data: null,
      error: err instanceof Error ? err.message : 'Network error. Please check your internet connection.',
      status: 0,
    };
  }
}
