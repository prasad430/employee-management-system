import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { toast } from 'react-toastify';
import { authApi } from '../api/services';
import { getErrorMessage } from '../api/axios';
import { validators, runValidation } from '../utils/helpers';
import FormField from '../components/FormField';
import PageHeader from '../components/PageHeader';

export default function ChangePassword() {
  const navigate = useNavigate();
  const [values, setValues] = useState({ currentPassword: '', newPassword: '', confirm: '' });
  const [errors, setErrors] = useState({});
  const [loading, setLoading] = useState(false);

  const set = (k) => (e) => setValues((v) => ({ ...v, [k]: e.target.value }));

  const handleSubmit = async (e) => {
    e.preventDefault();
    const errs = runValidation(values, {
      currentPassword: [validators.required],
      newPassword: [validators.required, validators.minLength(6)],
    });
    if (values.newPassword !== values.confirm) errs.confirm = 'Passwords do not match';
    setErrors(errs);
    if (Object.keys(errs).length) return;

    setLoading(true);
    try {
      await authApi.changePassword({
        currentPassword: values.currentPassword,
        newPassword: values.newPassword,
      });
      toast.success('Password changed successfully');
      navigate(-1);
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="mx-auto max-w-lg">
      <PageHeader title="Change Password" subtitle="Update your account password" />
      <div className="card p-6">
        <form onSubmit={handleSubmit} className="space-y-4" noValidate>
          <FormField label="Current password" name="currentPassword" error={errors.currentPassword} required>
            <input type="password" className="input" value={values.currentPassword} onChange={set('currentPassword')} />
          </FormField>
          <FormField label="New password" name="newPassword" error={errors.newPassword} required>
            <input type="password" className="input" value={values.newPassword} onChange={set('newPassword')} />
          </FormField>
          <FormField label="Confirm new password" name="confirm" error={errors.confirm} required>
            <input type="password" className="input" value={values.confirm} onChange={set('confirm')} />
          </FormField>
          <div className="flex justify-end gap-3">
            <button type="button" className="btn-secondary" onClick={() => navigate(-1)}>Cancel</button>
            <button className="btn-primary" disabled={loading}>{loading ? 'Saving...' : 'Update password'}</button>
          </div>
        </form>
      </div>
    </div>
  );
}
