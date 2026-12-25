import { useEffect, useState } from "react";
import { getShopProduct, ShopProduct } from "@/lib/shopProducts";

export function useShopProduct(id?: string) {
  const [product, setProduct] = useState<ShopProduct | null>(null);
  const [loading, setLoading] = useState(!!id);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!id) return;
    let alive = true;
    setLoading(true);
    setError(null);
    getShopProduct(id)
      .then((p) => alive && setProduct(p))
      .catch((e) => alive && setError(e?.message ?? "Could not load the product"))
      .finally(() => alive && setLoading(false));
    return () => {
      alive = false;
    };
  }, [id]);

  return { product, loading, error };
}
