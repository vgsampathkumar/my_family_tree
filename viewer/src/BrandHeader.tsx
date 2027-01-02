import type { ReactNode } from "react";
import type { BrandName } from "./branding";

const TAGLINE: Record<BrandName, string> = {
  Paramparai: "உங்கள் குடும்ப மரம்",
  Vamsavali: "वंशावली — आपके परिवार का वंश वृक्ष",
};
const OTHER: Record<BrandName, BrandName> = { Paramparai: "Vamsavali", Vamsavali: "Paramparai" };

/** Top bar (Phase 12 shell): brand mark + name, optional tree context and
 * actions rendered by App. Brand toggle stays one click, quiet. */
export function BrandHeader({
  brand,
  onSetBrand,
  context,
  children,
}: {
  brand: BrandName;
  onSetBrand: (brand: BrandName) => void;
  context?: ReactNode;
  children?: ReactNode;
}) {
  return (
    <header className="topbar">
      <div className="brand">
        <span className="brand-mark" aria-hidden="true">❦</span>
        <span>
          <span className="brand-name">{brand}</span>
          <span className="brand-tagline">{TAGLINE[brand]}</span>
        </span>
        <button
          className="brand-toggle"
          onClick={() => onSetBrand(OTHER[brand])}
          title="Switch display name"
          aria-label={`Show as ${OTHER[brand]} instead`}
        >
          {OTHER[brand]}
        </button>
      </div>
      {context}
      {children}
    </header>
  );
}
