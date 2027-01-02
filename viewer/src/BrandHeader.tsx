import type { BrandName } from "./branding";

const TAGLINE: Record<BrandName, string> = {
  Paramparai: "உங்கள் குடும்ப மரம்", // "your family tree" in Tamil
  Vamsavali: "वंशावली — आपके परिवार का वंश वृक्ष", // Hindi: "your family's lineage tree"
};

const OTHER: Record<BrandName, BrandName> = {
  Paramparai: "Vamsavali",
  Vamsavali: "Paramparai",
};

export function BrandHeader({ brand, onSetBrand }: { brand: BrandName; onSetBrand: (brand: BrandName) => void }) {
  return (
    <div
      style={{
        display: "flex",
        alignItems: "center",
        justifyContent: "space-between",
        padding: "6px 14px",
        borderBottom: "1px solid #eee",
        fontSize: 12,
      }}
    >
      <div>
        <strong style={{ fontSize: 14 }}>{brand}</strong>
        <span style={{ color: "#777", marginLeft: 8 }}>{TAGLINE[brand]}</span>
      </div>
      <button onClick={() => onSetBrand(OTHER[brand])} style={{ fontSize: 11 }} title="Switch display name">
        Show as "{OTHER[brand]}" instead
      </button>
    </div>
  );
}
