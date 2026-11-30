import { supabase } from "../lib/supabase";

export type Category = {
  id: number;
  name: string;
  slug: string;
};

export async function getCategories(): Promise<Category[]> {
  const { data, error } = await supabase
    .from("categories")
    .select("id, name, slug")
    .order("name", { ascending: true });

  if (error) throw error;
  return (data ?? []) as Category[];
}
