import { useState, useEffect, useCallback } from 'react';
import { fetchItems, type DashboardItem } from '../lib/api';
import { logger } from '../lib/logger';

interface UseItemsResult {
  data: DashboardItem[];
  total: number;
  loading: boolean;
  error: string | null;
  refresh: () => void;
  lastFetchedAt: Date | null;
  isOnline: boolean;
}

export function useItems(): UseItemsResult {
  const [data, setData] = useState<DashboardItem[]>([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [lastFetchedAt, setLastFetchedAt] = useState<Date | null>(null);
  const [isOnline, setIsOnline] = useState(() => navigator.onLine);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetchItems();
      setData(res.data);
      setTotal(res.total);
      setLastFetchedAt(new Date());
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Terjadi kesalahan saat memuat data.';
      void logger.error('[useItems] Fetch failed', {
        errorType: err instanceof Error ? err.constructor.name : typeof err,
        message: msg,
        stack: err instanceof Error ? err.stack : undefined,
        online: typeof navigator !== 'undefined' ? navigator.onLine : true,
        timestamp: new Date().toISOString(),
      });
      setError(msg);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  // Auto-polling and online/offline recovery
  useEffect(() => {
    const interval = Number(import.meta.env.VITE_POLL_INTERVAL_MS) || 30_000;

    const timerId = setInterval(() => {
      if (navigator.onLine) load();
    }, interval);

    const handleOnline = () => { setIsOnline(true); load(); };
    const handleOffline = () => setIsOnline(false);

    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);

    return () => {
      clearInterval(timerId);
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
    };
  }, [load]);

  return { data, total, loading, error, refresh: load, lastFetchedAt, isOnline };
}
