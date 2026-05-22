import { format } from 'date-fns';
import { useRFIDStream, type RFIDLogEntry } from '../../hooks/useRFIDStream';
import { TableSkeleton } from '../dashboard/TableSkeleton';

export function RFIDLiveLog() {
  const { entries, connected, loading, error } = useRFIDStream();

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 to-blue-50 p-4 sm:p-6 lg:p-8">
      <div className="max-w-10xl mx-auto">
        <div className="bg-white rounded-2xl shadow-sm border border-gray-200 overflow-hidden">

          {/* Header */}
          <div className="px-6 py-5 border-b border-gray-100 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <h1 className="text-xl font-bold text-gray-900">RFID Live Log</h1>
              {!loading && (
                <p className="text-sm text-gray-500 mt-0.5">
                  {entries.length} entri terakhir
                </p>
              )}
            </div>

            {/* SSE connection indicator */}
            <div className={`flex items-center gap-2 text-sm font-medium ${connected ? 'text-green-600' : 'text-red-500'}`}>
              <span className={`w-2.5 h-2.5 rounded-full shrink-0 ${connected ? 'bg-green-500 animate-pulse' : 'bg-red-500'}`} />
              {connected ? 'Live' : 'Disconnected'}
            </div>
          </div>

          {/* Body */}
          <div className="p-6">
            {loading ? (
              <TableSkeleton />
            ) : error ? (
              <ErrorState message={error} />
            ) : entries.length === 0 ? (
              <p className="py-12 text-center text-gray-400 text-sm">Belum ada data log.</p>
            ) : (
              <div className="overflow-x-auto rounded-xl border border-gray-200">
                <table className="w-full text-sm text-left">
                  <thead className="bg-gray-50 border-b border-gray-200">
                    <tr>
                      {['No', 'RFID', 'Status', 'Item Code', 'Title', 'Waktu'].map((h) => (
                        <th
                          key={h}
                          className="px-4 py-3 text-base font-bold text-black uppercase tracking-wider whitespace-nowrap"
                        >
                          {h}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-100">
                    {entries.map((entry, idx) => (
                      <LogRow key={entry.id} entry={entry} no={idx + 1} />
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>

        </div>
      </div>
    </div>
  );
}

// ─── Row ─────────────────────────────────────────────────────────────────────

function LogRow({ entry, no }: { entry: RFIDLogEntry; no: number }) {
  return (
    <tr className="transition-colors hover:bg-blue-50 bg-white">
      <td className="px-4 py-3 text-gray-500 tabular-nums">{no}</td>
      <td className="px-4 py-3 font-mono text-gray-700 text-sm">{entry.rfid}</td>
      <td className="px-4 py-3">
        <StatusBadge status={entry.status} />
      </td>
      <td className="px-4 py-3 font-mono font-semibold text-gray-700 text-sm">{entry.item_code}</td>
      <td className="px-4 py-3 text-gray-700">
        <span className="line-clamp-1 max-w-xs block" title={entry.title}>
          {entry.title}
        </span>
      </td>
      <td className="px-4 py-3 text-gray-500 whitespace-nowrap tabular-nums">
        {formatWaktu(entry.created_at)}
      </td>
    </tr>
  );
}

// ─── Helpers ──────────────────────────────────────────────────────────────────

function StatusBadge({ status }: { status: 0 | 1 }) {
  return status === 0 ? (
    <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold bg-green-100 text-green-800">
      ALLOW
    </span>
  ) : (
    <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold bg-red-100 text-red-800">
      ALARM
    </span>
  );
}

function formatWaktu(dateStr: string): string {
  try {
    return format(new Date(dateStr), 'dd MMM yyyy HH:mm:ss');
  } catch {
    return dateStr;
  }
}

function ErrorState({ message }: { message: string }) {
  return (
    <div className="flex flex-col items-center justify-center py-16 gap-3 text-center">
      <div className="p-4 bg-red-50 rounded-full">
        <svg className="w-8 h-8 text-red-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2}
            d="M12 9v2m0 4h.01M10.29 3.86L1.82 18a2 2 0 001.71 3h16.94a2 2 0 001.71-3L13.71 3.86a2 2 0 00-3.42 0z" />
        </svg>
      </div>
      <div>
        <p className="text-gray-800 font-semibold">Gagal memuat data awal</p>
        <p className="text-sm text-gray-500 mt-1 max-w-sm">{message}</p>
      </div>
    </div>
  );
}
