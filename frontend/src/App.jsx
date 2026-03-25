import { Navigate, Route, Routes } from "react-router-dom";
import { clearSession, getRole, isLoggedIn } from "./lib/auth";
import LoginPage     from "./pages/LoginPage";
import RegisterPage  from "./pages/RegisterPage";
import AppShell      from "./components/AppShell";
import ProfilePage   from "./pages/app/ProfilePage";
import TripsPage     from "./pages/app/TripsPage";
import MyTripsPage   from "./pages/app/MyTripsPage";
import BookingsPage  from "./pages/app/BookingsPage";
import FeedbackPage  from "./pages/app/FeedbackPage";
import AdminPage     from "./pages/app/AdminPage";
import DashboardPage from "./pages/app/DashboardPage";
import ChatPage      from "./pages/app/ChatPage";
import WalletPage    from "./pages/app/WalletPage";

function PrivateRoute({ children }) {
  if (!isLoggedIn()) return <Navigate to="/login" replace />;
  return children;
}

function RoleRoute({ roles, children }) {
  const role = getRole();
  if (!roles.includes(role)) return <Navigate to="/app/dashboard" replace />;
  return children;
}

function Logout() {
  clearSession();
  return <Navigate to="/login" replace />;
}

export default function App() {
  return (
    <Routes>
      <Route path="/" element={<Navigate to={isLoggedIn() ? "/app/dashboard" : "/login"} replace />} />
      <Route path="/login"    element={<LoginPage />} />
      <Route path="/register" element={<RegisterPage />} />
      <Route path="/logout"   element={<Logout />} />
      <Route path="/app" element={<PrivateRoute><AppShell /></PrivateRoute>}>
        <Route index element={<Navigate to="dashboard" replace />} />
        <Route path="dashboard" element={<DashboardPage />} />
        <Route path="trips"     element={<TripsPage />} />
        <Route path="profile"   element={<ProfilePage />} />
        <Route path="my-trips"  element={<RoleRoute roles={["Autista","Admin"]}><MyTripsPage /></RoleRoute>} />
        <Route path="bookings"  element={<RoleRoute roles={["Passeggero","Admin"]}><BookingsPage /></RoleRoute>} />
        <Route path="feedback"  element={<FeedbackPage />} />
        <Route path="chat"      element={<ChatPage />} />
        <Route path="chat/:idViaggio" element={<ChatPage />} />
        <Route path="wallet"    element={<WalletPage />} />
        <Route path="admin"     element={<RoleRoute roles={["Admin"]}><AdminPage /></RoleRoute>} />
      </Route>
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}
