import { supabase } from "../lib/supabase";

export type CartProduct = {
  id: string;
  name: string;
  price: number | string;
  image_url: string | null;
  stock: number;
  status: string;
};

export type CartItem = {
  id: string;
  quantity: number;
  products: CartProduct | null;
};

export async function getCart(): Promise<CartItem[]> {
  const { data, error } = await supabase
    .from("cart_items")
    .select(`
      id,
      quantity,
      created_at,
      products (
        id,
        name,
        price,
        image_url,
        stock,
        status
      )
    `)
    .order("created_at", { ascending: false });

  if (error) throw error;
  return (data ?? []) as unknown as CartItem[];
}

export async function addToCart(productId: string): Promise<void> {
  const { data: { user }, error: userError } = await supabase.auth.getUser();
  if (userError) throw userError;
  if (!user) throw new Error("Please log in first.");

  const { data: product, error: productError } = await supabase
    .from("products")
    .select("id, stock, status")
    .eq("id", productId)
    .eq("status", "active")
    .maybeSingle();

  if (productError) throw productError;
  if (!product) throw new Error("This product is no longer available.");
  if (product.stock < 1) throw new Error("This product is out of stock.");

  const { data: existing, error: findError } = await supabase
    .from("cart_items")
    .select("id, quantity")
    .eq("user_id", user.id)
    .eq("product_id", productId)
    .maybeSingle();

  if (findError) throw findError;
  if (existing && existing.quantity >= product.stock) {
    throw new Error("Your cart already has all available stock for this product.");
  }

  if (existing) {
    const { error } = await supabase
      .from("cart_items")
      .update({ quantity: existing.quantity + 1 })
      .eq("id", existing.id)
      .eq("user_id", user.id);
    if (error) throw error;
    return;
  }

  const { error } = await supabase
    .from("cart_items")
    .insert({ user_id: user.id, product_id: productId, quantity: 1 });
  if (error) throw error;
}

export async function updateCartQuantity(cartItemId: string, quantity: number): Promise<void> {
  if (!Number.isInteger(quantity) || quantity < 1) throw new Error("Invalid quantity.");

  const { error } = await supabase
    .from("cart_items")
    .update({ quantity })
    .eq("id", cartItemId);
  if (error) throw error;
}

export async function removeFromCart(cartItemId: string): Promise<void> {
  const { error } = await supabase
    .from("cart_items")
    .delete()
    .eq("id", cartItemId);
  if (error) throw error;
}
