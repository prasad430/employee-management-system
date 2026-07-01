import { useEffect, useState } from 'react';
import { toast } from 'react-toastify';
import { UploadCloud } from 'lucide-react';
import { employeeApi, organizationApi, departmentApi } from '../../api/services';
import { getErrorMessage } from '../../api/axios';
import { useAuth } from '../../context/AuthContext';
import { ROLES } from '../../utils/constants';
import { validators, runValidation, fileUrl } from '../../utils/helpers';
import Modal from '../../components/Modal';
import FormField from '../../components/FormField';

const EMPTY = {
  fullName: '', email: '', mobileNumber: '', designation: '', salary: '',
  joiningDate: '', status: 'active', organizationId: '', departmentId: '',
  department: '', createLogin: false, password: '',
};

export default function EmployeeForm({ open, onClose, onSaved, employee }) {
  const { role } = useAuth();
  const isSuper = role === ROLES.SUPER_ADMIN;
  const isEdit = !!employee;

  const [values, setValues] = useState(EMPTY);
  const [errors, setErrors] = useState({});
  const [loading, setLoading] = useState(false);
  const [organizations, setOrganizations] = useState([]);
  const [departments, setDepartments] = useState([]);
  const [file, setFile] = useState(null);
  const [preview, setPreview] = useState('');

  // Load organizations for super admin.
  useEffect(() => {
    if (isSuper && open) {
      organizationApi.list({ limit: 100 }).then(({ data }) => setOrganizations(data.data)).catch(() => {});
    }
  }, [isSuper, open]);

  // Populate form when editing / opening.
  useEffect(() => {
    if (employee) {
      setValues({
        ...EMPTY,
        fullName: employee.full_name || '',
        email: employee.email || '',
        mobileNumber: employee.mobile_number || '',
        designation: employee.designation || '',
        salary: employee.salary ?? '',
        joiningDate: employee.joining_date ? employee.joining_date.slice(0, 10) : '',
        status: employee.status || 'active',
        organizationId: employee.organization_id || '',
        departmentId: employee.department_id || '',
      });
      setPreview(employee.profile_picture ? fileUrl(employee.profile_picture) : '');
    } else {
      setValues(EMPTY);
      setPreview('');
    }
    setFile(null);
    setErrors({});
  }, [employee, open]);

  // Load departments whenever the target org changes.
  const targetOrg = isSuper ? values.organizationId : undefined;
  useEffect(() => {
    if (!open) return;
    const params = isSuper ? (targetOrg ? { organizationId: targetOrg } : null) : {};
    if (!params) { setDepartments([]); return; }
    departmentApi.list(params).then(({ data }) => setDepartments(data.data)).catch(() => setDepartments([]));
  }, [open, isSuper, targetOrg]);

  const set = (k) => (e) => {
    const val = e.target.type === 'checkbox' ? e.target.checked : e.target.value;
    setValues((v) => ({ ...v, [k]: val }));
  };

  const onFile = (e) => {
    const f = e.target.files?.[0];
    if (!f) return;
    setFile(f);
    setPreview(URL.createObjectURL(f));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    const schema = {
      fullName: [validators.required],
      email: [validators.required, validators.email],
      mobileNumber: [validators.mobile],
      salary: [validators.numeric],
    };
    if (isSuper && !isEdit) schema.organizationId = [validators.required];
    if (values.createLogin) schema.password = [validators.required, validators.minLength(6)];
    const errs = runValidation(values, schema);
    setErrors(errs);
    if (Object.keys(errs).length) return;

    setLoading(true);
    try {
      if (isEdit) {
        // Update via JSON, then upload avatar separately if a new file was chosen.
        await employeeApi.update(employee.id, {
          fullName: values.fullName,
          email: values.email,
          mobileNumber: values.mobileNumber || undefined,
          designation: values.designation || undefined,
          salary: values.salary === '' ? undefined : values.salary,
          joiningDate: values.joiningDate || undefined,
          status: values.status,
          departmentId: values.departmentId || null,
        });
        if (file) {
          const fd = new FormData();
          fd.append('profilePicture', file);
          await employeeApi.uploadAvatar(employee.id, fd);
        }
        toast.success('Employee updated');
      } else {
        const fd = new FormData();
        fd.append('fullName', values.fullName);
        fd.append('email', values.email);
        if (values.mobileNumber) fd.append('mobileNumber', values.mobileNumber);
        if (values.designation) fd.append('designation', values.designation);
        if (values.salary !== '') fd.append('salary', values.salary);
        if (values.joiningDate) fd.append('joiningDate', values.joiningDate);
        fd.append('status', values.status);
        if (isSuper) fd.append('organizationId', values.organizationId);
        if (values.departmentId) fd.append('departmentId', values.departmentId);
        else if (values.department) fd.append('department', values.department);
        if (values.createLogin) {
          fd.append('createLogin', 'true');
          fd.append('password', values.password);
        }
        if (file) fd.append('profilePicture', file);
        await employeeApi.create(fd);
        toast.success('Employee created');
      }
      onSaved();
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  };

  return (
    <Modal open={open} onClose={onClose} title={isEdit ? 'Edit Employee' : 'Add Employee'} size="xl">
      <form onSubmit={handleSubmit} className="space-y-4" noValidate>
        {/* Avatar */}
        <div className="flex items-center gap-4">
          {preview ? (
            <img src={preview} alt="preview" className="h-16 w-16 rounded-full object-cover" />
          ) : (
            <div className="flex h-16 w-16 items-center justify-center rounded-full bg-slate-100 text-slate-400 dark:bg-slate-700">
              <UploadCloud className="h-6 w-6" />
            </div>
          )}
          <label className="btn-secondary cursor-pointer">
            <UploadCloud className="h-4 w-4" /> Upload photo
            <input type="file" accept="image/*" className="hidden" onChange={onFile} />
          </label>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <FormField label="Full name" name="fullName" error={errors.fullName} required>
            <input className="input" value={values.fullName} onChange={set('fullName')} />
          </FormField>
          <FormField label="Email" name="email" error={errors.email} required>
            <input className="input" value={values.email} onChange={set('email')} />
          </FormField>
          <FormField label="Mobile number" name="mobileNumber" error={errors.mobileNumber}>
            <input className="input" value={values.mobileNumber} onChange={set('mobileNumber')} placeholder="10 digits" />
          </FormField>
          <FormField label="Designation" name="designation">
            <input className="input" value={values.designation} onChange={set('designation')} />
          </FormField>

          {isSuper && !isEdit && (
            <FormField label="Organization" name="organizationId" error={errors.organizationId} required>
              <select className="input" value={values.organizationId} onChange={set('organizationId')}>
                <option value="">Select organization</option>
                {organizations.map((o) => (
                  <option key={o.id} value={o.id}>{o.name}</option>
                ))}
              </select>
            </FormField>
          )}

          <FormField label="Department" name="departmentId">
            <select className="input" value={values.departmentId} onChange={set('departmentId')}>
              <option value="">{departments.length ? 'Select department' : 'No departments'}</option>
              {departments.map((d) => (
                <option key={d.id} value={d.id}>{d.name}</option>
              ))}
            </select>
          </FormField>

          {/* Free-text department fallback when none exist yet */}
          {!departments.length && (
            <FormField label="Or new department name" name="department">
              <input className="input" value={values.department} onChange={set('department')} placeholder="e.g. Engineering" />
            </FormField>
          )}

          <FormField label="Salary" name="salary" error={errors.salary}>
            <input type="number" min="0" className="input" value={values.salary} onChange={set('salary')} />
          </FormField>
          <FormField label="Joining date" name="joiningDate">
            <input type="date" className="input" value={values.joiningDate} onChange={set('joiningDate')} />
          </FormField>
          <FormField label="Status" name="status">
            <select className="input" value={values.status} onChange={set('status')}>
              <option value="active">Active</option>
              <option value="inactive">Inactive</option>
            </select>
          </FormField>
        </div>

        {!isEdit && (
          <div className="rounded-lg border border-dashed border-slate-300 p-4 dark:border-slate-600">
            <label className="flex items-center gap-2 text-sm font-medium">
              <input type="checkbox" checked={values.createLogin} onChange={set('createLogin')} className="rounded" />
              Create a login account for this employee
            </label>
            {values.createLogin && (
              <div className="mt-3">
                <FormField label="Login password" name="password" error={errors.password} required>
                  <input type="password" className="input sm:w-1/2" value={values.password} onChange={set('password')} />
                </FormField>
              </div>
            )}
          </div>
        )}

        <div className="flex justify-end gap-3 pt-2">
          <button type="button" className="btn-secondary" onClick={onClose}>Cancel</button>
          <button className="btn-primary" disabled={loading}>
            {loading ? 'Saving...' : isEdit ? 'Update' : 'Create'}
          </button>
        </div>
      </form>
    </Modal>
  );
}
