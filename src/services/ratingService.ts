import { supabase } from "../lib/supabase";

export type ProductRatingSummary = {
  average: number;
  count: number;
};

export async function getProductRatings(): Promise<Record<string, ProductRatingSummary>> {
  const { data, error } = await supabase
    .from("reviews")
    .select("product_id, rating");

  if (error) throw error;

  const ratings: Record<string, ProductRatingSummary> = {};
  for (const review of data ?? []) {
    const summary = ratings[review.product_id] ?? { average: 0, count: 0 };
    summary.average += review.rating;
    summary.count += 1;
    ratings[review.product_id] = summary;
  }

  for (const summary of Object.values(ratings)) {
    summary.average /= summary.count;
  }

  return ratings;
}
