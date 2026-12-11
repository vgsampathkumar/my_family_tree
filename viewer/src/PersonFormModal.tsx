import { useState, type CSSProperties } from "react";
import type { Gotra, NewPersonInput } from "./graphTypes";

const modalBackdrop: CSSProperties = {
  position: "fixed",
  inset: 0,
  background: "rgba(0,0,0,0.35)",
  display: "flex",
  alignItems: "center",
  justifyContent: "center",
  zIndex: 20,
};

const modalBox: CSSProperties = {
  background: "#fff",
  borderRadius: 8,
  padding: 20,
  width: 360,
  boxShadow: "0 4px 24px rgba(0,0,0,0.25)",
  display: "flex",
  flexDirection: "column",
  gap: 10,
};

export function PersonFormModal({
  title,
  gotras,
  onSubmit,
  onCancel,
}: {
  title: string;
  gotras: Record<string, Gotra>;
  onSubmit: (person: NewPersonInput) => void;
  onCancel: () => void;
}) {
  const [name, setName] = useState("");
  const [gender, setGender] = useState("");
  const [gotra, setGotra] = useState("");
  const [uncertain, setUncertain] = useState(false);
  const [deceased, setDeceased] = useState(false);

  function submit() {
    if (!name.trim()) return;
    onSubmit({
      name: name.trim(),
      ...(gender ? { gender } : {}),
      ...(gotra ? { gotra } : {}),
      ...(uncertain ? { uncertain: true } : {}),
      ...(deceased ? { deceased: true } : {}),
    });
  }

  return (
    <div style={modalBackdrop} onClick={onCancel}>
      <div style={modalBox} onClick={(e) => e.stopPropagation()}>
        <h3 style={{ margin: 0 }}>{title}</h3>
        <label style={{ fontSize: 12, fontWeight: 600 }}>
          Name
          <input autoFocus type="text" value={name} onChange={(e) => setName(e.target.value)} style={{ width: "100%", padding: 6, marginTop: 2 }} />
        </label>
        <label style={{ fontSize: 12, fontWeight: 600 }}>
          Gender
          <select value={gender} onChange={(e) => setGender(e.target.value)} style={{ width: "100%", padding: 6, marginTop: 2 }}>
            <option value="">— unspecified —</option>
            <option value="male">Male</option>
            <option value="female">Female</option>
            <option value="other">Other</option>
          </select>
        </label>
        <label style={{ fontSize: 12, fontWeight: 600 }}>
          Gothram
          <select value={gotra} onChange={(e) => setGotra(e.target.value)} style={{ width: "100%", padding: 6, marginTop: 2 }}>
            <option value="">— none —</option>
            {Object.entries(gotras).map(([id, g]) => (
              <option key={id} value={id}>
                {g.name}
              </option>
            ))}
          </select>
        </label>
        <label style={{ display: "flex", alignItems: "center", gap: 6, fontSize: 13 }}>
          <input type="checkbox" checked={uncertain} onChange={(e) => setUncertain(e.target.checked)} />
          Uncertain
        </label>
        <label style={{ display: "flex", alignItems: "center", gap: 6, fontSize: 13 }}>
          <input type="checkbox" checked={deceased} onChange={(e) => setDeceased(e.target.checked)} />
          Deceased
        </label>
        <div style={{ display: "flex", justifyContent: "flex-end", gap: 8, marginTop: 8 }}>
          <button onClick={onCancel}>Cancel</button>
          <button onClick={submit} disabled={!name.trim()}>
            Add
          </button>
        </div>
      </div>
    </div>
  );
}
