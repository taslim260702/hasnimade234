export type Store = {
  id: string;
  user_id: string;
  store_name: string;
  slug: string;
  description: string | null;
  whatsapp_number: string;
  logo_url: string | null;
  banner_url: string | null;
  theme_color: string;
  is_active: boolean;
  created_at: string;
};

export type Category = {
  id: string;
  store_id: string;
  name: string;
  created_at?: string;
};

export type Product = {
  id: string;
  store_id: string;
  category_id: string | null;
  name: string;
  description: string | null;
  price: number;
  discount_price: number | null;
  stock: number;
  sku: string | null;
  image_url: string | null;
  is_available: boolean;
  created_at: string;
  categories?: { name: string } | null;
};

export type OrderItem = {
  product_id: string;
  name: string;
  price: number;
  qty: number;
  image_url?: string | null;
};

export type OrderStatus = 'pending' | 'completed' | 'cancelled';

export type Order = {
  id: string;
  store_id: string;
  buyer_name: string;
  buyer_phone: string;
  buyer_address: string;
  notes: string | null;
  items_json: OrderItem[];
  total_amount: number;
  status: OrderStatus;
  created_at: string;
};

export type TransactionType = 'income' | 'expense';

export type Transaction = {
  id: string;
  store_id: string;
  order_id: string | null;
  type: TransactionType;
  category: string;
  description: string | null;
  amount: number;
  transaction_date: string;
  created_at: string;
};
