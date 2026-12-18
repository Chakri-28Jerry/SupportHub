import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { StatusBadge, PriorityBadge } from './Badges';
import { formatDate } from '../utils/constants';

export function DashboardCard({ label, value, tone = 'blue', icon }) {
  return (
    <div className={`stat-card tone-${tone}`}>
      <div className="stat-icon">{icon}</div>
      <div>
        <div className="stat-value">{value ?? '—'}</div>
        <div className="stat-label">{label}</div>
      </div>
    </div>
  );
}

export function SearchBar({ value = '', onSearch, placeholder = 'Search tickets…' }) {
  const [text, setText] = useState(value);
  useEffect(() => setText(value), [value]);
  // Debounce so we don't query on every keystroke.
  useEffect(() => {
    if (text === value) return undefined;
    const t = setTimeout(() => onSearch(text), 400);
    return () => clearTimeout(t);
  }, [text]); // eslint-disable-line react-hooks/exhaustive-deps
  return (
    <input
      type="search"
      className="input search-input"
      placeholder={placeholder}
      value={text}
      onChange={(e) => setText(e.target.value)}
      aria-label="Search"
    />
  );
}

export function Pagination({ pagination, onPage }) {
  if (!pagination || pagination.totalPages <= 1) return null;
  const { page, totalPages, total } = pagination;
  return (
    <div className="pagination">
      <span className="muted">
        Page {page} of {totalPages} · {total} total
      </span>
      <div>
        <button type="button" className="btn btn-sm btn-outline" disabled={page <= 1} onClick={() => onPage(page - 1)}>
          ← Prev
        </button>{' '}
        <button type="button" className="btn btn-sm btn-outline" disabled={page >= totalPages} onClick={() => onPage(page + 1)}>
          Next →
        </button>
      </div>
    </div>
  );
}

/** Read-only ticket table. `showOwner` adds the submitter column (admin views). */
export function TicketTable({ tickets, showOwner = false }) {
  return (
    <div className="table-wrap">
      <table className="table">
        <thead>
          <tr>
            <th>ID</th>
            <th>Title</th>
            {showOwner && <th>Submitted by</th>}
            <th>Category</th>
            <th>Priority</th>
            <th>Status</th>
            <th>Created</th>
          </tr>
        </thead>
        <tbody>
          {tickets.map((t) => (
            <tr key={t._id}>
              <td className="mono">{t.ticketId}</td>
              <td>
                <Link to={`/tickets/${t._id}`} className="link">
                  {t.title}
                </Link>
              </td>
              {showOwner && <td>{t.createdBy?.username || '—'}</td>}
              <td>{t.category}</td>
              <td>
                <PriorityBadge priority={t.priority} />
              </td>
              <td>
                <StatusBadge status={t.status} />
              </td>
              <td>{formatDate(t.createdAt)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
