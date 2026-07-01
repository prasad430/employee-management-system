import { useCallback, useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { toast } from 'react-toastify';
import { Plus, Pencil, Trash2, Search, Users, Eye, Download } from 'lucide-react';
import { employeeApi, organizationApi, departmentApi } from '../../api/services';
import { getErrorMessage } from '../../api/axios';
import { useAuth } from '../../context/AuthContext';
import { ROLES, PAGE_SIZE } from '../../utils/constants';
import { formatCurrency, formatDate } from '../../utils/helpers';
import useDebounce from '../../hooks/useDebounce';
import PageHeader from '../../components/PageHeader';
import Spinner from '../../components/Spinner';
import Pagination from '../../components/Pagination';
import StatusBadge from '../../components/StatusBadge';
import ConfirmDialog from '../../components/ConfirmDialog';
import EmptyState from '../../components/EmptyState';
import Avatar from '../../components/Avatar';
import EmployeeForm from './EmployeeForm';

export default function Employees() {
  const { role } = useAuth();
  const isSuper = role === ROLES.SUPER_ADMIN;
  const navigate = useNavigate();

  const [data, setData] = useState([]);
  const [meta, setMeta] = useState({ page: 1, totalPages: 1, total: 0, limit: PAGE_SIZE });
  const [loading, setLoading] = useState(true);
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState('');
  const [status, setStatus] = useState('');
  const [organizationId, setOrganizationId] = useState('');
  const [departmentId, setDepartmentId] = useState('');
  const debouncedSearch = useDebounce(search, 400);

  const [organizations, setOrganizations] = useState([]);
  const [departments, setDepartments] = useState([]);

  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [deleting, setDeleting] = useState(null);
  const [deleteLoading, setDeleteLoading] = useState(false);
  const [exporting, setExporting] = useState(false);

  // Super admin: load org list for the org filter.
  useEffect(() => {
    if (isSuper) organizationApi.list({ limit: 100 }).then(({ data }) => setOrganizations(data.data)).catch(() => {});
  }, [isSuper]);

  // Load departments: org admin -> own; super admin -> for selected org.
  useEffect(() => {
    const params = isSuper ? (organizationId ? { organizationId } : null) : {};
    if (!params) { setDepartments([]); setDepartmentId(''); return; }
    departmentApi.list(params).then(({ data }) => setDepartments(data.data)).catch(() => setDepartments([]));
  }, [isSuper, organizationId]);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const params = { page, limit: PAGE_SIZE, search: debouncedSearch, status, departmentId };
      if (isSuper && organizationId) params.organizationId = organizationId;
      const { data: res } = await employeeApi.list(params);
      setData(res.data);
      setMeta(res.meta);
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  }, [page, debouncedSearch, status, departmentId, isSuper, organizationId]);

  useEffect(() => { load(); }, [load]);
  useEffect(() => { setPage(1); }, [debouncedSearch, status, departmentId, organizationId]);

  const handleDelete = async () => {
    setDeleteLoading(true);
    try {
      await employeeApi.remove(deleting.id);
      toast.success('Employee deleted');
      setDeleting(null);
      if (data.length === 1 && page > 1) setPage((p) => p - 1);
      else load();
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setDeleteLoading(false);
    }
  };

  const handleExport = async () => {
    setExporting(true);
    try {
      const params = isSuper && organizationId ? { organizationId } : {};
      const res = await employeeApi.exportCsv(params);
      const url = URL.createObjectURL(new Blob([res.data]));
      const a = document.createElement('a');
      a.href = url;
      a.download = 'employees.csv';
      a.click();
      URL.revokeObjectURL(url);
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setExporting(false);
    }
  };

  return (
    <div>
      <PageHeader
        title="Employees"
        subtitle="Manage employee records"
        actions={
          <>
            <button className="btn-secondary" onClick={handleExport} disabled={exporting}>
              <Download className="h-4 w-4" /> {exporting ? 'Exporting...' : 'Export CSV'}
            </button>
            <button className="btn-primary" onClick={() => { setEditing(null); setFormOpen(true); }}>
              <Plus className="h-4 w-4" /> Add Employee
            </button>
          </>
        }
      />

      {/* Filters */}
      <div className="card mb-4 grid grid-cols-1 gap-3 p-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="relative sm:col-span-2 lg:col-span-1">
          <Search className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
          <input
            className="input pl-9"
            placeholder="Search name, email, department..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>
        {isSuper && (
          <select className="input" value={organizationId} onChange={(e) => setOrganizationId(e.target.value)}>
            <option value="">All organizations</option>
            {organizations.map((o) => <option key={o.id} value={o.id}>{o.name}</option>)}
          </select>
        )}
        <select className="input" value={departmentId} onChange={(e) => setDepartmentId(e.target.value)} disabled={!departments.length}>
          <option value="">All departments</option>
          {departments.map((d) => <option key={d.id} value={d.id}>{d.name}</option>)}
        </select>
        <select className="input" value={status} onChange={(e) => setStatus(e.target.value)}>
          <option value="">All statuses</option>
          <option value="active">Active</option>
          <option value="inactive">Inactive</option>
        </select>
      </div>

      <div className="card overflow-hidden">
        {loading ? (
          <Spinner full />
        ) : data.length === 0 ? (
          <EmptyState icon={Users} title="No employees found" message="Adjust your filters or add a new employee." />
        ) : (
          <>
            {/* Desktop table */}
            <div className="hidden overflow-x-auto lg:block">
              <table className="w-full text-sm">
                <thead className="bg-slate-50 text-left text-xs uppercase tracking-wide text-slate-500 dark:bg-slate-700/50">
                  <tr>
                    <th className="px-5 py-3 font-semibold">Employee</th>
                    <th className="px-5 py-3 font-semibold">Department</th>
                    <th className="px-5 py-3 font-semibold">Designation</th>
                    {isSuper && <th className="px-5 py-3 font-semibold">Organization</th>}
                    <th className="px-5 py-3 font-semibold">Salary</th>
                    <th className="px-5 py-3 font-semibold">Status</th>
                    <th className="px-5 py-3 text-right font-semibold">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-700">
                  {data.map((emp) => (
                    <tr key={emp.id} className="hover:bg-slate-50 dark:hover:bg-slate-700/30">
                      <td className="px-5 py-3">
                        <div className="flex items-center gap-3">
                          <Avatar name={emp.full_name} src={emp.profile_picture} size={38} />
                          <div>
                            <div className="font-medium">{emp.full_name}</div>
                            <div className="text-xs text-slate-400">{emp.employee_code} · {emp.email}</div>
                          </div>
                        </div>
                      </td>
                      <td className="px-5 py-3 text-slate-600 dark:text-slate-300">{emp.department_name || '—'}</td>
                      <td className="px-5 py-3 text-slate-600 dark:text-slate-300">{emp.designation || '—'}</td>
                      {isSuper && <td className="px-5 py-3 text-slate-600 dark:text-slate-300">{emp.organization_name}</td>}
                      <td className="px-5 py-3 text-slate-600 dark:text-slate-300">{formatCurrency(emp.salary)}</td>
                      <td className="px-5 py-3"><StatusBadge status={emp.status} /></td>
                      <td className="px-5 py-3">
                        <div className="flex justify-end gap-1">
                          <button className="rounded p-1.5 text-slate-500 hover:bg-slate-100 hover:text-brand-600 dark:hover:bg-slate-700" onClick={() => navigate(`/employees/${emp.id}`)} title="View">
                            <Eye className="h-4 w-4" />
                          </button>
                          <button className="rounded p-1.5 text-slate-500 hover:bg-slate-100 hover:text-brand-600 dark:hover:bg-slate-700" onClick={() => { setEditing(emp); setFormOpen(true); }} title="Edit">
                            <Pencil className="h-4 w-4" />
                          </button>
                          <button className="rounded p-1.5 text-slate-500 hover:bg-red-50 hover:text-red-600 dark:hover:bg-red-900/30" onClick={() => setDeleting(emp)} title="Delete">
                            <Trash2 className="h-4 w-4" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {/* Mobile / tablet cards */}
            <div className="divide-y divide-slate-100 lg:hidden dark:divide-slate-700">
              {data.map((emp) => (
                <div key={emp.id} className="p-4">
                  <div className="flex items-start justify-between">
                    <div className="flex items-center gap-3">
                      <Avatar name={emp.full_name} src={emp.profile_picture} size={42} />
                      <div>
                        <p className="font-medium">{emp.full_name}</p>
                        <p className="text-xs text-slate-400">{emp.email}</p>
                      </div>
                    </div>
                    <StatusBadge status={emp.status} />
                  </div>
                  <div className="mt-3 grid grid-cols-2 gap-2 text-xs text-slate-500">
                    <span>Dept: {emp.department_name || '—'}</span>
                    <span>Role: {emp.designation || '—'}</span>
                    <span>Salary: {formatCurrency(emp.salary)}</span>
                    <span>Joined: {formatDate(emp.joining_date)}</span>
                  </div>
                  <div className="mt-3 flex gap-2">
                    <button className="btn-secondary flex-1 py-1.5 text-xs" onClick={() => navigate(`/employees/${emp.id}`)}>View</button>
                    <button className="btn-secondary flex-1 py-1.5 text-xs" onClick={() => { setEditing(emp); setFormOpen(true); }}>Edit</button>
                    <button className="btn-danger flex-1 py-1.5 text-xs" onClick={() => setDeleting(emp)}>Delete</button>
                  </div>
                </div>
              ))}
            </div>

            <Pagination
              page={meta.page}
              totalPages={meta.totalPages}
              total={meta.total}
              limit={meta.limit}
              onChange={setPage}
            />
          </>
        )}
      </div>

      <EmployeeForm
        open={formOpen}
        employee={editing}
        onClose={() => setFormOpen(false)}
        onSaved={() => { setFormOpen(false); load(); }}
      />

      <ConfirmDialog
        open={!!deleting}
        title="Delete employee?"
        message={`This will permanently delete "${deleting?.full_name}". This cannot be undone.`}
        confirmLabel="Delete"
        loading={deleteLoading}
        onConfirm={handleDelete}
        onCancel={() => setDeleting(null)}
      />
    </div>
  );
}
