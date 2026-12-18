export function StatusBadge({ status }) {
  const cls = status === 'In Progress' ? 'progress' : status === 'Resolved' ? 'resolved' : 'pending';
  return <span className={`badge badge-${cls}`}>{status}</span>;
}

export function PriorityBadge({ priority }) {
  return (
    <span className={`badge priority-${String(priority).toLowerCase()}`}>
      <span className="dot" /> {priority}
    </span>
  );
}
