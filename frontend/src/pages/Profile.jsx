import { useEffect, useState } from 'react';
import { toast } from 'react-toastify';
import { Mail, Phone, Building2, Calendar, DollarSign, Briefcase, Hash, UploadCloud, Save } from 'lucide-react';
import { employeeApi } from '../api/services';
import { getErrorMessage } from '../api/axios';
import { validators, runValidation, formatCurrency, formatDate, fileUrl } from '../utils/helpers';
import PageHeader from '../components/PageHeader';
import Spinner from '../components/Spinner';
import StatusBadge from '../components/StatusBadge';
import FormField from '../components/FormField';
import Avatar from '../components/Avatar';

function InfoRow({ icon: Icon, label, value }) {
  return (
    <div className="flex items-center gap-3 border-b border-slate-100 py-3 last:border-0 dark:border-slate-700">
      <Icon className="h-5 w-5 text-slate-400" />
      <span className="w-32 text-sm text-slate-500">{label}</span>
      <span className="text-sm font-medium">{value || '—'}</span>
    </div>
  );
}

export default function Profile() {
  const [employee, setEmployee] = useState(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [values, setValues] = useState({ fullName: '', mobileNumber: '' });
  const [errors, setErrors] = useState({});

  const load = () =>
    employeeApi
      .me()
      .then(({ data }) => {
        setEmployee(data.data);
        setValues({ fullName: data.data.full_name || '', mobileNumber: data.data.mobile_number || '' });
      })
      .catch((err) => toast.error(getErrorMessage(err)))
      .finally(() => setLoading(false));

  useEffect(() => { load(); }, []);

  const set = (k) => (e) => setValues((v) => ({ ...v, [k]: e.target.value }));

  const handleSave = async (e) => {
    e.preventDefault();
    const errs = runValidation(values, {
      fullName: [validators.required],
      mobileNumber: [validators.mobile],
    });
    setErrors(errs);
    if (Object.keys(errs).length) return;

    setSaving(true);
    try {
      await employeeApi.update(employee.id, values);
      toast.success('Profile updated');
      load();
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  const onAvatar = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const fd = new FormData();
    fd.append('profilePicture', file);
    try {
      await employeeApi.uploadAvatar(employee.id, fd);
      toast.success('Profile picture updated');
      load();
    } catch (err) {
      toast.error(getErrorMessage(err));
    }
  };

  if (loading) return <Spinner full />;
  if (!employee) return null;

  return (
    <div className="mx-auto max-w-4xl">
      <PageHeader title="My Profile" subtitle="View and update your personal information" />

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        {/* Summary card */}
        <div className="card p-6 text-center lg:col-span-1">
          <div className="relative mx-auto w-fit">
            <img
              src={employee.profile_picture ? fileUrl(employee.profile_picture) : undefined}
              alt=""
              className={employee.profile_picture ? 'h-24 w-24 rounded-full object-cover' : 'hidden'}
            />
            {!employee.profile_picture && (
              <div className="mx-auto"><Avatar name={employee.full_name} size={96} /></div>
            )}
            <label className="absolute bottom-0 right-0 cursor-pointer rounded-full bg-brand-600 p-2 text-white shadow hover:bg-brand-700">
              <UploadCloud className="h-4 w-4" />
              <input type="file" accept="image/*" className="hidden" onChange={onAvatar} />
            </label>
          </div>
          <h2 className="mt-4 text-lg font-bold">{employee.full_name}</h2>
          <p className="text-sm text-slate-500">{employee.designation || 'Employee'}</p>
          <div className="mt-3 flex justify-center"><StatusBadge status={employee.status} /></div>
        </div>

        {/* Editable details */}
        <div className="card p-6 lg:col-span-2">
          <form onSubmit={handleSave} className="space-y-4" noValidate>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <FormField label="Full name" name="fullName" error={errors.fullName} required>
                <input className="input" value={values.fullName} onChange={set('fullName')} />
              </FormField>
              <FormField label="Mobile number" name="mobileNumber" error={errors.mobileNumber}>
                <input className="input" value={values.mobileNumber} onChange={set('mobileNumber')} />
              </FormField>
            </div>
            <div className="flex justify-end">
              <button className="btn-primary" disabled={saving}>
                <Save className="h-4 w-4" /> {saving ? 'Saving...' : 'Save changes'}
              </button>
            </div>
          </form>

          <div className="mt-4 border-t border-slate-100 pt-4 dark:border-slate-700">
            <h3 className="mb-2 text-sm font-semibold text-slate-500">Read-only details</h3>
            <div className="grid grid-cols-1 gap-x-8 sm:grid-cols-2">
              <InfoRow icon={Hash} label="Employee ID" value={employee.employee_code} />
              <InfoRow icon={Mail} label="Email" value={employee.email} />
              <InfoRow icon={Building2} label="Department" value={employee.department_name} />
              <InfoRow icon={Briefcase} label="Designation" value={employee.designation} />
              <InfoRow icon={DollarSign} label="Salary" value={formatCurrency(employee.salary)} />
              <InfoRow icon={Calendar} label="Joining Date" value={formatDate(employee.joining_date)} />
              <InfoRow icon={Building2} label="Organization" value={employee.organization_name} />
              <InfoRow icon={Phone} label="Mobile" value={employee.mobile_number} />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
