import { supabase } from "../lib/supabase";
import type { Product } from "../types/product";

export async function searchProducts(keyword: string): Promise<Product[]> {
  const cleanKeyword = keyword.trim();
  if (!cleanKeyword) return [];

  const { data, error } = await supabase
    .from("products")
    .select("*")
    .eq("status", "active")
    .ilike("name", `%${cleanKeyword}%`)
    .order("created_at", { ascending: false });

  if (error) throw error;
  return (data ?? []) as Product[];
}
