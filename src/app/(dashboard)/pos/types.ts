export type Category = {
  id: string;
  name: string;
  slug: string;
};

export type Variant = {
  id: string;
  product_id: string;
  sku: string;
  attributes: Record<string, unknown>;
  price: number;
  stock: number;
  reserved_stock: number;
  available_stock: number;
  is_active: boolean;
};

export type PosProduct = {
  id: string;
  name: string;
  category_id: string | null;
  category_name: string | null;
  brand_name: string | null;
  is_active: boolean;
  variants: Variant[];
  min_price: number;
  total_available: number;
  image_url?: string | null;
};

export type CartItem = {
  variant_id: string;
  product_id: string;
  product_name: string;
  variant_description: string;
  sku: string;
  unit_price: number;
  unit_cost: number;
  quantity: number;
  available_stock: number;
};
