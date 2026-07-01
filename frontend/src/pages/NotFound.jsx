import { Link } from 'react-router-dom';
import { Compass } from 'lucide-react';

export default function NotFound() {
  return (
    <div className="flex min-h-screen flex-col items-center justify-center gap-4 p-6 text-center">
      <div className="rounded-full bg-brand-100 p-4 text-brand-600 dark:bg-brand-900/40">
        <Compass className="h-10 w-10" />
      </div>
      <h1 className="text-3xl font-bold">404 — Page Not Found</h1>
      <p className="max-w-sm text-slate-500">The page you're looking for doesn't exist or has moved.</p>
      <Link to="/" className="btn-primary">Back to safety</Link>
    </div>
  );
}
