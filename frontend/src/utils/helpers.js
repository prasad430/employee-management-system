/** Simple client-side field validators mirroring the backend rules. */
export const validators = {
  required: (v) => (v == null || String(v).trim() === '' ? 'This field is required' : ''),
  email: (v) => (/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v) ? '' : 'Enter a valid email address'),
  mobile: (v) => (!v || /^\d{10}$/.test(v) ? '' : 'Mobile number must be 10 digits'),
  numeric: (v) => (!v || (!Number.isNaN(Number(v)) && Number(v) >= 0) ? '' : 'Must be a positive number'),
  minLength: (n) => (v) => (String(v || '').length >= n ? '' : `Must be at least ${n} characters`),
};

/** Run a map of { field: [rules] } against values; returns { field: message }. */
export function runValidation(values, schema) {
  const errors = {};
  for (const [field, rules] of Object.entries(schema)) {
    for (const rule of rules) {
      const msg = rule(values[field]);
      if (msg) {
        errors[field] = msg;
        break;
      }
    }
  }
  return errors;
}

export function formatCurrency(value) {
  if (value == null || value === '') return '—';
  return new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD', maximumFractionDigits: 0 }).format(value);
}

export function formatDate(value) {
  if (!value) return '—';
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return value;
  return d.toLocaleDateString('en-US', { year: 'numeric', month: 'short', day: 'numeric' });
}

/** Resolve an uploaded file path to a full URL served by the backend. */
export function fileUrl(filename) {
  if (!filename) return '';
  return `/uploads/${filename}`;
}

/** Initials for the avatar fallback. */
export function initials(name = '') {
  return name
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((n) => n[0]?.toUpperCase())
    .join('');
}
