import { useEffect, useState } from "react";

// Two brand names for the same app, chosen to resonate locally: "Paramparai"
// (Tamil for lineage/tradition) for Tamil Nadu / Tamil-speaking users, and
// "Vamsavali" (the Sanskrit term for a genealogical record) everywhere else.
export type BrandName = "Paramparai" | "Vamsavali";

const STORAGE_KEY = "family-tree-brand-override";

function detectDefaultBrand(): BrandName {
  if (typeof navigator === "undefined") return "Vamsavali";
  const languages = navigator.languages ?? [navigator.language];
  const isTamil = languages.some((l) => l?.toLowerCase().startsWith("ta"));
  return isTamil ? "Paramparai" : "Vamsavali";
}

export function useBrand(): [BrandName, (brand: BrandName) => void] {
  const [brand, setBrandState] = useState<BrandName>(() => {
    const stored = typeof localStorage !== "undefined" ? localStorage.getItem(STORAGE_KEY) : null;
    return stored === "Paramparai" || stored === "Vamsavali" ? stored : detectDefaultBrand();
  });

  useEffect(() => {
    document.title = `${brand} — Family Tree`;
  }, [brand]);

  function setBrand(next: BrandName) {
    localStorage.setItem(STORAGE_KEY, next);
    setBrandState(next);
  }

  return [brand, setBrand];
}
