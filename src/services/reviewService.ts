import { supabase } from "../lib/supabase";

export type ProductReview = {
  id: string;
  product_id: string;
  rating: number;
  comment: string | null;
  created_at: string;
};

export async function getProductReviews(productId: string): Promise<ProductReview[]> {
  const { data, error } = await supabase
    .from("reviews")
    .select("id, product_id, rating, comment, created_at")
    .eq("product_id", productId)
    .order("created_at", { ascending: false });

  if (error) throw error;
  return (data ?? []) as ProductReview[];
}

export async function addReview(productId: string, rating: number, comment: string): Promise<void> {
  if (!Number.isInteger(rating) || rating < 1 || rating > 5) {
    throw new Error("Choose a rating from 1 to 5 stars.");
  }

  const cleanComment = comment.trim();
  if (!cleanComment) throw new Error("Please write a review.");
  if (cleanComment.length > 1000) throw new Error("Reviews must be 1,000 characters or fewer.");

  const { data: { user }, error: userError } = await supabase.auth.getUser();
  if (userError) throw userError;
  if (!user) throw new Error("Please log in first.");

  const { error } = await supabase.from("reviews").insert({
    user_id: user.id,
    product_id: productId,
    rating,
    comment: cleanComment,
  });

  if (error) throw error;
}
