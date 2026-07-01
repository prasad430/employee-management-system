import { useState } from 'react';
import { Link } from 'react-router-dom';
import { toast } from 'react-toastify';
import { authApi } from '../api/services';
import { getErrorMessage } from '../api/axios';
import { validators, runValidation } from '../utils/helpers';
import FormField from '../components/FormField';

export default function ForgotPassword() {
  const [email, setEmail] = useState('');
  const [errors, setErrors] = useState({});
  const [loading, setLoading] = useState(false);
  const [resetToken, setResetToken] = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    const errs = runValidation({ email }, { email: [validators.required, validators.email] });
    setErrors(errs);
    if (Object.keys(errs).length) return;

    setLoading(true);
    try {
      const { data } = await authApi.forgotPassword(email.trim());
      toast.success(data.message);
      // Dev convenience: backend returns the token so the flow is testable.
      if (data.data?.resetToken) setResetToken(data.data.resetToken);
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex min-h-screen items-center justify-center bg-slate-100 p-4 dark:bg-slate-900">
      <div className="card w-full max-w-md p-6 sm:p-8">
        <h1 className="text-xl font-bold">Forgot Password</h1>
        <p className="mt-1 text-sm text-slate-500">
          Enter your email and we'll generate a reset token.
        </p>

        <form onSubmit={handleSubmit} className="mt-6 space-y-4" noValidate>
          <FormField label="Email" name="email" error={errors.email} required>
            <input
              id="email"
              type="email"
              className="input"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
            />
          </FormField>
          <button className="btn-primary w-full" disabled={loading}>
            {loading ? 'Sending...' : 'Send reset token'}
          </button>
        </form>

        {resetToken && (
          <div className="mt-4 rounded-lg bg-amber-50 p-3 text-xs text-amber-800 dark:bg-amber-900/30 dark:text-amber-200">
            <p className="font-semibold">Reset token (dev only):</p>
            <code className="break-all">{resetToken}</code>
            <Link to={`/reset-password?token=${resetToken}`} className="mt-2 block font-medium text-brand-600 hover:underline">
              → Continue to reset password
            </Link>
          </div>
        )}

        <Link to="/login" className="mt-6 block text-center text-sm font-medium text-brand-600 hover:underline">
          Back to login
        </Link>
      </div>
    </div>
  );
}
