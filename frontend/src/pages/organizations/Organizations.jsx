import { useCallback, useEffect, useState } from 'react';
import { toast } from 'react-toastify';
import { Plus, Pencil, Trash2, Search, Building2, Mail, Phone, Users } from 'lucide-react';
import { organizationApi } from '../../api/services';
import { getErrorMessage } from '../../api/axios';
import { PAGE_SIZE } from '../../utils/constants';
import useDebounce from '../../hooks/useDebounce';
import PageHeader from '../../components/PageHeader';
import Spinner from '../../components/Spinner';
import Pagination from '../../components/Pagination';
import StatusBadge from '../../components/StatusBadge';
import ConfirmDialog from '../../components/ConfirmDialog';
import EmptyState from '../../components/EmptyState';
import OrganizationForm from './OrganizationForm';

export default function Organizations() {
  const [data, setData] = useState([]);
  const [meta, setMeta] = useState({ page: 1, totalPages: 1, total: 0, limit: PAGE_SIZE });
  const [loading, setLoading] = useState(true);
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState('');
  const [status, setStatus] = useState('');
  const debouncedSearch = useDebounce(search, 400);

  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [deleting, setDeleting] = useState(null);
  const [deleteLoading, setDeleteLoading] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const { data: res } = await organizationApi.list({
        page, limit: PAGE_SIZE, search: debouncedSearch, status,
      });
      setData(res.data);
      setMeta(res.meta);
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  }, [page, debouncedSearch, status]);

  useEffect(() => { load(); }, [load]);
  useEffect(() => { setPage(1); }, [debouncedSearch, status]);

  const handleDelete = async () => {
    setDeleteLoading(true);
    try {
      await organizationApi.remove(deleting.id);
      toast.success('Organization deleted');
      setDeleting(null);
      // Step back a page if we just removed the last row on it.
      if (data.length === 1 && page > 1) setPage((p) => p - 1);
      else load();
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setDeleteLoading(false);
    }
  };

  return (
    <div>
      <PageHeader
        title="Organizations"
        subtitle="Manage all organizations on the platform"
        actions={
          <button className="btn-primary" onClick={() => { setEditing(null); setFormOpen(true); }}>
            <Plus className="h-4 w-4" /> New Organization
          </button>
        }
      />

      {/* Filters */}
      <div className="card mb-4 flex flex-col gap-3 p-4 sm:flex-row sm:items-center">
        <div className="relative flex-1">
          <Search className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
          <input
            className="input pl-9"
            placeholder="Search by name or email..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>
        <select className="input sm:w-48" value={status} onChange={(e) => setStatus(e.target.value)}>
          <option value="">All statuses</option>
          <option value="active">Active</option>
          <option value="inactive">Inactive</option>
        </select>
      </div>

      <div className="card overflow-hidden">
        {loading ? (
          <Spinner full />
        ) : data.length === 0 ? (
          <EmptyState icon={Building2} title="No organizations found" message="Create your first organization to get started." />
        ) : (
          <>
            {/* Desktop table */}
            <div className="hidden overflow-x-auto md:block">
              <table className="w-full text-sm">
                <thead className="bg-slate-50 text-left text-xs uppercase tracking-wide text-slate-500 dark:bg-slate-700/50">
                  <tr>
                    <th className="px-5 py-3 font-semibold">Organization</th>
                    <th className="px-5 py-3 font-semibold">Contact</th>
                    <th className="px-5 py-3 font-semibold">Employees</th>
                    <th className="px-5 py-3 font-semibold">Status</th>
                    <th className="px-5 py-3 text-right font-semibold">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-700">
                  {data.map((org) => (
                    <tr key={org.id} className="hover:bg-slate-50 dark:hover:bg-slate-700/30">
                      <td className="px-5 py-3">
                        <div className="font-medium">{org.name}</div>
                        <div className="flex items-center gap-1 text-xs text-slate-400">
                          <Mail className="h-3 w-3" /> {org.email}
                        </div>
                      </td>
                      <td className="px-5 py-3 text-slate-600 dark:text-slate-300">
                        <div className="flex items-center gap-1"><Phone className="h-3 w-3 text-slate-400" /> {org.contact_number || '—'}</div>
                      </td>
                      <td className="px-5 py-3">
                        <span className="inline-flex items-center gap-1 text-slate-600 dark:text-slate-300">
                          <Users className="h-4 w-4 text-slate-400" /> {org.employee_count}
                        </span>
                      </td>
                      <td className="px-5 py-3"><StatusBadge status={org.status} /></td>
                      <td className="px-5 py-3">
                        <div className="flex justify-end gap-1">
                          <button className="rounded p-1.5 text-slate-500 hover:bg-slate-100 hover:text-brand-600 dark:hover:bg-slate-700" onClick={() => { setEditing(org); setFormOpen(true); }} title="Edit">
                            <Pencil className="h-4 w-4" />
                          </button>
                          <button className="rounded p-1.5 text-slate-500 hover:bg-red-50 hover:text-red-600 dark:hover:bg-red-900/30" onClick={() => setDeleting(org)} title="Delete">
                            <Trash2 className="h-4 w-4" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {/* Mobile cards */}
            <div className="divide-y divide-slate-100 md:hidden dark:divide-slate-700">
              {data.map((org) => (
                <div key={org.id} className="p-4">
                  <div className="flex items-start justify-between">
                    <div>
                      <p className="font-medium">{org.name}</p>
                      <p className="text-xs text-slate-400">{org.email}</p>
                    </div>
                    <StatusBadge status={org.status} />
                  </div>
                  <div className="mt-2 flex items-center gap-4 text-xs text-slate-500">
                    <span className="flex items-center gap-1"><Phone className="h-3 w-3" /> {org.contact_number || '—'}</span>
                    <span className="flex items-center gap-1"><Users className="h-3 w-3" /> {org.employee_count} employees</span>
                  </div>
                  <div className="mt-3 flex gap-2">
                    <button className="btn-secondary flex-1 py-1.5 text-xs" onClick={() => { setEditing(org); setFormOpen(true); }}>Edit</button>
                    <button className="btn-danger flex-1 py-1.5 text-xs" onClick={() => setDeleting(org)}>Delete</button>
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

      <OrganizationForm
        open={formOpen}
        organization={editing}
        onClose={() => setFormOpen(false)}
        onSaved={() => { setFormOpen(false); load(); }}
      />

      <ConfirmDialog
        open={!!deleting}
        title="Delete organization?"
        message={`This will permanently delete "${deleting?.name}" and all of its employees, admins and departments. This cannot be undone.`}
        confirmLabel="Delete"
        loading={deleteLoading}
        onConfirm={handleDelete}
        onCancel={() => setDeleting(null)}
      />
    </div>
  );
}
