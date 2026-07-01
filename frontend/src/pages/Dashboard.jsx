import { useEffect, useState } from 'react';
import {
  BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer,
  PieChart, Pie, Cell, Legend, CartesianGrid,
} from 'recharts';
import { Building2, Users, UserCheck, UserX, Activity } from 'lucide-react';
import { dashboardApi } from '../api/services';
import { getErrorMessage } from '../api/axios';
import { useAuth } from '../context/AuthContext';
import { ROLES } from '../utils/constants';
import { formatDate } from '../utils/helpers';
import PageHeader from '../components/PageHeader';
import StatCard from '../components/StatCard';
import Spinner from '../components/Spinner';
import { toast } from 'react-toastify';

const PIE_COLORS = ['#22c55e', '#94a3b8'];
const BAR_COLORS = ['#3366ff', '#1f47f5', '#598cff', '#8eb4ff', '#1836e1', '#1c2e8f'];

export default function Dashboard() {
  const { role } = useAuth();
  const isSuper = role === ROLES.SUPER_ADMIN;
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    dashboardApi
      .stats()
      .then(({ data }) => setStats(data.data))
      .catch((err) => toast.error(getErrorMessage(err)))
      .finally(() => setLoading(false));
  }, []);

  if (loading) return <Spinner full label="Loading dashboard..." />;
  if (!stats) return null;

  const statusData = [
    { name: 'Active', value: stats.activeEmployees },
    { name: 'Inactive', value: stats.inactiveEmployees },
  ];
  const chartData = isSuper ? stats.byOrganization : stats.byDepartment;
  const chartKey = isSuper ? 'organization' : 'department';

  return (
    <div>
      <PageHeader
        title="Dashboard"
        subtitle={isSuper ? 'Platform-wide overview' : 'Your organization at a glance'}
      />

      {/* Stat cards */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {isSuper && (
          <StatCard label="Total Organizations" value={stats.totalOrganizations} icon={Building2} tone="brand" />
        )}
        <StatCard label="Total Employees" value={stats.totalEmployees} icon={Users} tone="slate" />
        <StatCard label="Active Employees" value={stats.activeEmployees} icon={UserCheck} tone="green" />
        <StatCard label="Inactive Employees" value={stats.inactiveEmployees} icon={UserX} tone="amber" />
      </div>

      {/* Charts */}
      <div className="mt-6 grid grid-cols-1 gap-4 lg:grid-cols-3">
        <div className="card p-5 lg:col-span-2">
          <h3 className="mb-4 font-semibold">
            {isSuper ? 'Employees per Organization' : 'Employees per Department'}
          </h3>
          <ResponsiveContainer width="100%" height={280}>
            <BarChart data={chartData}>
              <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />
              <XAxis dataKey={chartKey} tick={{ fontSize: 12 }} />
              <YAxis allowDecimals={false} tick={{ fontSize: 12 }} />
              <Tooltip />
              <Bar dataKey="count" radius={[6, 6, 0, 0]}>
                {chartData.map((_, i) => (
                  <Cell key={i} fill={BAR_COLORS[i % BAR_COLORS.length]} />
                ))}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </div>

        <div className="card p-5">
          <h3 className="mb-4 font-semibold">Employee Status</h3>
          <ResponsiveContainer width="100%" height={280}>
            <PieChart>
              <Pie data={statusData} dataKey="value" nameKey="name" innerRadius={60} outerRadius={90} paddingAngle={3}>
                {statusData.map((_, i) => (
                  <Cell key={i} fill={PIE_COLORS[i]} />
                ))}
              </Pie>
              <Legend />
              <Tooltip />
            </PieChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* Recent activity */}
      <div className="card mt-6">
        <div className="flex items-center gap-2 border-b border-slate-200 px-5 py-4 dark:border-slate-700">
          <Activity className="h-5 w-5 text-brand-600" />
          <h3 className="font-semibold">Recent Activity</h3>
        </div>
        {stats.recentActivity?.length ? (
          <ul className="divide-y divide-slate-100 dark:divide-slate-700">
            {stats.recentActivity.map((log) => (
              <li key={log.id} className="flex items-center justify-between px-5 py-3 text-sm">
                <div>
                  <span className="font-medium">{log.user_name || 'System'}</span>{' '}
                  <span className="text-slate-500">— {log.detail || log.action}</span>
                </div>
                <span className="text-xs text-slate-400">{formatDate(log.created_at)}</span>
              </li>
            ))}
          </ul>
        ) : (
          <p className="px-5 py-6 text-sm text-slate-500">No recent activity.</p>
        )}
      </div>
    </div>
  );
}
