import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { adminApi, getErrorMessage } from '../services/api';
import { useToast } from '../context/ToastContext';
import { DashboardCard, Pagination, SearchBar, TicketTable } from '../components/UI';
import { PriorityBadge } from '../components/Badges';
import { EmptyState, ErrorMessage, Loader } from '../components/Feedback';
import TicketFilters from '../components/TicketFilters';
import { PRIORITIES, STATUSES, formatDate } from '../utils/constants';

export function AdminDashboard() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      setData(await adminApi.dashboard());
    } catch (e) {
      setError(getErrorMessage(e));
    } finally {
      setLoading(false);
    }
  }, []);
  useEffect(() => {
    load();
  }, [load]);

  if (loading) return <Loader />;
  if (error) return <ErrorMessage message={error} onRetry={load} />;
  const s = data.stats;
  return (
    <>
      <div className="page-head">
        <div>
          <h1>Admin dashboard</h1>
          <p className="muted">Live overview of all support activity.</p>
        </div>
        <Link to="/admin/tickets" className="btn btn-primary">Manage tickets</Link>
      </div>
      <div className="stat-grid">
        <DashboardCard label="Total tickets" value={s.total} icon="🎫" />
        <DashboardCard label="Pending" value={s.pending} tone="amber" icon="⏳" />
        <DashboardCard label="In progress" value={s.inProgress} tone="indigo" icon="🔧" />
        <DashboardCard label="Resolved" value={s.resolved} tone="green" icon="✅" />
        <DashboardCard label="High priority (open)" value={s.highPriority} tone="red" icon="🔥" />
        <DashboardCard label="Registered users" value={s.users} tone="teal" icon="👥" />
      </div>
      <section className="card">
        <div className="card-head">
          <h3>Latest tickets</h3>
          <Link to="/admin/tickets" className="link">View all</Link>
        </div>
        {data.recentTickets.length === 0 ? <EmptyState title="No tickets yet" text="Tickets submitted by users will appear here." /> : <TicketTable tickets={data.recentTickets} showOwner />}
      </section>
    </>
  );
}

export function ManageTickets() {
  const toast = useToast();
  const [filters, setFilters] = useState({ search: '', status: '', priority: '', assignedTo: '', page: 1 });
  const [data, setData] = useState({ tickets: [], pagination: null });
  const [admins, setAdmins] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [busyId, setBusyId] = useState(null);

  useEffect(() => {
    adminApi.users({ role: 'admin', limit: 100 }).then((d) => setAdmins(d.users)).catch(() => {});
  }, []);

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const q = { page: filters.page, limit: 10 };
      ['search', 'status', 'priority', 'assignedTo'].forEach((k) => filters[k] && (q[k] = filters[k]));
      setData(await adminApi.tickets(q));
    } catch (e) {
      setError(getErrorMessage(e));
    } finally {
      setLoading(false);
    }
  }, [filters]);
  useEffect(() => {
    load();
  }, [load]);

  const update = async (id, fn, msg) => {
    setBusyId(id);
    try {
      const { ticket } = await fn();
      setData((d) => ({ ...d, tickets: d.tickets.map((t) => (t._id === id ? ticket : t)) }));
      toast.success(msg);
    } catch (e) {
      toast.error(getErrorMessage(e));
    } finally {
      setBusyId(null);
    }
  };

  const assignFilter = (
    <select className="input" value={filters.assignedTo} onChange={(e) => setFilters({ ...filters, assignedTo: e.target.value, page: 1 })} aria-label="Filter by assignee">
      <option value="">Any assignee</option>
      <option value="unassigned">Unassigned</option>
      {admins.map((a) => <option key={a._id} value={a._id}>{a.username}</option>)}
    </select>
  );

  return (
    <>
      <div className="page-head"><h1>Manage tickets</h1></div>
      <section className="card">
        <TicketFilters filters={filters} onChange={setFilters} extra={assignFilter} />
        <ErrorMessage message={error} onRetry={load} />
        {loading ? <Loader /> : !error && data.tickets.length === 0 ? (
          <EmptyState title="No tickets found" text="Try changing the search or filters." />
        ) : (
          <>
            <div className="table-wrap">
              <table className="table">
                <thead>
                  <tr><th>ID</th><th>Title</th><th>User</th><th>Priority</th><th>Status</th><th>Assigned</th><th>Created</th><th /></tr>
                </thead>
                <tbody>
                  {data.tickets.map((t) => (
                    <tr key={t._id}>
                      <td className="mono">{t.ticketId}</td>
                      <td><Link to={`/tickets/${t._id}`} className="link">{t.title}</Link></td>
                      <td>{t.createdBy?.username || '—'}</td>
                      <td>
                        <select className="input input-sm" disabled={busyId === t._id} value={t.priority} onChange={(e) => update(t._id, () => adminApi.setPriority(t._id, e.target.value), 'Priority updated')} aria-label="Priority">
                          {PRIORITIES.map((p) => <option key={p}>{p}</option>)}
                        </select>
                      </td>
                      <td>
                        <select className="input input-sm" disabled={busyId === t._id} value={t.status} onChange={(e) => update(t._id, () => adminApi.setStatus(t._id, e.target.value), 'Status updated')} aria-label="Status">
                          {STATUSES.map((s) => <option key={s}>{s}</option>)}
                        </select>
                      </td>
                      <td>
                        <select className="input input-sm" disabled={busyId === t._id} value={t.assignedTo?._id || ''} onChange={(e) => update(t._id, () => adminApi.assign(t._id, e.target.value || null), 'Assignment updated')} aria-label="Assignee">
                          <option value="">Unassigned</option>
                          {admins.map((a) => <option key={a._id} value={a._id}>{a.username}</option>)}
                        </select>
                      </td>
                      <td>{formatDate(t.createdAt)}</td>
                      <td className="nowrap">
                        {t.status !== 'Resolved' && (
                          <button type="button" className="btn btn-sm btn-success" disabled={busyId === t._id} onClick={() => update(t._id, () => adminApi.setStatus(t._id, 'Resolved'), 'Ticket resolved')}>Resolve</button>
                        )}{' '}
                        <Link to={`/tickets/${t._id}`} className="btn btn-sm btn-outline">Open</Link>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <Pagination pagination={data.pagination} onPage={(page) => setFilters({ ...filters, page })} />
          </>
        )}
      </section>
    </>
  );
}

export function ManageUsers() {
  const [filters, setFilters] = useState({ search: '', role: '', page: 1 });
  const [data, setData] = useState({ users: [], pagination: null });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const q = { page: filters.page, limit: 10 };
      ['search', 'role'].forEach((k) => filters[k] && (q[k] = filters[k]));
      setData(await adminApi.users(q));
    } catch (e) {
      setError(getErrorMessage(e));
    } finally {
      setLoading(false);
    }
  }, [filters]);
  useEffect(() => {
    load();
  }, [load]);

  return (
    <>
      <div className="page-head"><h1>Manage users</h1></div>
      <section className="card">
        <div className="filters">
          <SearchBar value={filters.search} placeholder="Search by name or email…" onSearch={(search) => setFilters({ ...filters, search, page: 1 })} />
          <select className="input" value={filters.role} onChange={(e) => setFilters({ ...filters, role: e.target.value, page: 1 })} aria-label="Filter by role">
            <option value="">All roles</option>
            <option value="user">Users</option>
            <option value="admin">Admins</option>
          </select>
        </div>
        <ErrorMessage message={error} onRetry={load} />
        {loading ? <Loader /> : !error && data.users.length === 0 ? (
          <EmptyState title="No users found" />
        ) : (
          <>
            <div className="table-wrap">
              <table className="table">
                <thead><tr><th>Username</th><th>Email</th><th>Role</th><th>Tickets</th><th>Joined</th></tr></thead>
                <tbody>
                  {data.users.map((u) => (
                    <tr key={u._id}>
                      <td>{u.username}</td>
                      <td>{u.email}</td>
                      <td><span className={`role-tag role-${u.role}`}>{u.role}</span></td>
                      <td>{u.ticketCount}</td>
                      <td>{formatDate(u.createdAt)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <Pagination pagination={data.pagination} onPage={(page) => setFilters({ ...filters, page })} />
          </>
        )}
      </section>
    </>
  );
}
