# RFID Dashboard — Electron

A desktop application for monitoring RFID-tagged items at UIII (Universitas Islam Internasional Indonesia). Displays RFID scan logs in real-time via an interactive table, including permit status and book cover thumbnails from SLiMS.

---

## Problem Solved

Library and asset operators need a centralized view to monitor items scanned by RFID readers — books, equipment, and other assets. Without this dashboard, scan data sits on the server with no readable visualization.

Electron was chosen because:
- Direct access to the internal network without browser CORS restrictions
- Local file logging via `electron-log` (not just the console)
- Can be distributed as a `.exe` to operator machines without requiring a browser

---

## Key Features

- **RFID item table** — scan date, item code, RFID tag hex, book cover, title, and status
- **Column sorting** — click any header to sort ascending/descending; default sort by latest date
- **Global search** — real-time filter by item code, RFID tag, or title
- **Status filter** — show all / Permitted / Not Permitted
- **Pagination** — configurable rows per page: 10 / 25 / 50
- **Auto-polling** — automatic refresh every 30 seconds (configurable via `VITE_POLL_INTERVAL_MS`)
- **Offline detection** — warning banner shown when connection drops; last fetched data remains visible
- **Manual refresh** — refresh button with loading spinner animation
- **File logging** — all `console.*` calls and uncaught errors are written to a log file via `electron-log`

---

## Tech Stack

| Technology | Version | Reason |
|---|---|---|
| **Electron** | ^36 | Native desktop — internal network access without CORS, local file logging |
| **React** | ^19 | UI library; Concurrent Mode for responsive rendering on large tables |
| **TypeScript** | ~5.8 | Type safety for API response shapes and component props |
| **Vite** | ^7 | Fast dev server; proxies `/rfid/*` → `localhost:3000` to avoid CORS in dev |
| **Tailwind CSS** | ^4 | Utility-first styling; v4 Vite plugin requires no extra PostCSS config |
| **TanStack Table** | ^8 | Headless table — sorting, filtering, and pagination without opinionated styling |
| **date-fns** | ^4 | Formats ISO-8601 timestamps with timezone to local display format |
| **lucide-react** | ^1.11 | Consistent, tree-shakeable icon set |
| **electron-log** | ^5 | File logging from main process; renderer sends logs via IPC/contextBridge |
| **electron-builder** | ^25 | Packages the app into a `.exe` / directory for Windows distribution |

---

## Prerequisites

- Node.js >= 18
- npm >= 9

---

## Install

```bash
cd rfid-dashboard-electron
npm install
```

---

## Running (Development)

```bash
npm run dev
```

This starts the Vite dev server (`localhost:5173`) and Electron simultaneously via `concurrently`. The Vite proxy forwards `/rfid/*` requests to `http://localhost:3000` (local RFID server).

---

## Build & Packaging

```bash
# Build frontend only (output to dist/)
npm run build

# Build + package Electron installer (output to release/)
npm run electron:build
```

Packaged output is in the `release/win-unpacked/` folder.

---

## Environment Configuration

Create a `.env` file at the project root to override defaults:

```env
# RFID API server URL (default: empty = use Vite proxy /rfid/*)
VITE_API_URL=https://your-rfid-server.com

# Auto-polling interval in milliseconds (default: 30000)
VITE_POLL_INTERVAL_MS=30000
```

In production (packaged Electron), `VITE_API_URL` must be set — the Vite proxy is not active outside of dev.

---

## Project Structure

```
electron/
  main.cjs      # Main process: BrowserWindow, IPC handler for logging
  preload.cjs   # contextBridge exposes window.electronAPI.log
src/
  components/
    dashboard/  # ItemDashboard, DataTable, StatusBadge, TableSkeleton
    rfid/       # BookScanCard (book cover thumbnails from SLiMS)
  hooks/
    useItems.ts        # Fetch, polling, online/offline detection
    useRFIDStream.ts   # SSE live log
    useRFIDRealtime.ts # WebSocket realtime
  lib/
    api.ts             # fetchItems(), DashboardItem type
    logger.ts          # electron-log wrapper via IPC
    fetchWithDebug.ts  # fetch with request/response logging
```
