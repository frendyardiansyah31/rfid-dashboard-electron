const COLS = 6;
const ROWS = 7;

export function TableSkeleton() {
  return (
    <div className="overflow-x-auto">
      <table className="w-full text-sm">
        <thead>
          <tr className="border-b border-gray-200">
            {Array.from({ length: COLS }).map((_, i) => (
              <th key={i} className="px-4 py-3 text-left">
                <div className="h-3 bg-gray-200 rounded animate-pulse w-20" />
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {Array.from({ length: ROWS }).map((_, row) => (
            <tr key={row} className="border-b border-gray-100">
              {Array.from({ length: COLS }).map((_, col) => (
                <td key={col} className="px-4 py-3">
                  <div
                    className="h-3 bg-gray-100 rounded animate-pulse"
                    style={{ width: `${[30, 80, 70, 70, 160, 90][col] ?? 80}px` }}
                  />
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
