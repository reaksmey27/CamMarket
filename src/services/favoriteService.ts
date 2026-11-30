import { supabase } from "../lib/supabase";

export type FavoriteProduct = {
  id: string;
  name: string;
  price: number | string;
  image_url: string | null;
  status: string;
};

export type Favorite = {
  id: string;
  product_id: string;
  products: FavoriteProduct | null;
};

async function requireUserId(): Promise<string> {
  const { data: { user }, error } = await supabase.auth.getUser();
  if (error) throw error;
  if (!user) throw new Error("Please log in first.");
  return user.id;
}

export async function getFavorites(): Promise<Favorite[]> {
  const { data, error } = await supabase
    .from("favorites")
    .select(`
      id,
      product_id,
      created_at,
      products (
        id,
        name,
        price,
        image_url,
        status
      )
    `)
    .order("created_at", { ascending: false });

  if (error) throw error;
  return (data ?? []) as unknown as Favorite[];
}

export async function getFavoriteProductIds(): Promise<string[]> {
  const { data, error } = await supabase
    .from("favorites")
    .select("product_id");

  if (error) throw error;
  return (data ?? []).map((favorite) => favorite.product_id);
}

export async function addFavorite(productId: string): Promise<void> {
  const userId = await requireUserId();
  const { error } = await supabase
    .from("favorites")
    .insert({ user_id: userId, product_id: productId });

  if (error) throw error;
}

export async function removeFavorite(productId: string): Promise<void> {
  const userId = await requireUserId();
  const { error } = await supabase
    .from("favorites")
    .delete()
    .eq("user_id", userId)
    .eq("product_id", productId);

  if (error) throw error;
}
