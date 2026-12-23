import { Suspense, lazy } from 'react';
import { useAuth } from '../context/AuthContext.tsx';
import { FullScreenLoader } from '../components/LoadingSkeletons.tsx';

const AdminDashboard = lazy(() =>
  import('../components/dashboards/AdminDashboard.tsx').then((m) => ({ default: m.AdminDashboard }))
);
const ManagerDashboard = lazy(() =>
  import('../components/dashboards/ManagerDashboard.tsx').then((m) => ({ default: m.ManagerDashboard }))
);
const CustomerDashboard = lazy(() =>
  import('../components/dashboards/CustomerDashboard.tsx').then((m) => ({ default: m.CustomerDashboard }))
);

export function DashboardPage() {
  const { user } = useAuth();

  if (!user) return null;

  return (
    <Suspense fallback={<FullScreenLoader label="Loading dashboard..." />}>
      {user.role === 'admin' ? (
        <AdminDashboard />
      ) : user.role === 'manager' ? (
        <ManagerDashboard />
      ) : (
        <CustomerDashboard />
      )}
    </Suspense>
  );
}
