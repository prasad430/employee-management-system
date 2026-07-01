import { Link } from 'react-router-dom';
import { ShieldAlert } from 'lucide-react';

export default function Unauthorized() {
  return (
    <div className="flex min-h-screen flex-col items-center justify-center gap-4 p-6 text-center">
      <div className="rounded-full bg-red-100 p-4 text-red-600 dark:bg-red-900/40">
        <ShieldAlert className="h-10 w-10" />
      </div>
      <h1 className="text-2xl font-bold">403 — Access Denied</h1>
      <p className="max-w-sm text-slate-500">You do not have permission to view this page.</p>
      <Link to="/" className="btn-primary">Go home</Link>
    </div>
  );
}
