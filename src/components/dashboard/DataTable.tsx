import { useMemo, useState } from 'react';
import {
  useReactTable,
  getCoreRowModel,
  getSortedRowModel,
  getFilteredRowModel,
  getPaginationRowModel,
  flexRender,
  createColumnHelper,
  type SortingState,
  type Column,
} from '@tanstack/react-table';
import { format } from 'date-fns';
import {
  ArrowUpDown,
  ArrowUp,
  ArrowDown,
  Search,
  ChevronLeft,
  ChevronRight,
} from 'lucide-react';
import type { DashboardItem } from '../../lib/api';
import { StatusBadge } from './StatusBadge';
import { BookCoverThumb } from '../rfid/BookScanCard';

interface DataTableProps {
  data: DashboardItem[];
}

const columnHelper = createColumnHelper<DashboardItem>();

const PAGE_SIZE_OPTIONS = [10, 25, 50] as const;

export function DataTable({ data }: DataTableProps) {
  const [sorting, setSorting] = useState<SortingState>([{ id: 'date', desc: true }]);
  const [globalFilter, setGlobalFilter] = useState('');
  const [statusFilter, setStatusFilter] = useState<'' | DashboardItem['status']>('');

  // Status filter applied before TanStack (keeps global search AND logic)
  const filteredData = useMemo(
    () => (statusFilter ? data.filter((item) => item.status === statusFilter) : data),
    [data, statusFilter],
  );

  const columns = useMemo(
    () => [
      columnHelper.display({
        id: 'no',
        header: 'No',
        cell: (info) =>
          info.table.getState().pagination.pageIndex *
            info.table.getState().pagination.pageSize +
          info.row.index +
          1,
        enableSorting: false,
      }),
      columnHelper.accessor('date', {
        header: ({ column }) => <SortHeader label="Date" column={column} />,
        cell: (info) => {
          try {
            return format(new Date(info.getValue()), 'dd MMM yyyy HH:mm');
          } catch {
            return info.getValue();
          }
        },
        sortingFn: 'datetime',
      }),
      columnHelper.accessor('itemCode', {
        header: ({ column }) => <SortHeader label="Item Code" column={column} />,
        cell: (info) => (
          <span className="font-mono font-semibold text-gray-700 text-sm">
            {info.getValue()}
          </span>
        ),
      }),
      columnHelper.accessor('labelCode', {
        header: ({ column }) => <SortHeader label="RFID" column={column} />,
        cell: (info) => (
          <span className="font-mono text-gray-700 text-sm">{info.getValue()}</span>
        ),
      }),
      columnHelper.accessor('imageName', {
        header: 'Cover',
        cell: (info) => <BookCoverThumb imageName={info.getValue()} />,
        enableSorting: false,
      }),
      columnHelper.accessor('title', {
        header: ({ column }) => <SortHeader label="Title" column={column} />,
        cell: (info) => (
          <span className="line-clamp-2 max-w-sm block" title={info.getValue()}>
            {info.getValue()}
          </span>
        ),
      }),
      columnHelper.accessor('status', {
        header: 'Status',
        cell: (info) => <StatusBadge status={info.getValue()} />,
        enableSorting: false,
      }),
    ],
    [],
  );

  const table = useReactTable({
    data: filteredData,
    columns,
    state: { sorting, globalFilter },
    onSortingChange: setSorting,
    onGlobalFilterChange: (val: string) => {
      setGlobalFilter(val);
      table.resetPageIndex();
    },
    globalFilterFn: (row, _columnId, filterValue: string) => {
      const q = filterValue.toLowerCase();
      return (
        row.original.itemCode.toLowerCase().includes(q) ||
        row.original.labelCode.toLowerCase().includes(q) ||
        row.original.title.toLowerCase().includes(q)
      );
    },
    getCoreRowModel: getCoreRowModel(),
    getSortedRowModel: getSortedRowModel(),
    getFilteredRowModel: getFilteredRowModel(),
    getPaginationRowModel: getPaginationRowModel(),
    initialState: { pagination: { pageSize: 10, pageIndex: 0 } },
  });

  const { pageIndex, pageSize } = table.getState().pagination;
  const totalFiltered = table.getFilteredRowModel().rows.length;
  const totalPages = table.getPageCount();
  const pageRows = table.getRowModel().rows;

  const handleStatusFilter = (val: '' | DashboardItem['status']) => {
    setStatusFilter(val);
    table.resetPageIndex();
  };

  const handleGlobalFilter = (val: string) => {
    setGlobalFilter(val);
    table.resetPageIndex();
  };

  return (
    <div className="flex flex-col gap-4">
      {/* Search + Filter */}
      <div className="flex flex-col sm:flex-row gap-2 items-start sm:items-center justify-between">
        <div className="relative">
          <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-gray-400 pointer-events-none" />
          <input
            type="text"
            value={globalFilter}
            onChange={(e) => handleGlobalFilter(e.target.value)}
            placeholder="Cari kode, label, atau judul..."
            className="pl-9 pr-4 py-2 text-sm border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent w-72"
          />
        </div>
        <select
          value={statusFilter}
          onChange={(e) => handleStatusFilter(e.target.value as '' | DashboardItem['status'])}
          className="text-sm border border-gray-200 rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500 bg-white"
        >
          <option value="">Semua Status</option>
          <option value="Permitted">Permitted</option>
          <option value="Not Permitted">Not Permitted</option>
        </select>
      </div>

      {/* Table */}
      <div className="overflow-x-auto rounded-xl border border-gray-200">
        <table className="w-full text-sm text-left">
          <thead className="bg-gray-50 border-b border-gray-200">
            {table.getHeaderGroups().map((hg) => (
              <tr key={hg.id}>
                {hg.headers.map((header) => (
                  <th
                    key={header.id}
                    className="px-4 py-3 text-base font-bold text-black uppercase tracking-wider whitespace-nowrap"
                  >
                    {header.isPlaceholder
                      ? null
                      : flexRender(header.column.columnDef.header, header.getContext())}
                  </th>
                ))}
              </tr>
            ))}
          </thead>
          <tbody className="divide-y divide-gray-100">
            {pageRows.length === 0 ? (
              <tr>
                <td
                  colSpan={columns.length}
                  className="px-4 py-12 text-center text-gray-400"
                >
                  Tidak ada data yang sesuai dengan filter.
                </td>
              </tr>
            ) : (
              pageRows.map((row, idx) => (
                <tr
                  key={row.id}
                  className={[
                    'transition-colors hover:bg-blue-50',
                    idx % 2 === 0 ? 'bg-white' : 'bg-gray-50/50',
                  ].join(' ')}
                >
                  {row.getVisibleCells().map((cell) => (
                    <td key={cell.id} className="px-4 py-3 text-gray-700">
                      {flexRender(cell.column.columnDef.cell, cell.getContext())}
                    </td>
                  ))}
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {/* Pagination */}
      <div className="flex flex-col sm:flex-row items-center justify-between gap-3 text-sm text-gray-600">
        <div className="flex items-center gap-2">
          <span>Baris per halaman:</span>
          <select
            value={pageSize}
            onChange={(e) => {
              table.setPageSize(Number(e.target.value));
              table.resetPageIndex();
            }}
            className="border border-gray-200 rounded-lg px-2 py-1 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 bg-white"
          >
            {PAGE_SIZE_OPTIONS.map((s) => (
              <option key={s} value={s}>
                {s}
              </option>
            ))}
          </select>
        </div>

        <span className="text-gray-500">
          {totalFiltered === 0
            ? 'Tidak ada data'
            : `${pageIndex * pageSize + 1}–${Math.min((pageIndex + 1) * pageSize, totalFiltered)} dari ${totalFiltered} item`}
        </span>

        <div className="flex items-center gap-1">
          <button
            onClick={() => table.previousPage()}
            disabled={!table.getCanPreviousPage()}
            className="p-1.5 rounded-lg border border-gray-200 disabled:opacity-40 disabled:cursor-not-allowed hover:bg-gray-100 transition-colors"
          >
            <ChevronLeft className="w-4 h-4" />
          </button>
          <span className="px-3 py-1 text-sm font-medium">
            {totalPages === 0 ? '0 / 0' : `${pageIndex + 1} / ${totalPages}`}
          </span>
          <button
            onClick={() => table.nextPage()}
            disabled={!table.getCanNextPage()}
            className="p-1.5 rounded-lg border border-gray-200 disabled:opacity-40 disabled:cursor-not-allowed hover:bg-gray-100 transition-colors"
          >
            <ChevronRight className="w-4 h-4" />
          </button>
        </div>
      </div>
    </div>
  );
}

// ─── Sort header button ───────────────────────────────────────────────────────

function SortHeader<T>({ label, column }: { label: string; column: Column<T, unknown> }) {
  const sorted = column.getIsSorted();
  return (
    <button
      onClick={column.getToggleSortingHandler()}
      className="flex items-center gap-1 hover:text-gray-800 transition-colors group"
    >
      {label}
      <span className="text-gray-400 group-hover:text-gray-600">
        {sorted === 'asc' ? (
          <ArrowUp className="w-3.5 h-3.5" />
        ) : sorted === 'desc' ? (
          <ArrowDown className="w-3.5 h-3.5" />
        ) : (
          <ArrowUpDown className="w-3.5 h-3.5" />
        )}
      </span>
    </button>
  );
}
