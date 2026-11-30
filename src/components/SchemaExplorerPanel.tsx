import React, { useState } from 'react';
import { KeyRound, Link2 } from 'lucide-react';
import { SHOP_SCHEMA_METADATA } from '../db/shopSchema';

const SAMPLE_VALUES: Record<string, string> = {
  categories: '1: Beverage, 2: Snack, 3: Dairy, 4: Bakery, 5: Stationery',
  products: "product_id 1..12 · เช่น 'Green Tea' (25฿), 'Iced Coffee' (45฿)",
  customers: "member_tier: 'Gold', 'Silver', 'Bronze' · city: 'Bangkok', 'Chiang Mai', 'Phuket', 'Khon Kaen'",
  orders: "payment_method: 'QR', 'Cash', 'Card' · order_date: '2026-11-01'..'2026-11-08'",
  order_items: 'เชื่อม order_id และ product_id พร้อม quantity และ unit_price',
};

interface SchemaExplorerPanelProps {
  onInsertText?: (text: string) => void;
}

export const SchemaExplorerPanel: React.FC<SchemaExplorerPanelProps> = ({ onInsertText }) => {
  const [selectedTable, setSelectedTable] = useState<string>('products');
  const activeTable =
    SHOP_SCHEMA_METADATA.find((t) => t.tableName === selectedTable) ?? SHOP_SCHEMA_METADATA[0];

  return (
    <div className="rounded-[12px] bg-surface shadow-card overflow-hidden flex flex-col">
      <div className="flex items-center justify-between px-4 py-2.5 bg-inset border-b border-line">
        <span className="text-[13px] font-semibold text-ink">โครงสร้างฐานข้อมูลร้านค้า</span>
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
              className={`rounded-full px-2.5 py-1 font-mono text-[12px] font-medium transition ${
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
          <span className="font-medium text-ink">ตัวอย่าง:</span> {SAMPLE_VALUES[activeTable.tableName]}
        </div>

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
