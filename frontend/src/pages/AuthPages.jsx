import { useState } from 'react';
import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { getErrorMessage } from '../services/api';
import { ErrorMessage } from '../components/Feedback';

function AuthShell({ title, subtitle, children, footer }) {
  return (
    <div className="auth-page">
      <div className="auth-card">
        <div className="brand brand-lg">
          <span className="brand-logo">S</span> SupportHub
        </div>
        <h2>{title}</h2>
        <p className="muted">{subtitle}</p>
        {children}
        <p className="auth-footer">{footer}</p>
      </div>
    </div>
  );
}

const home = (u) => (u.role === 'admin' ? '/admin' : '/dashboard');

export function Login() {
  const { user, login } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const toast = useToast();
  const [form, setForm] = useState({ email: '', password: '' });
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  if (user) return <Navigate to={home(user)} replace />;

  const submit = async (e) => {
    e.preventDefault();
    setError('');
    setBusy(true);
    try {
      const u = await login(form.email, form.password);
      toast.success(`Welcome back, ${u.username}!`);
      navigate(location.state?.from?.pathname || home(u), { replace: true });
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setBusy(false);
    }
  };

  return (
    <AuthShell title="Sign in" subtitle="Access your support dashboard" footer={<>No account? <Link to="/register" className="link">Register</Link></>}>
      <form onSubmit={submit} className="form">
        <ErrorMessage message={error} />
        <label className="field">
          <span>Email</span>
          <input className="input" type="email" required autoComplete="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} />
        </label>
        <label className="field">
          <span>Password</span>
          <input className="input" type="password" required autoComplete="current-password" value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} />
        </label>
        <button className="btn btn-primary btn-block" disabled={busy}>
          {busy ? 'Signing in…' : 'Sign in'}
        </button>
      </form>
    </AuthShell>
  );
}

export function Register() {
  const { user, register } = useAuth();
  const navigate = useNavigate();
  const toast = useToast();
  const [form, setForm] = useState({ username: '', email: '', password: '', confirm: '' });
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  if (user) return <Navigate to={home(user)} replace />;

  const submit = async (e) => {
    e.preventDefault();
    setError('');
    if (form.password !== form.confirm) return setError('Passwords do not match');
    if (form.password.length < 8 || !/[A-Za-z]/.test(form.password) || !/\d/.test(form.password))
      return setError('Password must be at least 8 characters with a letter and a number');
    setBusy(true);
    try {
      const u = await register(form.username.trim(), form.email.trim(), form.password);
      toast.success('Account created!');
      navigate(home(u), { replace: true });
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setBusy(false);
    }
  };

  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value });
  return (
    <AuthShell title="Create account" subtitle="Submit and track support tickets" footer={<>Already registered? <Link to="/login" className="link">Sign in</Link></>}>
      <form onSubmit={submit} className="form">
        <ErrorMessage message={error} />
        <label className="field">
          <span>Username</span>
          <input className="input" required minLength={3} maxLength={30} value={form.username} onChange={set('username')} autoComplete="username" />
        </label>
        <label className="field">
          <span>Email</span>
          <input className="input" type="email" required value={form.email} onChange={set('email')} autoComplete="email" />
        </label>
        <label className="field">
          <span>Password</span>
          <input className="input" type="password" required minLength={8} value={form.password} onChange={set('password')} autoComplete="new-password" />
          <small className="muted">At least 8 characters, with a letter and a number.</small>
        </label>
        <label className="field">
          <span>Confirm password</span>
          <input className="input" type="password" required value={form.confirm} onChange={set('confirm')} autoComplete="new-password" />
        </label>
        <button className="btn btn-primary btn-block" disabled={busy}>
          {busy ? 'Creating…' : 'Create account'}
        </button>
      </form>
    </AuthShell>
  );
}
