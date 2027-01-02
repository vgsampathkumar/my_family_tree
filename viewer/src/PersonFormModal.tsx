import { useState, type CSSProperties } from "react";
import { Modal, ModalCloseButton } from "./ui";
import type { Gotra, NewPersonInput } from "./graphTypes";
import { GotraCombobox } from "./GotraCombobox";



const fieldLabel: CSSProperties = { fontSize: 12, fontWeight: 600, display: "block" };
const fieldInput: CSSProperties = { width: "100%", padding: 6, marginTop: 2, boxSizing: "border-box" };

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
  const [firstName, setFirstName] = useState("");
  const [lastName, setLastName] = useState("");
  const [name, setName] = useState("");
  const [nameTouched, setNameTouched] = useState(false);
  const [aka, setAka] = useState("");
  const [gender, setGender] = useState("");
  const [gotraName, setGotraName] = useState("");
  const [surname, setSurname] = useState("");
  const [motherGotra, setMotherGotra] = useState("");
  const [uncertain, setUncertain] = useState(false);
  const [deceased, setDeceased] = useState(false);
  const [dob, setDob] = useState("");
  const [birthStar, setBirthStar] = useState("");
  const [placeOfBirth, setPlaceOfBirth] = useState("");
  const [fatherName, setFatherName] = useState("");
  const [motherName, setMotherName] = useState("");
  const [spouseName, setSpouseName] = useState("");
  const [numberOfKids, setNumberOfKids] = useState("");
  const [numberOfSons, setNumberOfSons] = useState("");
  const [numberOfDaughters, setNumberOfDaughters] = useState("");

  const [triedSubmit, setTriedSubmit] = useState(false);
  const canSubmit = firstName.trim() && gotraName.trim();

  function handleFirstOrLastChange(nextFirst: string, nextLast: string) {
    setFirstName(nextFirst);
    setLastName(nextLast);
    if (!nameTouched) {
      setName(`${nextFirst} ${nextLast}`.trim());
    }
  }

  function toNumber(v: string): number | undefined {
    if (!v.trim()) return undefined;
    const n = Number(v);
    return Number.isFinite(n) ? n : undefined;
  }

  function submit() {
    setTriedSubmit(true);
    if (!canSubmit) return;
    onSubmit({
      name: name.trim() || firstName.trim(),
      firstName: firstName.trim(),
      ...(lastName.trim() ? { lastName: lastName.trim() } : {}),
      ...(aka.trim() ? { aka: aka.trim() } : {}),
      ...(gender ? { gender } : {}),
      gotraName: gotraName.trim(),
      ...(surname.trim() ? { surname: surname.trim() } : {}),
      ...(motherGotra.trim() ? { motherGotra: motherGotra.trim() } : {}),
      ...(uncertain ? { uncertain: true } : {}),
      ...(deceased ? { deceased: true } : {}),
      ...(dob.trim() ? { dob: dob.trim() } : {}),
      ...(birthStar.trim() ? { birthStar: birthStar.trim() } : {}),
      ...(placeOfBirth.trim() ? { placeOfBirth: placeOfBirth.trim() } : {}),
      ...(fatherName.trim() ? { fatherName: fatherName.trim() } : {}),
      ...(motherName.trim() ? { motherName: motherName.trim() } : {}),
      ...(spouseName.trim() ? { spouseName: spouseName.trim() } : {}),
      ...(toNumber(numberOfKids) !== undefined ? { numberOfKids: toNumber(numberOfKids) } : {}),
      ...(toNumber(numberOfSons) !== undefined ? { numberOfSons: toNumber(numberOfSons) } : {}),
      ...(toNumber(numberOfDaughters) !== undefined ? { numberOfDaughters: toNumber(numberOfDaughters) } : {}),
    });
  }

  return (
    <Modal label={title} onClose={onCancel}>
        <h3 style={{ margin: 0 }}>{title}</h3>

        <details open>
          <summary style={{ fontSize: 12, fontWeight: 600, cursor: "pointer" }}>Identity</summary>
          <div style={{ display: "flex", flexDirection: "column", gap: 8, marginTop: 6 }}>
            <label style={fieldLabel}>
              First Name <span style={{ color: "#c0392b" }}>*</span>
              <input
                autoFocus
                type="text"
                value={firstName}
                onChange={(e) => handleFirstOrLastChange(e.target.value, lastName)}
                style={fieldInput}
                aria-invalid={triedSubmit && !firstName.trim()}
                aria-describedby={triedSubmit && !firstName.trim() ? "err-first-name" : undefined}
              />
              {triedSubmit && !firstName.trim() && <span className="field-error" id="err-first-name" role="alert">Please enter a first name.</span>}
            </label>
            <label style={fieldLabel}>
              Last Name
              <input type="text" value={lastName} onChange={(e) => handleFirstOrLastChange(firstName, e.target.value)} style={fieldInput} />
            </label>
            <label style={fieldLabel}>
              Full name (display)
              <input
                type="text"
                value={name}
                onChange={(e) => {
                  setName(e.target.value);
                  setNameTouched(true);
                }}
                style={fieldInput}
              />
            </label>
            <label style={fieldLabel}>
              Alias
              <input type="text" value={aka} onChange={(e) => setAka(e.target.value)} style={fieldInput} />
            </label>
            <label style={fieldLabel}>
              Gothram / Gotra <span style={{ color: "#c0392b" }}>*</span>
              <GotraCombobox
                value={gotraName}
                onChange={setGotraName}
                existingNames={Object.values(gotras).map((g) => g.name)}
              />
              {triedSubmit && !gotraName.trim() && <span className="field-error" role="alert">Please choose a gothram — start typing to search, or type a new one.</span>}
            </label>
            <label style={fieldLabel}>
              Surname / clan <span style={{ fontWeight: 400, color: "#777" }}>(optional — surname is not gotra)</span>
              <input type="text" placeholder="e.g. Sharma, Gupta, Bansal" value={surname} onChange={(e) => setSurname(e.target.value)} style={fieldInput} />
            </label>
            <label style={fieldLabel}>
              Mother's gotra <span style={{ fontWeight: 400, color: "#777" }}>(optional — North Indian 3/4-gotra check)</span>
              <GotraCombobox value={motherGotra} onChange={setMotherGotra} existingNames={Object.values(gotras).map((g) => g.name)} placeholder="Mother's gotra (optional)" ariaLabel="Mother's gotra" />
            </label>
            <label style={fieldLabel}>
              Gender
              <select value={gender} onChange={(e) => setGender(e.target.value)} style={fieldInput}>
                <option value="">— unspecified —</option>
                <option value="male">Male</option>
                <option value="female">Female</option>
                <option value="other">Other</option>
              </select>
            </label>
          </div>
        </details>

        <details>
          <summary style={{ fontSize: 12, fontWeight: 600, cursor: "pointer" }}>Vital stats</summary>
          <div style={{ display: "flex", flexDirection: "column", gap: 8, marginTop: 6 }}>
            <label style={fieldLabel}>
              Date of birth
              <input type="text" placeholder="e.g. 1954 or 12 Jun 1954" value={dob} onChange={(e) => setDob(e.target.value)} style={fieldInput} />
            </label>
            <label style={fieldLabel}>
              Birth star
              <input type="text" value={birthStar} onChange={(e) => setBirthStar(e.target.value)} style={fieldInput} />
            </label>
            <label style={fieldLabel}>
              Place of birth
              <input type="text" value={placeOfBirth} onChange={(e) => setPlaceOfBirth(e.target.value)} style={fieldInput} />
            </label>
            <label style={{ display: "flex", alignItems: "center", gap: 6, fontSize: 13 }}>
              <input type="checkbox" checked={uncertain} onChange={(e) => setUncertain(e.target.checked)} />
              Uncertain
            </label>
            <label style={{ display: "flex", alignItems: "center", gap: 6, fontSize: 13 }}>
              <input type="checkbox" checked={deceased} onChange={(e) => setDeceased(e.target.checked)} />
              Deceased
            </label>
          </div>
        </details>

        <details>
          <summary style={{ fontSize: 12, fontWeight: 600, cursor: "pointer" }}>Family (unlinked text)</summary>
          <p style={{ fontSize: 11, color: "#777", margin: "6px 0" }}>
            Freeform names for now — you can link these to real people later from the Details panel.
          </p>
          <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
            <label style={fieldLabel}>
              Father's name
              <input type="text" value={fatherName} onChange={(e) => setFatherName(e.target.value)} style={fieldInput} />
            </label>
            <label style={fieldLabel}>
              Mother's name
              <input type="text" value={motherName} onChange={(e) => setMotherName(e.target.value)} style={fieldInput} />
            </label>
            <label style={fieldLabel}>
              Spouse name
              <input type="text" value={spouseName} onChange={(e) => setSpouseName(e.target.value)} style={fieldInput} />
            </label>
            <label style={fieldLabel}>
              # of kids
              <input type="number" min={0} value={numberOfKids} onChange={(e) => setNumberOfKids(e.target.value)} style={fieldInput} />
            </label>
            <label style={fieldLabel}>
              # of sons
              <input type="number" min={0} value={numberOfSons} onChange={(e) => setNumberOfSons(e.target.value)} style={fieldInput} />
            </label>
            <label style={fieldLabel}>
              # of daughters
              <input type="number" min={0} value={numberOfDaughters} onChange={(e) => setNumberOfDaughters(e.target.value)} style={fieldInput} />
            </label>
          </div>
        </details>

        <div style={{ display: "flex", justifyContent: "flex-end", gap: 8, marginTop: 8 }}>
          <ModalCloseButton onClick={onCancel}>Cancel</ModalCloseButton>
          <button onClick={submit} aria-disabled={!canSubmit}>
            Add
          </button>
        </div>
    </Modal>
  );
}
