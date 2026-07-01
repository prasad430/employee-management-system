import { useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { toast } from 'react-toastify';
import { authApi } from '../api/services';
import { getErrorMessage } from '../api/axios';
import { validators, runValidation } from '../utils/helpers';
import FormField from '../components/FormField';

export default function ResetPassword() {
  const [params] = useSearchParams();
  const navigate = useNavigate();
  const [values, setValues] = useState({
    token: params.get('token') || '',
    password: '',
    confirm: '',
  });
  const [errors, setErrors] = useState({});
  const [loading, setLoading] = useState(false);

  const set = (k) => (e) => setValues((v) => ({ ...v, [k]: e.target.value }));

  const handleSubmit = async (e) => {
    e.preventDefault();
    const errs = runValidation(values, {
      token: [validators.required],
      password: [validators.required, validators.minLength(6)],
    });
    if (values.password !== values.confirm) errs.confirm = 'Passwords do not match';
    setErrors(errs);
    if (Object.keys(errs).length) return;

    setLoading(true);
    try {
      await authApi.resetPassword(values.token.trim(), values.password);
      toast.success('Password reset successful. Please log in.');
      navigate('/login');
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex min-h-screen items-center justify-center bg-slate-100 p-4 dark:bg-slate-900">
      <div className="card w-full max-w-md p-6 sm:p-8">
        <h1 className="text-xl font-bold">Reset Password</h1>
        <form onSubmit={handleSubmit} className="mt-6 space-y-4" noValidate>
          <FormField label="Reset token" name="token" error={errors.token} required>
            <input className="input" value={values.token} onChange={set('token')} />
          </FormField>
          <FormField label="New password" name="password" error={errors.password} required>
            <input type="password" className="input" value={values.password} onChange={set('password')} />
          </FormField>
          <FormField label="Confirm password" name="confirm" error={errors.confirm} required>
            <input type="password" className="input" value={values.confirm} onChange={set('confirm')} />
          </FormField>
          <button className="btn-primary w-full" disabled={loading}>
            {loading ? 'Resetting...' : 'Reset password'}
          </button>
        </form>
        <Link to="/login" className="mt-6 block text-center text-sm font-medium text-brand-600 hover:underline">
          Back to login
        </Link>
      </div>
    </div>
  );
}
