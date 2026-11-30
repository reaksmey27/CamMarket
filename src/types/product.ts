export type Product = {
  id: string;
  seller_id: string;
  name: string;
  description: string | null;
  price: number | string;
  stock: number;
  image_url: string | null;
  category_id: number | null;
  category?: { name: string } | null;
  status: string;
  created_at: string;
};
