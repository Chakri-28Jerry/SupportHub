import { useCallback, useEffect, useState } from 'react';
import { commentApi, getErrorMessage } from '../services/api';
import { useToast } from '../context/ToastContext';
import { ErrorMessage, Loader } from './Feedback';
import { formatDate } from '../utils/constants';

export default function Comments({ ticketId }) {
  const toast = useToast();
  const [comments, setComments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [text, setText] = useState('');
  const [sending, setSending] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      setComments((await commentApi.list(ticketId)).comments);
    } catch (e) {
      setError(getErrorMessage(e));
    } finally {
      setLoading(false);
    }
  }, [ticketId]);

  useEffect(() => {
    load();
  }, [load]);

  const submit = async (e) => {
    e.preventDefault();
    if (!text.trim()) return;
    setSending(true);
    try {
      const { comment } = await commentApi.add(ticketId, text.trim());
      setComments((c) => [...c, comment]);
      setText('');
      toast.success('Comment added');
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setSending(false);
    }
  };

  return (
    <section className="card">
      <h3>Conversation</h3>
      {loading ? (
        <Loader label="Loading comments…" />
      ) : (
        <>
          <ErrorMessage message={error} onRetry={load} />
          {!error && comments.length === 0 && <p className="muted">No comments yet. Start the conversation below.</p>}
          <ul className="comments">
            {comments.map((c) => (
              <li key={c._id} className={`comment ${c.user?.role === 'admin' ? 'comment-admin' : ''}`}>
                <div className="comment-head">
                  <strong>{c.user?.username || 'Deleted user'}</strong>
                  {c.user?.role === 'admin' && <span className="role-tag role-admin">Admin</span>}
                  <span className="muted">{formatDate(c.createdAt)}</span>
                </div>
                <p>{c.text}</p>
              </li>
            ))}
          </ul>
        </>
      )}
      <form onSubmit={submit} className="comment-form">
        <textarea className="input" rows={3} maxLength={1000} placeholder="Write a comment…" value={text} onChange={(e) => setText(e.target.value)} />
        <button type="submit" className="btn btn-primary" disabled={sending || !text.trim()}>
          {sending ? 'Posting…' : 'Post comment'}
        </button>
      </form>
    </section>
  );
}
