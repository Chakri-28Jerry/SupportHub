import { useState } from 'react';
import { CATEGORIES, PRIORITIES } from '../utils/constants';

/** Used for creating and editing tickets. */
export default function TicketForm({ initial, onSubmit, submitting, submitLabel = 'Submit', showPriority = true, onCancel }) {
  const [form, setForm] = useState({
    title: initial?.title || '',
    description: initial?.description || '',
    category: initial?.category || CATEGORIES[0],
    priority: initial?.priority || 'Medium',
  });
  const [errors, setErrors] = useState({});

  const set = (k) => (e) => setForm((f) => ({ ...f, [k]: e.target.value }));

  const validate = () => {
    const e = {};
    if (form.title.trim().length < 3 || form.title.trim().length > 120) e.title = 'Title must be 3-120 characters';
    if (form.description.trim().length < 10 || form.description.trim().length > 2000)
      e.description = 'Description must be 10-2000 characters';
    setErrors(e);
    return Object.keys(e).length === 0;
  };

  const handle = (e) => {
    e.preventDefault();
    if (!validate()) return;
    const body = { title: form.title.trim(), description: form.description.trim(), category: form.category };
    if (showPriority) body.priority = form.priority;
    onSubmit(body);
  };

  return (
    <form onSubmit={handle} className="form" noValidate>
      <label className="field">
        <span>Title</span>
        <input className="input" value={form.title} onChange={set('title')} maxLength={120} placeholder="Short summary of the issue" />
        {errors.title && <small className="field-error">{errors.title}</small>}
      </label>
      <label className="field">
        <span>Description</span>
        <textarea className="input" rows={6} value={form.description} onChange={set('description')} maxLength={2000} placeholder="Describe the problem in detail" />
        <small className="muted">{form.description.length}/2000</small>
        {errors.description && <small className="field-error">{errors.description}</small>}
      </label>
      <div className="grid-2">
        <label className="field">
          <span>Category</span>
          <select className="input" value={form.category} onChange={set('category')}>
            {CATEGORIES.map((c) => (
              <option key={c}>{c}</option>
            ))}
          </select>
        </label>
        {showPriority && (
          <label className="field">
            <span>Priority</span>
            <select className="input" value={form.priority} onChange={set('priority')}>
              {PRIORITIES.map((p) => (
                <option key={p}>{p}</option>
              ))}
            </select>
          </label>
        )}
      </div>
      <div className="form-actions">
        <button type="submit" className="btn btn-primary" disabled={submitting}>
          {submitting ? 'Saving…' : submitLabel}
        </button>
        {onCancel && (
          <button type="button" className="btn btn-outline" onClick={onCancel}>
            Cancel
          </button>
        )}
      </div>
    </form>
  );
}
