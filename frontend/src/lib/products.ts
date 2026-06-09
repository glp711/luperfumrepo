import { seedProducts } from "@/data/seed-products";
import { getSupabaseBrowserClient, hasSupabaseConfig } from "@/lib/supabase";
import type { Product } from "@/types/product";

export async function getInitialProducts(): Promise<Product[]> {
  if (!hasSupabaseConfig()) {
    return seedProducts;
  }

  const supabase = getSupabaseBrowserClient();
  if (!supabase) {
    return seedProducts;
  }

  const { data, error } = await supabase
    .from("products")
    .select(
      "id,number,page,name,price,price_number,status,variants,skus,link,image,type,size,aroma",
    )
    .eq("active", true)
    .order("number", { ascending: true });

  if (error || !data?.length) {
    console.warn("Using seed products because Supabase products are unavailable", error);
    return seedProducts;
  }

  return data.map((item) => ({
    id: String(item.id),
    number: Number(item.number),
    page: Number(item.page ?? 0),
    name: item.name,
    price: item.price,
    priceNumber: Number(item.price_number),
    status: item.status,
    variants: Number(item.variants ?? 1),
    skus: item.skus ?? "",
    link: item.link ?? "",
    image: item.image ?? "",
    type: item.type ?? "Perfumaria",
    size: item.size ?? "Outro",
    aroma: item.aroma ?? "Assinatura",
  }));
}

export function formatCurrency(value: number) {
  return new Intl.NumberFormat("pt-BR", {
    style: "currency",
    currency: "BRL",
  }).format(value);
}

export function uniqueProductValues(products: Product[], key: keyof Product) {
  return Array.from(new Set(products.map((item) => String(item[key])).filter(Boolean))).sort(
    (a, b) => a.localeCompare(b, "pt-BR"),
  );
}
