import { useState, useEffect } from 'react';

// Same BASE_URL pattern as api.ts — empty in dev (Vite proxy), set VITE_API_URL for prod
const BASE_URL = import.meta.env.VITE_API_URL || '';
const MAX_ENTRIES = 100;
const SSE_RECONNECT_MS = 3000;

export interface RFIDLogEntry {
  id: number;
  rfid: string;
  status: 0 | 1;       // 0 = Allow (green), 1 = Alarm (red)
  created_at: string;
  item_code: string;
  title: string;
}

interface UseRFIDStreamResult {
  entries: RFIDLogEntry[];
  connected: boolean;
  loading: boolean;
  error: string | null;
}

export function useRFIDStream(): UseRFIDStreamResult {
  const [entries, setEntries] = useState<RFIDLogEntry[]>([]);
  const [connected, setConnected] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Seed table with historical data from REST
  useEffect(() => {
    let cancelled = false;

    fetch(`${BASE_URL}/rfid/logs`)
      .then((res) => {
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        return res.json() as Promise<{ data: RFIDLogEntry[] }>;
      })
      .then((json) => {
        if (!cancelled) setEntries((json.data ?? []).slice(0, MAX_ENTRIES));
      })
      .catch((err) => {
        if (!cancelled) setError(err instanceof Error ? err.message : String(err));
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => { cancelled = true; };
  }, []);

  // SSE lifecycle: connect → receive → reconnect on error → cleanup on unmount
  useEffect(() => {
    let shouldReconnect = true;
    let es: EventSource | null = null;
    let reconnectTimer: ReturnType<typeof setTimeout>;

    function connect() {
      es = new EventSource(`${BASE_URL}/rfid/logs/stream`);

      es.onopen = () => setConnected(true);

      es.onmessage = (event) => {
        try {
          const entry = JSON.parse(event.data) as RFIDLogEntry;
          setEntries((prev) => [entry, ...prev].slice(0, MAX_ENTRIES));
        } catch {
          // malformed SSE payload — skip silently
        }
      };

      es.onerror = () => {
        setConnected(false);
        es?.close();
        es = null;
        if (shouldReconnect) {
          reconnectTimer = setTimeout(connect, SSE_RECONNECT_MS);
        }
      };
    }

    connect();

    return () => {
      shouldReconnect = false;
      clearTimeout(reconnectTimer);
      es?.close();
    };
  }, []);

  return { entries, connected, loading, error };
}
