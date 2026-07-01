import { NavLink } from 'react-router-dom';
import { LayoutDashboard, Building2, Users, UserCircle, X } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { ROLES } from '../../utils/constants';

const NAV = [
  { to: '/dashboard', label: 'Dashboard', icon: LayoutDashboard, roles: [ROLES.SUPER_ADMIN, ROLES.ORG_ADMIN] },
  { to: '/organizations', label: 'Organizations', icon: Building2, roles: [ROLES.SUPER_ADMIN] },
  { to: '/employees', label: 'Employees', icon: Users, roles: [ROLES.SUPER_ADMIN, ROLES.ORG_ADMIN] },
  { to: '/profile', label: 'My Profile', icon: UserCircle, roles: [ROLES.EMPLOYEE] },
];

export default function Sidebar({ open, onClose }) {
  const { role } = useAuth();
  const items = NAV.filter((n) => n.roles.includes(role));

  return (
    <>
      {/* Mobile backdrop */}
      {open && <div className="fixed inset-0 z-30 bg-black/40 lg:hidden" onClick={onClose} />}

      <aside
        className={`fixed inset-y-0 left-0 z-40 w-64 transform border-r border-slate-200 bg-white transition-transform duration-200 dark:border-slate-700 dark:bg-slate-800 lg:static lg:translate-x-0 ${
          open ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        <div className="flex h-16 items-center justify-between border-b border-slate-200 px-5 dark:border-slate-700">
          <div className="flex items-center gap-2">
            <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-brand-600 font-bold text-white">
              E
            </div>
            <span className="text-lg font-bold">EMS</span>
          </div>
          <button className="lg:hidden" onClick={onClose}>
            <X className="h-5 w-5 text-slate-500" />
          </button>
        </div>

        <nav className="space-y-1 p-3">
          {items.map(({ to, label, icon: Icon }) => (
            <NavLink
              key={to}
              to={to}
              onClick={onClose}
              className={({ isActive }) =>
                `flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition ${
                  isActive
                    ? 'bg-brand-600 text-white'
                    : 'text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-700'
                }`
              }
            >
              <Icon className="h-5 w-5" />
              {label}
            </NavLink>
          ))}
        </nav>
      </aside>
    </>
  );
}
