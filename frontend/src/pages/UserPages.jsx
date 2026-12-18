import { useCallback, useEffect, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { ticketApi, getErrorMessage } from '../services/api';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { DashboardCard, Pagination, SearchBar, TicketTable } from '../components/UI';
import { EmptyState, ErrorMessage, Loader } from '../components/Feedback';
import TicketForm from '../components/TicketForm';
import TicketFilters from '../components/TicketFilters';

export function UserDashboard() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [stats, setStats] = useState(null);
  const [recent, setRecent] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const [s, r] = await Promise.all([ticketApi.stats(), ticketApi.list({ limit: 5 })]);
      setStats(s.stats);
      setRecent(r.tickets);
    } catch (e) {
      setError(getErrorMessage(e));
    } finally {
      setLoading(false);
    }
  }, []);
  useEffect(() => {
    load();
  }, [load]);

  return (
    <>
      <div className="page-head">
        <div>
          <h1>Hello, {user.username} 👋</h1>
          <p className="muted">Here is an overview of your support tickets.</p>
        </div>
        <Link to="/tickets/new" className="btn btn-primary">
          + New complaint
        </Link>
      </div>
      <ErrorMessage message={error} onRetry={load} />
      {loading ? (
        <Loader />
      ) : (
        !error && (
          <>
            <div className="stat-grid">
              <DashboardCard label="Total tickets" value={stats.total} icon="🎫" />
              <DashboardCard label="Pending" value={stats.pending} tone="amber" icon="⏳" />
              <DashboardCard label="In progress" value={stats.inProgress} tone="indigo" icon="🔧" />
              <DashboardCard label="Resolved" value={stats.resolved} tone="green" icon="✅" />
            </div>
            <section className="card">
              <div className="card-head">
                <h3>Recent complaints</h3>
                <div className="inline">
                  <SearchBar value="" placeholder="Search all my tickets…" onSearch={(q) => q && navigate(`/tickets?search=${encodeURIComponent(q)}`)} />
                  <Link to="/tickets" className="link">View all</Link>
                </div>
              </div>
              {recent.length === 0 ? (
                <EmptyState title="No tickets yet" text="Create your first complaint to get help from our team." action={<Link to="/tickets/new" className="btn btn-primary">Create ticket</Link>} />
              ) : (
                <TicketTable tickets={recent} />
              )}
            </section>
          </>
        )
      )}
    </>
  );
}

export function CreateTicket() {
  const navigate = useNavigate();
  const toast = useToast();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  const submit = async (body) => {
    setBusy(true);
    setError('');
    try {
      const { ticket } = await ticketApi.create(body);
      toast.success(`Ticket ${ticket.ticketId} created`);
      navigate(`/tickets/${ticket._id}`);
    } catch (e) {
      setError(getErrorMessage(e));
    } finally {
      setBusy(false);
    }
  };

  return (
    <>
      <div className="page-head">
        <h1>Create ticket</h1>
      </div>
      <section className="card narrow">
        <ErrorMessage message={error} />
        <TicketForm onSubmit={submit} submitting={busy} submitLabel="Submit ticket" onCancel={() => navigate(-1)} />
      </section>
    </>
  );
}

export function MyTickets() {
  const [params] = useSearchParams();
  const [filters, setFilters] = useState({ search: params.get('search') || '', status: '', priority: '', page: 1 });
  const [data, setData] = useState({ tickets: [], pagination: null });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const q = { page: filters.page, limit: 10 };
      ['search', 'status', 'priority'].forEach((k) => filters[k] && (q[k] = filters[k]));
      setData(await ticketApi.list(q));
    } catch (e) {
      setError(getErrorMessage(e));
    } finally {
      setLoading(false);
    }
  }, [filters]);
  useEffect(() => {
    load();
  }, [load]);

  const filtered = filters.search || filters.status || filters.priority;
  return (
    <>
      <div className="page-head">
        <h1>My tickets</h1>
        <Link to="/tickets/new" className="btn btn-primary">+ New ticket</Link>
      </div>
      <section className="card">
        <TicketFilters filters={filters} onChange={setFilters} />
        <ErrorMessage message={error} onRetry={load} />
        {loading ? (
          <Loader />
        ) : !error && data.tickets.length === 0 ? (
          <EmptyState title={filtered ? 'No matching tickets' : 'No tickets yet'} text={filtered ? 'Try changing your search or filters.' : 'Create a ticket to get started.'} />
        ) : (
          <>
            <TicketTable tickets={data.tickets} />
            <Pagination pagination={data.pagination} onPage={(page) => setFilters({ ...filters, page })} />
          </>
        )}
      </section>
    </>
  );
}
