import { RefreshCw, Package, WifiOff } from 'lucide-react';
import { useItems } from '../../hooks/useItems';
import { DataTable } from './DataTable';
import { TableSkeleton } from './TableSkeleton';

export function ItemDashboard() {
  const { data, total, loading, error, refresh, lastFetchedAt, isOnline } = useItems();

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 to-blue-50 p-4 sm:p-6 lg:p-8">
      {!isOnline && (
        <div className="mb-4 flex items-center gap-2 px-4 py-3 bg-amber-50 border border-amber-200 rounded-xl text-amber-800 text-sm font-medium">
          <WifiOff className="w-4 h-4 shrink-0" />
          <span>Mode Offline — menampilkan data terakhir yang tersimpan. Koneksi ke layanan RFID terputus.</span>
        </div>
      )}
      <div className="max-w-10xl mx-auto">
        {/* Card */}
        <div className="bg-white rounded-2xl shadow-sm border border-gray-200 overflow-hidden">
          {/* Header */}
          <div className="px-6 py-5 border-b border-gray-100 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              <div className="p-2 bg-blue-100 rounded-xl">
                <Package className="w-5 h-5 text-blue-600" />
              </div>
              <div>
                <h1 className="text-xl font-bold text-gray-900">Item Dashboard</h1>
                {!loading && !error && (
                  <p className="text-sm text-gray-500 mt-0.5">
                    Total{' '}
                    <span className="font-semibold text-gray-700">{total}</span>{' '}
                    item terdaftar
                  </p>
                )}
                {lastFetchedAt && (
                  <p className="text-xs text-gray-400 mt-0.5">
                    Terakhir diperbarui: {formatRelativeTime(lastFetchedAt)}
                  </p>
                )}
              </div>
            </div>

            <button
              onClick={refresh}
              disabled={loading}
              className="flex items-center gap-2 px-4 py-2 text-sm font-medium text-blue-600 bg-blue-50 hover:bg-blue-100 disabled:opacity-50 disabled:cursor-not-allowed rounded-xl transition-colors"
            >
              <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
              Refresh
            </button>
          </div>

          {/* Body */}
          <div className="p-6">
            {loading ? (
              <TableSkeleton />
            ) : error ? (
              <ErrorState message={error} onRetry={refresh} />
            ) : (
              <DataTable data={data} />
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

function formatRelativeTime(date: Date): string {
  const seconds = Math.floor((Date.now() - date.getTime()) / 1000);
  if (seconds < 60) return `${seconds} detik lalu`;
  const minutes = Math.floor(seconds / 60);
  if (minutes < 60) return `${minutes} menit lalu`;
  const hours = Math.floor(minutes / 60);
  return `${hours} jam lalu`;
}

function ErrorState({ message, onRetry }: { message: string; onRetry: () => void }) {
  return (
    <div className="flex flex-col items-center justify-center py-16 gap-4 text-center">
      <div className="p-4 bg-red-50 rounded-full">
        <svg className="w-8 h-8 text-red-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2}
            d="M12 9v2m0 4h.01M10.29 3.86L1.82 18a2 2 0 001.71 3h16.94a2 2 0 001.71-3L13.71 3.86a2 2 0 00-3.42 0z" />
        </svg>
      </div>
      <div>
        <p className="text-gray-800 font-semibold">Gagal memuat data</p>
        <p className="text-sm text-gray-500 mt-1 max-w-sm">{message}</p>
      </div>
      <button
        onClick={onRetry}
        className="flex items-center gap-2 px-5 py-2 bg-blue-600 hover:bg-blue-700 text-white text-sm font-medium rounded-xl transition-colors"
      >
        <RefreshCw className="w-4 h-4" />
        Coba Lagi
      </button>
    </div>
  );
}
