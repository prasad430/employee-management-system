export default function StatusBadge({ status }) {
  const isActive = status === 'active';
  return (
    <span className={isActive ? 'badge-active' : 'badge-inactive'}>
      <span className={`mr-1.5 inline-block h-1.5 w-1.5 rounded-full ${isActive ? 'bg-green-500' : 'bg-slate-400'}`} />
      {isActive ? 'Active' : 'Inactive'}
    </span>
  );
}
