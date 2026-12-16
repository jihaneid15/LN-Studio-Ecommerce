import { createClient } from '@supabase/supabase-js';
import { adminSessionOptions } from '../admin/session.js';

const url = import.meta.env.VITE_SUPABASE_URL?.trim();
const key = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY?.trim();

function projectOrigin(value) {
  if (!value) return null;
  try {
    const parsed = new URL(value);
    if (parsed.protocol !== 'https:' || parsed.username || parsed.password ||
        parsed.pathname !== '/' || parsed.search || parsed.hash) return null;
    return parsed.origin;
  } catch {
    return null;
  }
}

const origin = projectOrigin(url);
const configured = origin && /^sb_publishable_[A-Za-z0-9_-]+$/.test(key ?? '');

// This session belongs only to the admin tab. Storefront requests stay anonymous.
export function createAdminClient() {
  if (!configured) return null;
  try {
    return createClient(origin, key, {
      auth: adminSessionOptions(new URL(origin).hostname, window.sessionStorage, crypto.randomUUID()),
      global: {
        fetch: (url, options) => fetch(url, {
          ...options,
          signal: AbortSignal.any([options?.signal, AbortSignal.timeout(15000)].filter(Boolean)),
        }),
      },
    });
  } catch {
    return null;
  }
}

export const supabase = configured
  ? createClient(origin, key, {
      auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false },
    })
  : null;

// The OpenAPI root rejects publishable keys. HEAD checks the actual catalog
// permission even when the table is empty, without fetching any product data.
export async function verifySupabaseConnection() {
  if (!supabase) return { ok: false, reason: 'Missing or invalid project URL or publishable key' };

  try {
    const { status, error } = await supabase.from('products')
      .select('id', { head: true }).limit(1).abortSignal(AbortSignal.timeout(10000));
    return { ok: !error && status >= 200 && status < 300, status };
  } catch {
    return { ok: false, reason: 'Data API request failed or timed out' };
  }
}
