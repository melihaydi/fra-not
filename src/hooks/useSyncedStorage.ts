import { useEffect, useRef, useState } from 'react';
import { supabase } from '../lib/supabaseClient';

const SYNC_DEBOUNCE_MS = 800;

/**
 * Same contract as useLocalStorage, but when `userId` is set it also
 * mirrors the value to the `kv_store` table in Supabase, so the same
 * account sees the same data on every device it logs into:
 *
 * - On login (userId goes from null -> a value), the cloud row for this
 *   key is fetched. If it exists, it overwrites whatever is in local
 *   state/localStorage (cloud is the source of truth for a logged-in
 *   account). If no cloud row exists yet (first login), the current
 *   local value is pushed up so the account has something to sync from.
 * - After that initial reconciliation, every change to the value is
 *   pushed to Supabase (debounced) in addition to localStorage, so it's
 *   available next time this account logs in anywhere else.
 * - With no userId (guest / logged out), this behaves exactly like
 *   useLocalStorage - fully local, nothing leaves the device.
 */
export function useSyncedStorage<T>(
  key: string,
  initialValue: T,
  userId: string | null
): [T, (value: T | ((val: T) => T)) => void] {
  const [storedValue, setStoredValue] = useState<T>(() => {
    try {
      const item = window.localStorage.getItem(key);
      return item ? JSON.parse(item) : initialValue;
    } catch (error) {
      console.error(`Error reading localStorage key "${key}":`, error);
      return initialValue;
    }
  });

  // Guards the push-effect so it doesn't fire (and clobber the cloud with
  // stale local data) before the initial pull for this userId has settled.
  const cloudReadyRef = useRef(false);
  const pushTimerRef = useRef<number | undefined>(undefined);
  const lastSyncedUserRef = useRef<string | null>(null);

  // Always keep localStorage as an offline cache, guest-mode store, and
  // instant-paint source for next app launch.
  useEffect(() => {
    try {
      window.localStorage.setItem(key, JSON.stringify(storedValue));
    } catch (error) {
      console.error(`Error setting localStorage key "${key}":`, error);
    }
  }, [key, storedValue]);

  // Reconcile with the cloud whenever the signed-in user changes.
  useEffect(() => {
    let cancelled = false;
    cloudReadyRef.current = false;

    if (!userId) {
      lastSyncedUserRef.current = null;
      return;
    }

    lastSyncedUserRef.current = userId;

    (async () => {
      const { data, error } = await supabase
        .from('kv_store')
        .select('value')
        .eq('user_id', userId)
        .eq('key', key)
        .maybeSingle();

      if (cancelled) return;

      if (!error && data) {
        setStoredValue(data.value as T);
      } else {
        // No cloud row yet for this account - seed it with what's local.
        await supabase.from('kv_store').upsert({
          user_id: userId,
          key,
          value: storedValue,
          updated_at: new Date().toISOString()
        });
      }

      if (!cancelled) cloudReadyRef.current = true;
    })();

    return () => {
      cancelled = true;
    };
    // storedValue intentionally excluded: this effect should only re-run
    // when the account changes, not on every edit.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key, userId]);

  // Push local edits up to the cloud (debounced) once the initial
  // reconciliation for this account has completed.
  useEffect(() => {
    if (!userId || !cloudReadyRef.current) return;

    window.clearTimeout(pushTimerRef.current);
    pushTimerRef.current = window.setTimeout(() => {
      supabase
        .from('kv_store')
        .upsert({
          user_id: userId,
          key,
          value: storedValue,
          updated_at: new Date().toISOString()
        })
        .then(({ error }) => {
          if (error) console.error(`Error syncing "${key}" to Supabase:`, error);
        });
    }, SYNC_DEBOUNCE_MS);

    return () => window.clearTimeout(pushTimerRef.current);
  }, [key, userId, storedValue]);

  return [storedValue, setStoredValue];
}
