import { MemberIcon } from "@/components/admin/PersonalTable";

export default function PersonalFilters({ memberFilter, toggleMemberFilter, stats, memberSearch, setMemberSearch }) {
  const options = [
    ["Active", "ACTIVE", stats.active],
    ["Inactive", "INACTIVE", stats.inactive],
    ["Trash Active", "TRASH_ACTIVE", stats.trashActive],
    ["Non-Trash", "TRASH_INACTIVE", stats.trashInactive],
  ];
  return <>
    <div className="member-filters">
      {options.map(([label, value, count]) => <button key={value} type="button" className="member-filter" aria-pressed={memberFilter === value} onClick={() => toggleMemberFilter(value)}>
        <span>{label}</span><span className="member-filter-count"><strong>{count ?? 0}</strong><MemberIcon name="filter"/></span>
      </button>)}
    </div>
    <label className="member-search"><MemberIcon name="search"/><input type="search" aria-label="Search house or name" placeholder="Search house or name" value={memberSearch} onChange={event => setMemberSearch(event.target.value)}/></label>
  </>;
}
