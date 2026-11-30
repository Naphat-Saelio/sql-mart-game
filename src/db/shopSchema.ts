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
  columns: SchemaColumnInfo[];
}

export const SHOP_SCHEMA_SQL = `
CREATE TABLE categories (
  category_id INTEGER PRIMARY KEY,
  category_name TEXT NOT NULL
);

CREATE TABLE products (
  product_id INTEGER PRIMARY KEY,
  product_name TEXT NOT NULL,
  category_id INTEGER NOT NULL,
  price REAL NOT NULL,
  stock_qty INTEGER NOT NULL,
  cost REAL NOT NULL,
  FOREIGN KEY (category_id) REFERENCES categories(category_id)
);

CREATE TABLE customers (
  customer_id INTEGER PRIMARY KEY,
  customer_name TEXT NOT NULL,
  member_tier TEXT NOT NULL,
  city TEXT NOT NULL,
  points INTEGER NOT NULL
);

CREATE TABLE orders (
  order_id INTEGER PRIMARY KEY,
  customer_id INTEGER NOT NULL,
  order_date TEXT NOT NULL,
  payment_method TEXT NOT NULL,
  total_amount REAL NOT NULL,
  FOREIGN KEY (customer_id) REFERENCES customers(customer_id)
);

CREATE TABLE order_items (
  item_id INTEGER PRIMARY KEY,
  order_id INTEGER NOT NULL,
  product_id INTEGER NOT NULL,
  quantity INTEGER NOT NULL,
  unit_price REAL NOT NULL,
  FOREIGN KEY (order_id) REFERENCES orders(order_id),
  FOREIGN KEY (product_id) REFERENCES products(product_id)
);

INSERT INTO categories (category_id, category_name) VALUES
  (1, 'Beverage'),
  (2, 'Snack'),
  (3, 'Dairy'),
  (4, 'Bakery'),
  (5, 'Stationery');

INSERT INTO products (product_id, product_name, category_id, price, stock_qty, cost) VALUES
  (1, 'Green Tea', 1, 25, 40, 15),
  (2, 'Iced Coffee', 1, 45, 8, 25),
  (3, 'Mineral Water', 1, 15, 60, 7),
  (4, 'Potato Chips', 2, 30, 25, 18),
  (5, 'Seaweed Snack', 2, 20, 5, 12),
  (6, 'Chocolate Bar', 2, 35, 18, 20),
  (7, 'Fresh Milk', 3, 28, 14, 18),
  (8, 'Greek Yogurt', 3, 42, 6, 28),
  (9, 'Butter Croissant', 4, 55, 10, 30),
  (10, 'Cheese Sandwich', 4, 48, 9, 26),
  (11, 'Gel Pen', 5, 18, 50, 8),
  (12, 'Notebook A5', 5, 65, 22, 35);

INSERT INTO customers (customer_id, customer_name, member_tier, city, points) VALUES
  (1, 'Somchai Jaidee', 'Gold', 'Bangkok', 450),
  (2, 'Nida Rakthai', 'Silver', 'Chiang Mai', 210),
  (3, 'Anan Sukjai', 'Gold', 'Bangkok', 620),
  (4, 'Mali Petch', 'Bronze', 'Phuket', 80),
  (5, 'Kornchai Dee', 'Silver', 'Khon Kaen', 195),
  (6, 'Ploy Srisai', 'Gold', 'Chiang Mai', 510),
  (7, 'Tana Wongs', 'Bronze', 'Bangkok', 45),
  (8, 'Fah Sai', 'Silver', 'Phuket', 260);

INSERT INTO orders (order_id, customer_id, order_date, payment_method, total_amount) VALUES
  (1, 1, '2026-11-01', 'QR', 105),
  (2, 2, '2026-11-01', 'Cash', 120),
  (3, 3, '2026-11-02', 'Card', 186),
  (4, 1, '2026-11-03', 'QR', 98),
  (5, 4, '2026-11-03', 'Cash', 72),
  (6, 5, '2026-11-04', 'QR', 190),
  (7, 6, '2026-11-05', 'Card', 210),
  (8, 3, '2026-11-06', 'QR', 140),
  (9, 7, '2026-11-07', 'Cash', 55),
  (10, 8, '2026-11-08', 'Card', 149);

INSERT INTO order_items (item_id, order_id, product_id, quantity, unit_price) VALUES
  (1, 1, 1, 2, 25),
  (2, 1, 9, 1, 55),
  (3, 2, 4, 3, 30),
  (4, 2, 3, 2, 15),
  (5, 3, 2, 2, 45),
  (6, 3, 10, 2, 48),
  (7, 4, 7, 2, 28),
  (8, 4, 8, 1, 42),
  (9, 5, 11, 4, 18),
  (10, 6, 12, 2, 65),
  (11, 6, 5, 3, 20),
  (12, 7, 9, 3, 55),
  (13, 7, 2, 1, 45),
  (14, 8, 6, 4, 35),
  (15, 9, 1, 1, 25),
  (16, 9, 4, 1, 30),
  (17, 10, 7, 3, 28),
  (18, 10, 12, 1, 65);
`;

export const SHOP_SCHEMA_METADATA: SchemaTableInfo[] = [
  {
    tableName: 'categories',
    thaiLabel: 'หมวดหมู่สินค้า',
    description: 'เก็บข้อมูลประเภท/หมวดหมู่สินค้าในร้าน SQL Mart',
    columns: [
      { name: 'category_id', type: 'INTEGER', description: 'รหัสหมวดหมู่', isPrimaryKey: true },
      { name: 'category_name', type: 'TEXT', description: 'ชื่อหมวดหมู่ (Beverage, Snack, Dairy, Bakery, Stationery)' },
    ],
  },
  {
    tableName: 'products',
    thaiLabel: 'สินค้าในร้าน',
    description: 'รายการสินค้า ราคาขาย ต้นทุน และจำนวนคงเหลือในสต็อก',
    columns: [
      { name: 'product_id', type: 'INTEGER', description: 'รหัสสินค้า', isPrimaryKey: true },
      { name: 'product_name', type: 'TEXT', description: 'ชื่อสินค้า' },
      { name: 'category_id', type: 'INTEGER', description: 'รหัสหมวดหมู่ (อ้างอิง categories)', isForeignKey: true },
      { name: 'price', type: 'REAL', description: 'ราคาขายต่อชิ้น (บาท)' },
      { name: 'stock_qty', type: 'INTEGER', description: 'จำนวนสินค้าคงเหลือในคลัง' },
      { name: 'cost', type: 'REAL', description: 'ราคาต้นทุนต่อชิ้น (บาท)' },
    ],
  },
  {
    tableName: 'customers',
    thaiLabel: 'ลูกค้าสมาชิก',
    description: 'ข้อมูลสมาชิก ระดับบัตร เมืองที่อยู่ และแต้มสะสม',
    columns: [
      { name: 'customer_id', type: 'INTEGER', description: 'รหัสลูกค้า', isPrimaryKey: true },
      { name: 'customer_name', type: 'TEXT', description: 'ชื่อลูกค้า' },
      { name: 'member_tier', type: 'TEXT', description: 'ระดับสมาชิก (Gold, Silver, Bronze)' },
      { name: 'city', type: 'TEXT', description: 'จังหวัด/เมือง (Bangkok, Chiang Mai, Phuket, Khon Kaen)' },
      { name: 'points', type: 'INTEGER', description: 'แต้มสะสม' },
    ],
  },
  {
    tableName: 'orders',
    thaiLabel: 'บิลคำสั่งซื้อ',
    description: 'บันทึกการขาย วันที่ วิธีชำระเงิน และยอดรวมบิล',
    columns: [
      { name: 'order_id', type: 'INTEGER', description: 'เลขที่ใบเสร็จ', isPrimaryKey: true },
      { name: 'customer_id', type: 'INTEGER', description: 'รหัสลูกค้า (อ้างอิง customers)', isForeignKey: true },
      { name: 'order_date', type: 'TEXT', description: 'วันที่สั่งซื้อ (YYYY-MM-DD)' },
      { name: 'payment_method', type: 'TEXT', description: 'ช่องทางชำระเงิน (Cash, QR, Card)' },
      { name: 'total_amount', type: 'REAL', description: 'ยอดรวมทั้งบิล (บาท)' },
    ],
  },
  {
    tableName: 'order_items',
    thaiLabel: 'รายละเอียดสินค้าในบิล',
    description: 'รายการสินค้าแต่ละชิ้นที่ถูกซื้อในแต่ละใบเสร็จ',
    columns: [
      { name: 'item_id', type: 'INTEGER', description: 'รหัสรายการ', isPrimaryKey: true },
      { name: 'order_id', type: 'INTEGER', description: 'เลขที่ใบเสร็จ (อ้างอิง orders)', isForeignKey: true },
      { name: 'product_id', type: 'INTEGER', description: 'รหัสสินค้า (อ้างอิง products)', isForeignKey: true },
      { name: 'quantity', type: 'INTEGER', description: 'จำนวนชิ้นที่ซื้อ' },
      { name: 'unit_price', type: 'REAL', description: 'ราคาต่อชิ้น ณ เวลาที่ขาย' },
    ],
  },
];
