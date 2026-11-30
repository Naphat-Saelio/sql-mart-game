export interface SchemaColumnInfo {
  name: string;
  type: string;
  description: string;
  isPrimaryKey?: boolean;
  isForeignKey?: boolean;
}

export interface SchemaTableInfo {
  tableName: string;
  thaiLabel: string;
  description: string;
  sampleValues: string;
  columns: SchemaColumnInfo[];
  quickValues?: string[];
}

export const CAFE_SCHEMA_SQL = `
CREATE TABLE categories (
  category_id INTEGER PRIMARY KEY,
  category_name TEXT NOT NULL
);

CREATE TABLE menus (
  menu_id INTEGER PRIMARY KEY,
  menu_name TEXT NOT NULL,
  category_id INTEGER NOT NULL,
  price REAL NOT NULL,
  stock INTEGER NOT NULL,
  status TEXT NOT NULL,
  FOREIGN KEY (category_id) REFERENCES categories(category_id)
);

INSERT INTO categories (category_id, category_name) VALUES
  (1, 'กาแฟ'),
  (2, 'ชา'),
  (3, 'นมและโซดา'),
  (4, 'เบเกอรี่');

INSERT INTO menus (menu_id, menu_name, category_id, price, stock, status) VALUES
  (101, 'อเมริกาโน่เย็น', 1, 50, 25, 'พร้อมขาย'),
  (102, 'ลาเต้ร้อน', 1, 55, 18, 'พร้อมขาย'),
  (103, 'ชาเขียวเย็น', 2, 45, 30, 'พร้อมขาย'),
  (104, 'ชาไทยเย็น', 2, 45, 20, 'พร้อมขาย'),
  (105, 'มัทฉะลาเต้', 2, 65, 0, 'หมด'),
  (106, 'ชามะนาว', 2, 40, 15, 'พร้อมขาย'),
  (107, 'นมสดคาราเมล', 3, 50, 12, 'พร้อมขาย'),
  (108, 'สตรอว์เบอร์รีโซดา', 3, 35, 22, 'พร้อมขาย'),
  (109, 'ครัวซองต์เนยสด', 4, 60, 8, 'พร้อมขาย'),
  (110, 'บราวนี่ช็อกโกแลต', 4, 45, 0, 'หมด'),
  (111, 'เค้กชาไทย', 4, 75, 0, 'ยกเลิก'),
  (112, 'เอสเพรสโซ่ปั่น', 1, 60, 10, 'พร้อมขาย');
`;

export const SHOP_SCHEMA_METADATA: SchemaTableInfo[] = [
  {
    tableName: 'categories',
    thaiLabel: 'หมวดหมู่เครื่องดื่มและขนม',
    description: 'เก็บข้อมูลรหัสและชื่อหมวดหมู่ในร้าน SQL Cafe',
    sampleValues: "1: กาแฟ, 2: ชา, 3: นมและโซดา, 4: เบเกอรี่",
    quickValues: ["'กาแฟ'", "'ชา'", "'นมและโซดา'", "'เบเกอรี่'"],
    columns: [
      { name: 'category_id', type: 'INTEGER', description: 'รหัสหมวดหมู่', isPrimaryKey: true },
      { name: 'category_name', type: 'TEXT', description: 'ชื่อหมวดหมู่ (เช่น กาแฟ, ชา)' },
    ],
  },
  {
    tableName: 'menus',
    thaiLabel: 'รายการเมนูร้านคาเฟ่',
    description: 'เก็บข้อมูลเมนู ราคาขาย สต็อกคงเหลือ และสถานะการขาย',
    sampleValues:
      "menu_id: 101..112 · status: 'พร้อมขาย', 'หมด', 'ยกเลิก'",
    quickValues: ["'พร้อมขาย'", "'หมด'", "'ยกเลิก'", "'%ชา%'"],
    columns: [
      { name: 'menu_id', type: 'INTEGER', description: 'รหัสเมนู (101–112)', isPrimaryKey: true },
      { name: 'menu_name', type: 'TEXT', description: 'ชื่อเมนูภาษาไทย' },
      { name: 'category_id', type: 'INTEGER', description: 'รหัสหมวดหมู่ (อ้างอิง categories)', isForeignKey: true },
      { name: 'price', type: 'REAL', description: 'ราคาขายต่อแก้ว/ชิ้น (บาท)' },
      { name: 'stock', type: 'INTEGER', description: 'จำนวนคงเหลือในสต็อก' },
      { name: 'status', type: 'TEXT', description: "สถานะ ('พร้อมขาย', 'หมด', 'ยกเลิก')" },
    ],
  },
];
