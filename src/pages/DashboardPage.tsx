import { useAuth } from '../context/AuthContext.tsx';
import { AdminDashboard } from '../components/dashboards/AdminDashboard.tsx';
import { ManagerDashboard } from '../components/dashboards/ManagerDashboard.tsx';
import { CustomerDashboard } from '../components/dashboards/CustomerDashboard.tsx';

export function DashboardPage() {
  const { user } = useAuth();

  if (!user) return null;

  if (user.role === 'admin') {
    return <AdminDashboard />;
  }
  if (user.role === 'manager') {
    return <ManagerDashboard />;
  }
  return <CustomerDashboard />;
}
