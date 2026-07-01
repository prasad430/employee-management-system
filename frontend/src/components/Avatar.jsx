import { fileUrl, initials } from '../utils/helpers';

export default function Avatar({ name, src, size = 40 }) {
  const dim = { width: size, height: size };
  if (src) {
    return (
      <img
        src={fileUrl(src)}
        alt={name}
        style={dim}
        className="rounded-full object-cover ring-2 ring-white dark:ring-slate-700"
      />
    );
  }
  return (
    <div
      style={dim}
      className="flex items-center justify-center rounded-full bg-brand-100 font-semibold text-brand-700 dark:bg-brand-900/50 dark:text-brand-300"
    >
      {initials(name) || '?'}
    </div>
  );
}
