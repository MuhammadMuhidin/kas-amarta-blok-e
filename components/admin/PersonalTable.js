"use client";

import { useEffect, useRef, useState } from "react";
import LoadingButtonContent from "@/components/admin/LoadingButtonContent";
import { fieldValue, getMemberChanges, readMemberDraft, validateMemberChanges } from "@/lib/memberEdit.mjs";

const fields = ["active", "trash", "join_date"];
const labels = { active: "Active", trash: "Trash", join_date: "Join Date" };

function formatDate(value) {
  const date = String(value || "").slice(0, 10);
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) return "—";
  const parsed = new Date(date + "T00:00:00Z");
  if (Number.isNaN(parsed.getTime())) return "—";
  return new Intl.DateTimeFormat("en-GB", {
    day: "2-digit", month: "short", year: "numeric", timeZone: "UTC",
  }).format(parsed);
}

export function MemberIcon({ name, ...props }) {
  const paths = {
    edit: <><path d="m13.5 6.5 4 4M4 20l4.5-1 11-11a2.8 2.8 0 0 0-4-4l-11 11L4 20Z"/></>,
    chevron: <path d="m9 6 6 6-6 6"/>,
    calendar: <><rect x="3" y="5" width="18" height="16" rx="2"/><path d="M16 3v4M8 3v4M3 10h18"/></>,
    trash: <><path d="M3 6h18M8 6V3h8v3M5 6l1 15h12l1-15M10 10v7M14 10v7"/></>,
    search: <><circle cx="10.5" cy="10.5" r="6.5"/><path d="m16 16 5 5"/></>,
    filter: <path d="M4 7h16M7 12h10M10 17h4"/>,
    close: <path d="m6 6 12 12M18 6 6 18"/>,
  };
  return <svg aria-hidden="true" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" {...props}>{paths[name]}</svg>;
}

function MemberStatus({ person, upcoming }) {
  return <span className="member-status-group">
    <span className={`member-pill ${person.active === "Y" ? "member-pill-active" : "member-pill-inactive"}`}>
      {person.active === "Y" ? "Active" : person.active === "N" ? "Inactive" : "Unknown"}
    </span>
    {upcoming && <span className="member-pill member-pill-upcoming">Upcoming</span>}
  </span>;
}

function TrashValue({ person }) {
  return <span className={person.trash === "Y" ? "member-trash-yes" : "member-trash-no"}>
    {person.trash === "Y" ? "Yes" : person.trash === "N" ? "No" : "—"}
  </span>;
}

function EditMemberDialog({ person, onUpdateMember, onDismiss }) {
  const dialogRef = useRef(null);
  const busyRef = useRef(false);
  const savedRef = useRef(false);
  const [original, setOriginal] = useState(person);
  const [draft, setDraft] = useState(() => Object.fromEntries(fields.map(field => [field, fieldValue(person, field)])));
  const [confirming, setConfirming] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const changes = getMemberChanges(original, draft);

  useEffect(() => {
    const dialog = dialogRef.current;
    dialog.showModal();
    return () => { if (dialog.open) dialog.close(); };
  }, []);

  function dismiss() {
    if (busyRef.current) return;
    dialogRef.current?.close();
    onDismiss(savedRef.current);
  }

  async function save() {
    if (busyRef.current) return;
    const validationError = validateMemberChanges(original, draft);
    if (validationError) {
      setError(validationError);
      setConfirming(false);
      return;
    }
    busyRef.current = true;
    setSaving(true);
    setError("");
    let updated = { ...original };
    try {
      for (const field of changes) {
        await onUpdateMember(updated, field, draft[field]);
        updated = { ...updated, [field]: draft[field] };
        savedRef.current = true;
        setOriginal(updated);
      }
      dialogRef.current?.close();
      onDismiss(true);
    } catch (err) {
      setError((savedRef.current ? "Some changes were saved. " : "") + (err.message || "Unable to save remaining changes. Please try again."));
      setConfirming(false);
    } finally {
      busyRef.current = false;
      setSaving(false);
    }
  }

  function handleSubmit(event) {
    event.preventDefault();
    if (busyRef.current) return;
    if (confirming) {
      void save();
      return;
    }
    // Read the native controls rather than relying on React date change events.
    const form = event.currentTarget;
    const nextDraft = readMemberDraft(new FormData(form), draft);
    const dateInput = form.elements.namedItem("join_date");
    const validationError = dateInput?.validity.badInput ? "Select a valid Join Date." : validateMemberChanges(original, nextDraft);
    setDraft(nextDraft);
    setError(validationError);
    if (!validationError) setConfirming(true);
  }

  return (
    <dialog ref={dialogRef} className="member-edit-dialog" aria-labelledby="member-edit-title"
      onCancel={event => { event.preventDefault(); dismiss(); }}>
      <form onSubmit={handleSubmit} noValidate className="member-edit-form">
        <div className="member-edit-header">
          <h3 id="member-edit-title">{confirming ? "Confirm Change" : "Edit Member"}</h3>
          <button type="button" className="member-icon-button" aria-label="Close" onClick={dismiss} disabled={saving}><MemberIcon name="close"/></button>
        </div>
        <div className="member-edit-identity"><strong>{person.name}</strong><small>{person.house} · ID {person.id}</small></div>
        {error && <p role="alert" className="member-edit-error">{error}</p>}
        {confirming ? (
          <div className="member-confirm-changes">
            <p>Confirm the following changes for {person.name}:</p>
            {changes.map(field => <div key={field}><strong>{labels[field]}</strong><span>{field === "join_date" ? formatDate(fieldValue(original, field)) : fieldValue(original, field) || "—"} → {field === "join_date" ? formatDate(draft[field]) : draft[field]}</span></div>)}
          </div>
        ) : (
          <>
            {["active", "trash"].map(field => <fieldset key={field} className="member-edit-field" disabled={saving}>
              <legend>{labels[field]}</legend>
              <div className="member-radio-options">{["Y", "N"].map(value => <label key={value}><input type="radio" name={field} value={value} defaultChecked={draft[field] === value}/>{value === "Y" ? "Yes" : "No"}</label>)}</div>
            </fieldset>)}
            <label className="member-edit-date">Join Date
              <input type="date" name="join_date" className="admin-input" defaultValue={draft.join_date} disabled={saving}/>
            </label>
          </>
        )}
        <div className="member-edit-actions">
          <button type="button" className="member-secondary" disabled={saving} onClick={() => confirming ? setConfirming(false) : dismiss()}>{confirming ? "Back" : "Cancel"}</button>
          <button type="submit" className="member-primary" disabled={saving}>
            <LoadingButtonContent loading={saving} loadingText="Saving...">{confirming ? "Continue" : "Save Changes"}</LoadingButtonContent>
          </button>
        </div>
      </form>
    </dialog>
  );
}

export default function PersonalTable({ rows, rowClassName, onUpdateMember, onRefresh }) {
  const [editing, setEditing] = useState(null);
  const upcoming = (person, index) => rowClassName?.(person, index) === "admin-row-new-active";
  function dismiss(changed) {
    setEditing(null);
    if (changed) void onRefresh?.();
  }
  return (
    <div className="member-results">
      <div className="member-desktop">
        <table className="member-table">
          <colgroup><col className="member-col-house"/><col/><col className="member-col-trash"/><col className="member-col-status"/><col className="member-col-date"/><col className="member-col-edit"/></colgroup>
          <thead><tr><th scope="col">House</th><th scope="col">Member</th><th scope="col">Trash</th><th scope="col">Active</th><th scope="col">Join Date</th><th scope="col"><span className="member-sr-only">Edit</span></th></tr></thead>
          <tbody>{rows.map((person, index) => <tr key={person.id}>
            <td className="member-house-text">{person.house}</td>
            <td><strong className="member-name">{person.name}</strong><small className="member-id">ID {person.id}</small></td>
            <td><TrashValue person={person}/></td>
            <td><MemberStatus person={person} upcoming={upcoming(person, index)}/></td>
            <td>{formatDate(person.join_date)}</td>
            <td>{onUpdateMember && <button type="button" className="member-icon-button" aria-label={`Edit ${person.name}`} onClick={() => setEditing(person)}><MemberIcon name="edit"/></button>}</td>
          </tr>)}</tbody>
        </table>
      </div>
      <ul className="member-mobile" aria-label="Member List">
        {rows.map((person, index) => <li key={person.id}>
          <button type="button" className="member-list-row" onClick={() => setEditing(person)} disabled={!onUpdateMember} aria-label={`Edit ${person.name}, house ${person.house}`}>
            <span className="member-list-top">
              <span className="member-house-chip">{person.house}</span>
              <span className="member-identity"><strong className="member-name">{person.name}</strong><small className="member-id">ID {person.id}</small></span>
              <MemberStatus person={person} upcoming={upcoming(person, index)}/>
            </span>
            <span className="member-list-meta">
              <span><MemberIcon name="trash"/>Trash: <TrashValue person={person}/></span>
              <span className="member-list-date"><MemberIcon name="calendar"/>{formatDate(person.join_date)}<MemberIcon name="chevron"/></span>
            </span>
          </button>
        </li>)}
      </ul>
      {editing && <EditMemberDialog person={editing} onUpdateMember={onUpdateMember} onDismiss={dismiss}/>}
    </div>
  );
}
