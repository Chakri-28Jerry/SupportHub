import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { formatDate } from '../utils/constants';

export default function Profile() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  return (
    <>
      <div className="page-head"><h1>My profile</h1></div>
      <section className="card narrow">
        <div className="avatar">{user.username.slice(0, 1).toUpperCase()}</div>
        <dl className="meta">
          <div><dt>Username</dt><dd>{user.username}</dd></div>
          <div><dt>Email</dt><dd>{user.email}</dd></div>
          <div><dt>Role</dt><dd><span className={`role-tag role-${user.role}`}>{user.role}</span></dd></div>
          <div><dt>Member since</dt><dd>{formatDate(user.createdAt)}</dd></div>
        </dl>
        <button type="button" className="btn btn-outline" onClick={async () => { await logout(); navigate('/login'); }}>
          Log out
        </button>
      </section>
    </>
  );
}
