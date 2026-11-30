import type { ReactNode } from 'react';

export interface RecordsColumn<T> {
  key: string;
  header: string;
  align?: 'left' | 'center' | 'right';
  mono?: boolean;
  render: (row: T, index: number) => ReactNode;
}

interface RecordsTableProps<T> {
  columns: RecordsColumn<T>[];
  rows: T[];
  rowKey: (row: T, index: number) => string;
  emptyMessage?: string;
  maxHeightClass?: string;
}

export function RecordsTable<T>({
  columns,
  rows,
  rowKey,
  emptyMessage = 'ไม่พบข้อมูล',
  maxHeightClass = '',
}: RecordsTableProps<T>) {
  if (rows.length === 0) {
    return (
      <div className="bg-surface px-4 py-10 text-center text-[13px] text-ink-2">
        {emptyMessage}
      </div>
    );
  }

  return (
    <div className={`overflow-x-auto bg-surface ${maxHeightClass}`}>
      <table className="w-full border-collapse text-left text-[12.5px]">
        <thead className="sticky top-0 z-10 bg-inset border-b border-line">
          <tr>
            {columns.map((col) => (
              <th
                key={col.key}
                className={`px-3 py-2.5 font-medium text-ink-2 whitespace-nowrap ${
                  col.align === 'center'
                    ? 'text-center'
                    : col.align === 'right'
                    ? 'text-right'
                    : 'text-left'
                }`}
              >
                {col.header}
              </th>
            ))}
          </tr>
        </thead>
        <tbody className="divide-y divide-line-soft">
          {rows.map((row, rIdx) => (
            <tr key={rowKey(row, rIdx)} className="hover:bg-hover transition-colors duration-100">
              {columns.map((col) => (
                <td
                  key={col.key}
                  className={`px-3 py-2.5 whitespace-nowrap text-ink ${
                    col.mono ? 'font-mono text-[12px] tabular-nums' : ''
                  } ${
                    col.align === 'center'
                      ? 'text-center'
                      : col.align === 'right'
                      ? 'text-right'
                      : 'text-left'
                  }`}
                >
                  {col.render(row, rIdx)}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
