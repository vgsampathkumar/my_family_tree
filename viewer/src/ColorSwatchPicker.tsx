/** Professional colour picker: preset swatches + fixed-size native input.
 * Native <input type=color> at width:100% renders as a huge stretched oval
 * on iOS Safari, so it is constrained to 44x44 with swatches as primary UI. */
export const GOTRA_PALETTE = [
  "#2563eb", "#16a34a", "#d97706", "#c0392b", "#7d3c98", "#117a8b",
  "#b8860b", "#1f6f4a", "#d35400", "#8e2434", "#2a5d8a", "#5d6d7e",
];

export function ColorSwatchPicker({
  value,
  onChange,
  label = "Colour",
  palette = GOTRA_PALETTE,
}: {
  value: string;
  onChange: (color: string) => void;
  label?: string;
  palette?: string[];
}) {
  const normalized = value.toLowerCase();
  return (
    <div className="color-picker">
      <span className="color-picker-label" id={`cp-${label.replace(/\W+/g, "-")}`}>{label}</span>
      <div className="color-swatches" role="radiogroup" aria-label={label}>
        {palette.map((c) => (
          <button
            key={c}
            type="button"
            role="radio"
            aria-checked={normalized === c}
            aria-label={`Colour ${c}`}
            title={c}
            className={`color-swatch${normalized === c ? " selected" : ""}`}
            style={{ background: c }}
            onClick={() => onChange(c)}
          />
        ))}
        <label className="color-custom" title="Custom colour">
          <input
            type="color"
            value={value}
            onChange={(e) => onChange(e.target.value)}
            aria-label={`${label} — custom`}
          />
          <span aria-hidden="true">+</span>
        </label>
      </div>
    </div>
  );
}
