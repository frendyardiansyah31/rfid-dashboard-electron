import { fetchWithDebug } from './fetchWithDebug';
import { logger } from './logger';

// Dev: '' → Vite proxy forwards /rfid/* to localhost:3000 server-side (no CORS)
// Prod: set VITE_API_URL=https://your-api-server.com in .env
const BASE_URL = import.meta.env.VITE_API_URL || '';

// Log API config once — visible in DevTools console on every page load
console.info('[api] BASE_URL:', BASE_URL || '(empty — using Vite proxy /rfid/*)');
console.info('[api] mode:', import.meta.env.MODE);

// ─── Public types (dipakai seluruh komponen) ──────────────────────────────────

export interface DashboardItem {
  id: string;
  date: string;           // ISO-compatible string
  itemCode: string;
  labelCode: string;
  title: string;
  status: 'Permitted' | 'Not Permitted';
  imageName: string | null; // filename dari SLiMS UIII, null jika tidak ada
}

export interface ItemsResponse {
  data: DashboardItem[];
  total: number;
}

// ─── Raw API types (snake_case dari server) ───────────────────────────────────

interface ApiRecord {
  id: number;
  rfid: string;           // hex RFID tag, e.g. "0038029C1301943003F7468B"
  status: 0 | 1;          // 0 = Not Permitted, 1 = Permitted
  created_at: string;     // ISO-8601 with timezone, e.g. "2026-05-17T07:47:40.401+07:00"
  item_code: string;
  title: string;
  image?: string | null;  // filename cover dari SLiMS UIII, opsional
}

interface ApiResponse {
  success: boolean;
  code: string;
  message: string;
  data: ApiRecord[];      // flat array — no pagination wrapper
  meta: {
    timestamp: string;
  };
}

// ─── Mock data ────────────────────────────────────────────────────────────────

const MOCK_ITEMS: DashboardItem[] = [
  { id: '1',  date: '2025-04-28T08:12:00', itemCode: 'ITM-001', labelCode: 'LBL-A01', title: 'Buku Perpustakaan: Pengantar Algoritma dan Struktur Data', status: 'Permitted',     imageName: 'WhatsApp_Image_2022-11-15_at_11.25.52_AM.jpeg.jpeg' },
  { id: '2',  date: '2025-04-28T09:05:00', itemCode: 'ITM-002', labelCode: 'LBL-A02', title: 'Laptop Dell Inspiron 15 — Aset IT Departemen Teknik',           status: 'Not Permitted', imageName: null },
  { id: '3',  date: '2025-04-27T14:30:00', itemCode: 'ITM-003', labelCode: 'LBL-B01', title: 'Kamera DSLR Canon EOS 90D',                                      status: 'Permitted',     imageName: null },
  { id: '4',  date: '2025-04-27T11:00:00', itemCode: 'ITM-004', labelCode: 'LBL-B02', title: 'Proyektor Epson EB-X41 untuk Ruang Rapat A',                      status: 'Not Permitted', imageName: null },
  { id: '5',  date: '2025-04-26T16:45:00', itemCode: 'ITM-005', labelCode: 'LBL-C01', title: 'Tripod Profesional Manfrotto 190XPRO',                            status: 'Permitted',     imageName: null },
  { id: '6',  date: '2025-04-26T10:20:00', itemCode: 'ITM-006', labelCode: 'LBL-C02', title: 'Harddisk Eksternal Seagate 2TB',                                  status: 'Permitted',     imageName: null },
  { id: '7',  date: '2025-04-25T13:15:00', itemCode: 'ITM-007', labelCode: 'LBL-D01', title: 'Mikrofon Kondenser Audio-Technica AT2020',                        status: 'Not Permitted', imageName: null },
  { id: '8',  date: '2025-04-25T09:00:00', itemCode: 'ITM-008', labelCode: 'LBL-D02', title: 'Switch Jaringan TP-Link 24-Port Gigabit',                         status: 'Permitted',     imageName: null },
  { id: '9',  date: '2025-04-24T15:30:00', itemCode: 'ITM-009', labelCode: 'LBL-E01', title: 'Kursi Ergonomis Herman Miller Aeron — Ruang Direktur',            status: 'Not Permitted', imageName: null },
  { id: '10', date: '2025-04-24T08:45:00', itemCode: 'ITM-010', labelCode: 'LBL-E02', title: 'Printer Laser HP LaserJet Pro M404dn',                            status: 'Permitted',     imageName: null },
];

// Toggle: false = mock data, true = real API
const USE_REAL_API = true;

// ─── Mapping helper ───────────────────────────────────────────────────────────

function mapRecord(rec: ApiRecord, idx: number): DashboardItem {
  return {
    // id=0 di response berarti server belum assign — fallback ke index
    id: rec.id !== 0 ? String(rec.id) : String(idx),
    // created_at sudah ISO-8601 dengan timezone, langsung dipakai tanpa normalisasi
    date: rec.created_at,
    itemCode: rec.item_code,
    labelCode: rec.rfid,   // RFID tag hex → kolom "RFID" di tabel
    title: rec.title,
    status: rec.status === 1 ? 'Permitted' : 'Not Permitted',
    imageName: rec.image ?? null,
  };
}

// ─── Network error diagnosis helper ──────────────────────────────────────────

function networkDiagnosis(errMsg: string, online: boolean): string {
  if (!online) return 'OFFLINE — navigator.onLine is false';
  if (errMsg === 'Failed to fetch' || errMsg === 'Load failed')
    return 'ONLINE but fetch failed — likely CORS block, server unreachable, DNS failure, or SSL error';
  if (errMsg.toLowerCase().includes('cors'))
    return 'CORS — server missing Access-Control-Allow-Origin header';
  if (errMsg.toLowerCase().includes('timeout') || errMsg.toLowerCase().includes('timed out'))
    return 'TIMEOUT — server did not respond in time';
  if (errMsg.toLowerCase().includes('ssl') || errMsg.toLowerCase().includes('certificate'))
    return 'SSL/TLS certificate error';
  return 'Unknown network error';
}

// ─── API call ─────────────────────────────────────────────────────────────────

export async function fetchItems(): Promise<ItemsResponse> {
  if (!USE_REAL_API) {
    await new Promise((r) => setTimeout(r, 600));
    return { data: MOCK_ITEMS, total: MOCK_ITEMS.length };
  }

  // semua record diambil sekaligus — client-side sorting, filter, pagination
  const url = `${BASE_URL}/rfid/logs`;
  console.debug('[api] GET', url);
  void logger.info('Fetching entries', { url });

  try {
    const json: ApiResponse = await fetchWithDebug(url);

    if (!json.success) {
      throw new Error(json.message);
    }

    if (!Array.isArray(json?.data)) {
      throw new Error('Invalid API response: data is not array');
    }

    const data = json.data.map(mapRecord);

    return {
      data,
      total: data.length,
    };

  } catch (networkErr) {
    const online = typeof navigator !== 'undefined' ? navigator.onLine : true;
    const errMsg  = networkErr instanceof Error ? networkErr.message : String(networkErr);

    void logger.error('[api] Network error', {
      url,
      online,
      errorType: networkErr instanceof Error ? networkErr.constructor.name : typeof networkErr,
      message: errMsg,
      diagnosis: networkDiagnosis(errMsg, online),
      stack: networkErr instanceof Error ? networkErr.stack : undefined,
      timestamp: new Date().toISOString(),
    });

    throw networkErr;
  }
}
