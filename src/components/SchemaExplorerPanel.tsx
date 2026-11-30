import React, { useState } from 'react';
import { KeyRound, Link2 } from 'lucide-react';
import { SHOP_SCHEMA_METADATA } from '../db/shopSchema';

interface SchemaExplorerPanelProps {
  onInsertText?: (text: string) => void;
}

export const SchemaExplorerPanel: React.FC<SchemaExplorerPanelProps> = ({ onInsertText }) => {
  const [selectedTable, setSelectedTable] = useState<string>('menus');
  const activeTable =
    SHOP_SCHEMA_METADATA.find((t) => t.tableName === selectedTable) ?? SHOP_SCHEMA_METADATA[0];

  return (
    <div className="rounded-[12px] bg-surface shadow-card overflow-hidden flex flex-col">
      <div className="flex items-center justify-between px-4 py-2.5 bg-inset border-b border-line">
        <span className="text-[13px] font-semibold text-ink">โครงสร้างฐานข้อมูลร้านคาเฟ่</span>
        <span className="text-[11.5px] text-ink-3">คลิกชื่อเพื่อแทรก</span>
      </div>

      {/* Table Tabs */}
      <div className="flex flex-wrap gap-1 px-3 py-2 border-b border-line bg-surface">
        {SHOP_SCHEMA_METADATA.map((tbl) => {
          const isActive = tbl.tableName === activeTable.tableName;
          return (
            <button
              key={tbl.tableName}
              type="button"
              onClick={() => setSelectedTable(tbl.tableName)}
              className={`rounded-full px-3 py-1 font-mono text-[12px] font-medium transition ${
                isActive
                  ? 'bg-ink text-surface shadow-xs'
                  : 'text-ink-2 hover:bg-hover hover:text-ink'
              }`}
            >
              {tbl.tableName}
            </button>
          );
        })}
      </div>

      {/* Active Table Details */}
      <div className="p-3.5 space-y-3 bg-surface">
        <div>
          <div className="flex items-baseline gap-2">
            <button
              type="button"
              onClick={() => onInsertText?.(activeTable.tableName)}
              className="font-mono text-[13.5px] font-semibold text-accent-ink hover:underline"
              title="คลิกเพื่อแทรกชื่อตาราง"
            >
              {activeTable.tableName}
            </button>
            <span className="text-[12px] text-ink-2">({activeTable.thaiLabel})</span>
          </div>
          <p className="text-[12px] text-ink-2 mt-0.5">{activeTable.description}</p>
        </div>

        <div className="rounded-[8px] bg-inset border border-line-soft px-3 py-2 text-[11.5px] text-ink-2">
          <span className="font-medium text-ink">ข้อมูลตัวอย่าง:</span> {activeTable.sampleValues}
        </div>

        {activeTable.quickValues && activeTable.quickValues.length > 0 && (
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="text-[11px] text-ink-3">คำไทยใช้บ่อย:</span>
            {activeTable.quickValues.map((val) => (
              <button
                key={val}
                type="button"
                onClick={() => onInsertText?.(val)}
                className="rounded-[6px] bg-inset px-2 py-0.5 font-mono text-[11px] text-ink border border-line-soft hover:border-accent hover:text-accent-ink transition"
              >
                {val}
              </button>
            ))}
          </div>
        )}

        <div className="divide-y divide-line-soft rounded-[8px] border border-line overflow-hidden">
          {activeTable.columns.map((col) => (
            <div
              key={col.name}
              className="flex items-center justify-between gap-2 px-3 py-2 text-[12px] hover:bg-hover transition-colors"
            >
              <div className="flex items-center gap-1.5 min-w-0">
                {col.isPrimaryKey && (
                  <span title="Primary Key" className="text-orange shrink-0">
                    <KeyRound className="h-3 w-3" />
                  </span>
                )}
                {col.isForeignKey && (
                  <span title="Foreign Key" className="text-accent shrink-0">
                    <Link2 className="h-3 w-3" />
                  </span>
                )}
                <button
                  type="button"
                  onClick={() => onInsertText?.(col.name)}
                  className="font-mono font-medium text-ink hover:text-accent-ink hover:underline truncate"
                >
                  {col.name}
                </button>
              </div>
              <div className="flex items-center gap-2.5 shrink-0">
                <span className="text-[11.5px] text-ink-2 hidden sm:inline truncate max-w-[180px]">
                  {col.description}
                </span>
                <span className="font-mono text-[10.5px] text-ink-3">{col.type}</span>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};
