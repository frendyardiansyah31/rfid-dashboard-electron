# RFID Dashboard — Electron

Aplikasi desktop untuk monitoring item berbasis RFID di lingkungan UIII (Universitas Islam Internasional Indonesia). Menampilkan log scan RFID secara real-time dalam tabel interaktif, lengkap dengan status izin dan cover buku dari SLiMS.

---

## Problem yang Diselesaikan

Operator perpustakaan dan aset membutuhkan tampilan terpusat untuk memantau item yang di-scan reader RFID — buku, peralatan, dan aset lainnya. Tanpa dashboard ini, data scan hanya tersimpan di server tanpa visualisasi yang mudah dibaca.

Versi Electron dipilih karena:
- Akses langsung ke jaringan internal tanpa batasan CORS browser
- Logging ke file lokal via `electron-log` (bukan hanya console)
- Bisa didistribusikan sebagai `.exe` ke komputer operator tanpa perlu browser

---

## Fitur Utama

- **Tabel item RFID** — tanggal scan, item code, RFID tag hex, cover buku, judul, dan status
- **Sort kolom** — klik header untuk ascending/descending; default sort by tanggal terbaru
- **Search global** — filter real-time berdasarkan item code, RFID, atau judul
- **Filter status** — tampilkan semua / Permitted / Not Permitted
- **Pagination** — pilihan 10 / 25 / 50 baris per halaman
- **Auto-polling** — refresh otomatis tiap 30 detik (konfigurasi via `VITE_POLL_INTERVAL_MS`)
- **Offline detection** — banner peringatan muncul saat koneksi terputus; data terakhir tetap tampil
- **Manual refresh** — tombol refresh dengan animasi loading
- **Logging ke file** — semua `console.*` dan error tak ter-catch ditulis ke log file via `electron-log`

---

## Tech Stack

| Teknologi | Versi | Alasan |
|---|---|---|
| **Electron** | ^36 | Desktop native — akses jaringan internal tanpa CORS, logging ke file lokal |
| **React** | ^19 | UI library; Concurrent Mode untuk responsivitas tabel besar |
| **TypeScript** | ~5.8 | Type safety pada shape API dan props komponen |
| **Vite** | ^7 | Dev server cepat; proxy `/rfid/*` → `localhost:3000` menghindari CORS di dev |
| **Tailwind CSS** | ^4 | Utility-first; v4 plugin Vite tanpa PostCSS config tambahan |
| **TanStack Table** | ^8 | Headless table — sorting, filter, pagination tanpa opinionated styling |
| **date-fns** | ^4 | Format tanggal ISO-8601 dengan timezone ke tampilan lokal |
| **lucide-react** | ^1.11 | Icon set konsisten, tree-shakeable |
| **electron-log** | ^5 | Logging ke file dari main process; renderer kirim log via IPC/contextBridge |
| **electron-builder** | ^25 | Packaging ke `.exe` / dir untuk distribusi Windows |

---

## Prasyarat

- Node.js >= 18
- npm >= 9

---

## Install

```bash
cd rfid-dashboard-electron
npm install
```

---

## Menjalankan (Development)

```bash
npm run dev
```

Perintah ini menjalankan Vite dev server (`localhost:5173`) dan Electron secara bersamaan via `concurrently`. Vite proxy meneruskan request `/rfid/*` ke `http://localhost:3000` (RFID server lokal).

---

## Build & Packaging

```bash
# Build frontend saja (output ke dist/)
npm run build

# Build + package Electron installer (output ke release/)
npm run electron:build
```

Hasil packaging ada di folder `release/win-unpacked/`.

---

## Konfigurasi Environment

Buat file `.env` di root project untuk override default:

```env
# URL API server RFID (default: kosong = pakai Vite proxy /rfid/*)
VITE_API_URL=https://your-rfid-server.com

# Interval polling otomatis dalam milidetik (default: 30000)
VITE_POLL_INTERVAL_MS=30000
```

Di production (Electron packaged), `VITE_API_URL` harus diisi karena Vite proxy tidak aktif.

---

## Struktur Project

```
electron/
  main.cjs      # Main process: BrowserWindow, IPC handler untuk logging
  preload.cjs   # contextBridge expose window.electronAPI.log
src/
  components/
    dashboard/  # ItemDashboard, DataTable, StatusBadge, TableSkeleton
    rfid/       # BookScanCard (thumbnail cover buku dari SLiMS)
  hooks/
    useItems.ts        # Fetch, polling, online/offline detection
    useRFIDStream.ts   # SSE live log
    useRFIDRealtime.ts # WebSocket realtime
  lib/
    api.ts             # fetchItems(), type DashboardItem
    logger.ts          # Wrapper electron-log via IPC
    fetchWithDebug.ts  # fetch dengan logging request/response
```
