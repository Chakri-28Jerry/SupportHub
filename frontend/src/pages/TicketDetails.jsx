import { useCallback, useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { adminApi, ticketApi, getErrorMessage } from '../services/api';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { PriorityBadge, StatusBadge } from '../components/Badges';
import { ErrorMessage, Loader } from '../components/Feedback';
import TicketForm from '../components/TicketForm';
import Comments from '../components/Comments';
import { PRIORITIES, STATUSES, formatDate } from '../utils/constants';

const describe = (h) => {
  switch (h.action) {
    case 'created': return 'Ticket created';
    case 'status': return `Status changed: ${h.from} → ${h.to}`;
    case 'priority': return `Priority changed: ${h.from} → ${h.to}`;
    case 'assigned': return h.to && h.to !== 'null' ? 'Ticket assigned' : 'Ticket unassigned';
    case 'edited': return `Edited ${h.to}`;
    default: return h.action;
  }
};

function AdminControls({ ticket, onChange }) {
  const toast = useToast();
  const [admins, setAdmins] = useState([]);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    adminApi.users({ role: 'admin', limit: 100 }).then((d) => setAdmins(d.users)).catch(() => {});
  }, []);

  const run = async (fn, okMsg) => {
    setBusy(true);
    try {
      const { ticket: t } = await fn();
      onChange(t);
      toast.success(okMsg);
    } catch (e) {
      toast.error(getErrorMessage(e));
    } finally {
      setBusy(false);
    }
  };

  return (
    <section className="card">
      <h3>Admin actions</h3>
      <div className="grid-3">
        <label className="field">
          <span>Status</span>
          <select className="input" disabled={busy} value={ticket.status} onChange={(e) => run(() => adminApi.setStatus(ticket._id, e.target.value), 'Status updated')}>
            {STATUSES.map((s) => <option key={s}>{s}</option>)}
          </select>
        </label>
        <label className="field">
          <span>Priority</span>
          <select className="input" disabled={busy} value={ticket.priority} onChange={(e) => run(() => adminApi.setPriority(ticket._id, e.target.value), 'Priority updated')}>
            {PRIORITIES.map((p) => <option key={p}>{p}</option>)}
          </select>
        </label>
        <label className="field">
          <span>Assigned to</span>
          <select className="input" disabled={busy} value={ticket.assignedTo?._id || ''} onChange={(e) => run(() => adminApi.assign(ticket._id, e.target.value || null), 'Assignment updated')}>
            <option value="">Unassigned</option>
            {admins.map((a) => <option key={a._id} value={a._id}>{a.username}</option>)}
          </select>
        </label>
      </div>
      {ticket.status !== 'Resolved' && (
        <button type="button" className="btn btn-success" disabled={busy} onClick={() => run(() => adminApi.setStatus(ticket._id, 'Resolved'), 'Ticket resolved')}>
          ✓ Mark as resolved
        </button>
      )}
    </section>
  );
}

export default function TicketDetails() {
  const { id } = useParams();
  const { user, isAdmin } = useAuth();
  const navigate = useNavigate();
  const toast = useToast();
  const [ticket, setTicket] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [editing, setEditing] = useState(false);
  const [saving, setSaving] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      setTicket((await ticketApi.get(id)).ticket);
    } catch (e) {
      setError(getErrorMessage(e));
    } finally {
      setLoading(false);
    }
  }, [id]);
  useEffect(() => {
    load();
  }, [load]);

  // Admin actions return an un-populated history; refetch for the full timeline.
  const refresh = async () => setTicket((await ticketApi.get(id)).ticket);

  const save = async (body) => {
    setSaving(true);
    try {
      await ticketApi.update(id, body);
      await refresh();
      setEditing(false);
      toast.success('Ticket updated');
    } catch (e) {
      toast.error(getErrorMessage(e));
    } finally {
      setSaving(false);
    }
  };

  const remove = async () => {
    if (!window.confirm('Delete this ticket and all its comments? This cannot be undone.')) return;
    try {
      await ticketApi.remove(id);
      toast.success('Ticket deleted');
      navigate(isAdmin ? '/admin/tickets' : '/tickets');
    } catch (e) {
      toast.error(getErrorMessage(e));
    }
  };

  if (loading) return <Loader />;
  if (error) return (<><ErrorMessage message={error} onRetry={load} /><Link to={isAdmin ? '/admin/tickets' : '/tickets'} className="link">← Back</Link></>);

  const isOwner = ticket.createdBy?._id === user._id;
  const canEdit = isAdmin || (isOwner && ticket.status !== 'Resolved');

  return (
    <>
      <div className="page-head">
        <div>
          <Link to={isAdmin ? '/admin/tickets' : '/tickets'} className="link">← Back to tickets</Link>
          <h1>{ticket.title}</h1>
          <span className="mono muted">{ticket.ticketId}</span>
        </div>
        <div className="inline">
          {canEdit && !editing && <button type="button" className="btn btn-outline" onClick={() => setEditing(true)}>Edit</button>}
          <button type="button" className="btn btn-danger" onClick={remove}>Delete</button>
        </div>
      </div>

      <div className="detail-grid">
        <div>
          <section className="card">
            {editing ? (
              <TicketForm initial={ticket} showPriority={false} submitLabel="Save changes" submitting={saving} onSubmit={save} onCancel={() => setEditing(false)} />
            ) : (
              <>
                <div className="meta-row">
                  <StatusBadge status={ticket.status} />
                  <PriorityBadge priority={ticket.priority} />
                  <span className="chip">{ticket.category}</span>
                </div>
                <p className="description">{ticket.description}</p>
                <dl className="meta">
                  <div><dt>Submitted by</dt><dd>{ticket.createdBy?.username}</dd></div>
                  <div><dt>Assigned to</dt><dd>{ticket.assignedTo?.username || 'Unassigned'}</dd></div>
                  <div><dt>Created</dt><dd>{formatDate(ticket.createdAt)}</dd></div>
                  <div><dt>Last updated</dt><dd>{formatDate(ticket.updatedAt)}</dd></div>
                </dl>
              </>
            )}
          </section>
          {isAdmin && <AdminControls ticket={ticket} onChange={refresh} />}
          <Comments ticketId={ticket._id} />
        </div>
        <aside className="card">
          <h3>History</h3>
          <ul className="timeline">
            {[...(ticket.history || [])].reverse().map((h, i) => (
              <li key={i}>
                <strong>{describe(h)}</strong>
                <span className="muted">{h.by?.username || 'System'} · {formatDate(h.at)}</span>
              </li>
            ))}
          </ul>
        </aside>
      </div>
    </>
  );
}
