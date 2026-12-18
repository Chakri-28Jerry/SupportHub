import { PRIORITIES, STATUSES } from '../utils/constants';
import { SearchBar } from './UI';

export default function TicketFilters({ filters, onChange, extra }) {
  const set = (k) => (e) => onChange({ ...filters, [k]: e.target.value, page: 1 });
  return (
    <div className="filters">
      <SearchBar value={filters.search} onSearch={(search) => onChange({ ...filters, search, page: 1 })} />
      <select className="input" value={filters.status} onChange={set('status')} aria-label="Filter by status">
        <option value="">All statuses</option>
        {STATUSES.map((s) => (
          <option key={s}>{s}</option>
        ))}
      </select>
      <select className="input" value={filters.priority} onChange={set('priority')} aria-label="Filter by priority">
        <option value="">All priorities</option>
        {PRIORITIES.map((p) => (
          <option key={p}>{p}</option>
        ))}
      </select>
      {extra}
      <button type="button" className="btn btn-outline" onClick={() => onChange({ search: '', status: '', priority: '', assignedTo: '', page: 1 })}>
        Clear
      </button>
    </div>
  );
}
