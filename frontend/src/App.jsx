import { Link, Navigate, Route, Routes } from 'react-router-dom';
import { useAuth } from './context/AuthContext';
import Layout from './components/Layout';
import ProtectedRoute from './components/ProtectedRoute';
import { Loader } from './components/Feedback';
import { Login, Register } from './pages/AuthPages';
import { CreateTicket, MyTickets, UserDashboard } from './pages/UserPages';
import TicketDetails from './pages/TicketDetails';
import { AdminDashboard, ManageTickets, ManageUsers } from './pages/AdminPages';
import Profile from './pages/Profile';

function HomeRedirect() {
  const { user, loading } = useAuth();
  if (loading) return <Loader />;
  if (!user) return <Navigate to="/login" replace />;
  return <Navigate to={user.role === 'admin' ? '/admin' : '/dashboard'} replace />;
}

function NotFound() {
  return (
    <div className="empty" style={{ marginTop: '4rem' }}>
      <h2>404 – Page not found</h2>
      <Link to="/" className="btn btn-primary">Go home</Link>
    </div>
  );
}

export default function App() {
  return (
    <Routes>
      <Route path="/" element={<HomeRedirect />} />
      <Route path="/login" element={<Login />} />
      <Route path="/register" element={<Register />} />

      <Route element={<ProtectedRoute><Layout /></ProtectedRoute>}>
        {/* regular users */}
        <Route path="/dashboard" element={<ProtectedRoute role="user"><UserDashboard /></ProtectedRoute>} />
        <Route path="/tickets" element={<ProtectedRoute role="user"><MyTickets /></ProtectedRoute>} />
        <Route path="/tickets/new" element={<ProtectedRoute role="user"><CreateTicket /></ProtectedRoute>} />
        {/* shared (owner or admin; the API enforces ownership) */}
        <Route path="/tickets/:id" element={<TicketDetails />} />
        <Route path="/profile" element={<Profile />} />
        {/* admins */}
        <Route path="/admin" element={<ProtectedRoute role="admin"><AdminDashboard /></ProtectedRoute>} />
        <Route path="/admin/tickets" element={<ProtectedRoute role="admin"><ManageTickets /></ProtectedRoute>} />
        <Route path="/admin/users" element={<ProtectedRoute role="admin"><ManageUsers /></ProtectedRoute>} />
      </Route>

      <Route path="*" element={<NotFound />} />
    </Routes>
  );
}
