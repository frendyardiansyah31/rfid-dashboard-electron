import { useEffect, useState, useCallback, useRef } from 'react';
import type { DashboardItem } from '../lib/api';
import { logger } from '../lib/logger';
import { fetchWithDebug } from '../lib/fetchWithDebug';

const WS_URL = 'ws://localhost:8080/ws';
const API_URL = 'https://catalogue.uiii.ac.id/?p=api/gate/history';

// Bentuk raw yang dikirim WebSocket / REST (sesuaikan jika server berbeda)
interface RawEntry {
  id?: string | number;
  date: string;
  item_code: string;
  label_code: string;
  title: string;
  status_label: 'Permitted' | 'Not Permitted';
}

function mapEntry(raw: RawEntry, fallbackId: string): DashboardItem {
  return {
    id: raw.id != null ? String(raw.id) : fallbackId,
    date: raw.date.replace(' ', 'T'),
    itemCode: raw.item_code,
    labelCode: raw.label_code,
    title: raw.title,
    status: raw.status_label,
    imageName: null,
  };
}

interface UseRFIDRealtimeResult {
  entries: DashboardItem[];
  connected: boolean;
}

export function useRFIDRealtime(): UseRFIDRealtimeResult {
  const [entries, setEntries] = useState<DashboardItem[]>([]);
  const [connected, setConnected] = useState(false);

  // Ref agar cleanup selalu bisa akses instance WS terbaru
  const wsRef = useRef<WebSocket | null>(null);
  const reconnectTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const destroyedRef = useRef(false);

  const fetchInitial = useCallback(async () => {
    try {
      const res = await fetchWithDebug(API_URL);
      const records: RawEntry[] = (res as { data: { records: RawEntry[] } })?.data?.records;
      setEntries(records.map((r, i) => mapEntry(r, String(i))));
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err);
      console.error('[useRFIDRealtime] fetchInitial error:', err);
      void logger.error('[useRFIDRealtime] fetchInitial failed', {
        url: API_URL,
        errorType: err instanceof Error ? err.constructor.name : typeof err,
        message: msg,
        online: typeof navigator !== 'undefined' ? navigator.onLine : true,
        stack: err instanceof Error ? err.stack : undefined,
        timestamp: new Date().toISOString(),
      });
    }
  }, []);

  useEffect(() => {
    destroyedRef.current = false;
    fetchInitial();

    function connect() {
      if (destroyedRef.current) return;

      const ws = new WebSocket(WS_URL);
      wsRef.current = ws;

      ws.onopen = () => {
        console.debug('[useRFIDRealtime] WS connected');
        setConnected(true);
      };

      ws.onmessage = (event: MessageEvent<string>) => {
        try {
          const raw: RawEntry = JSON.parse(event.data);
          const entry = mapEntry(raw, String(Date.now()));
          setEntries((prev) => [entry, ...prev].slice(0, 100));
        } catch (err) {
          const msg = err instanceof Error ? err.message : String(err);
          console.error('[useRFIDRealtime] parse error:', err, event.data);
          void logger.error(`[useRFIDRealtime] WS parse error: ${msg} | raw: ${event.data}`);
        }
      };

      ws.onclose = () => {
        console.debug('[useRFIDRealtime] WS closed, reconnecting in 1s…');
        setConnected(false);
        if (!destroyedRef.current) {
          reconnectTimerRef.current = setTimeout(connect, 1000);
        }
      };

      ws.onerror = (e) => {
        console.error('[useRFIDRealtime] WS error:', e);
        void logger.error(`[useRFIDRealtime] WS error: ${WS_URL}`);
        ws.close(); // onclose akan handle reconnect
      };
    }

    connect();

    return () => {
      destroyedRef.current = true;
      if (reconnectTimerRef.current !== null) {
        clearTimeout(reconnectTimerRef.current);
      }
      wsRef.current?.close();
    };
  }, [fetchInitial]);

  return { entries, connected };
}
