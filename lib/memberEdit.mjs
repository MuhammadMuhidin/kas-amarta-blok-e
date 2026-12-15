export function fieldValue(person, field) { const value=String(person?.[field] ?? "").trim(); return field==="join_date"?value.slice(0,10):value; }

export function getMemberChanges(original,draft) { return ["active","trash","join_date"].filter(field=>fieldValue(draft,field)!==fieldValue(original,field)); }

export function validateMemberChanges(original,draft) { const changes=getMemberChanges(original,draft); if(!changes.length)return "No changes to save."; for(const field of changes){const value=fieldValue(draft,field);if(field==="join_date"){if(!/^\d{4}-\d{2}-\d{2}$/.test(value))return "Select a valid Join Date.";const date=new Date(value+"T00:00:00Z");if(!Number.isFinite(date.getTime())||date.toISOString().slice(0,10)!==value)return "Select a valid Join Date.";}else if(!["Y","N"].includes(value))return `Select Yes or No for ${field==="active"?"Active":"Trash"}.`;}return ""; }

export function readMemberDraft(formData,fallback) { return Object.fromEntries(["active","trash","join_date"].map(field=>[field,String(formData.get(field)??fieldValue(fallback,field)).trim()])); }
