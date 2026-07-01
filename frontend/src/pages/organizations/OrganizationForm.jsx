import { useEffect, useState } from 'react';
import { toast } from 'react-toastify';
import { organizationApi } from '../../api/services';
import { getErrorMessage } from '../../api/axios';
import { validators, runValidation } from '../../utils/helpers';
import Modal from '../../components/Modal';
import FormField from '../../components/FormField';

const EMPTY = {
  name: '', email: '', contactNumber: '', address: '', status: 'active',
  adminName: '', adminEmail: '', adminPassword: '',
};

export default function OrganizationForm({ open, onClose, onSaved, organization }) {
  const isEdit = !!organization;
  const [values, setValues] = useState(EMPTY);
  const [errors, setErrors] = useState({});
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (organization) {
      setValues({
        name: organization.name || '',
        email: organization.email || '',
        contactNumber: organization.contact_number || '',
        address: organization.address || '',
        status: organization.status || 'active',
        adminName: '', adminEmail: '', adminPassword: '',
      });
    } else {
      setValues(EMPTY);
    }
    setErrors({});
  }, [organization, open]);

  const set = (k) => (e) => setValues((v) => ({ ...v, [k]: e.target.value }));

  const handleSubmit = async (e) => {
    e.preventDefault();
    const schema = {
      name: [validators.required],
      email: [validators.required, validators.email],
      contactNumber: [validators.mobile],
    };
    // When creating with an admin, validate the admin block if any field is filled.
    if (!isEdit && (values.adminName || values.adminEmail || values.adminPassword)) {
      schema.adminEmail = [validators.required, validators.email];
      schema.adminPassword = [validators.required, validators.minLength(6)];
    }
    const errs = runValidation(values, schema);
    setErrors(errs);
    if (Object.keys(errs).length) return;

    setLoading(true);
    try {
      const payload = {
        name: values.name.trim(),
        email: values.email.trim(),
        contactNumber: values.contactNumber || undefined,
        address: values.address || undefined,
        status: values.status,
      };
      if (isEdit) {
        await organizationApi.update(organization.id, payload);
        toast.success('Organization updated');
      } else {
        if (values.adminEmail) {
          payload.adminName = values.adminName;
          payload.adminEmail = values.adminEmail.trim();
          payload.adminPassword = values.adminPassword;
        }
        await organizationApi.create(payload);
        toast.success('Organization created');
      }
      onSaved();
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  };

  return (
    <Modal open={open} onClose={onClose} title={isEdit ? 'Edit Organization' : 'New Organization'} size="lg">
      <form onSubmit={handleSubmit} className="space-y-4" noValidate>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <FormField label="Organization name" name="name" error={errors.name} required>
            <input className="input" value={values.name} onChange={set('name')} />
          </FormField>
          <FormField label="Email" name="email" error={errors.email} required>
            <input className="input" value={values.email} onChange={set('email')} />
          </FormField>
          <FormField label="Contact number" name="contactNumber" error={errors.contactNumber}>
            <input className="input" value={values.contactNumber} onChange={set('contactNumber')} placeholder="10 digits" />
          </FormField>
          <FormField label="Status" name="status">
            <select className="input" value={values.status} onChange={set('status')}>
              <option value="active">Active</option>
              <option value="inactive">Inactive</option>
            </select>
          </FormField>
          <div className="sm:col-span-2">
            <FormField label="Address" name="address">
              <textarea className="input" rows={2} value={values.address} onChange={set('address')} />
            </FormField>
          </div>
        </div>

        {!isEdit && (
          <div className="rounded-lg border border-dashed border-slate-300 p-4 dark:border-slate-600">
            <p className="mb-3 text-sm font-medium text-slate-600 dark:text-slate-300">
              Create Organization Admin <span className="font-normal text-slate-400">(optional)</span>
            </p>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
              <FormField label="Admin name" name="adminName">
                <input className="input" value={values.adminName} onChange={set('adminName')} />
              </FormField>
              <FormField label="Admin email" name="adminEmail" error={errors.adminEmail}>
                <input className="input" value={values.adminEmail} onChange={set('adminEmail')} />
              </FormField>
              <FormField label="Admin password" name="adminPassword" error={errors.adminPassword}>
                <input type="password" className="input" value={values.adminPassword} onChange={set('adminPassword')} />
              </FormField>
            </div>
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
