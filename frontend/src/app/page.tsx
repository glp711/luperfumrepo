import { Storefront } from "@/components/storefront";
import { seedProducts } from "@/data/seed-products";

export default function HomePage() {
  return <Storefront products={seedProducts} />;
}
