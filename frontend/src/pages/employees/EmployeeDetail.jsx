import { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { toast } from 'react-toastify';
import { ArrowLeft, Mail, Phone, Building2, Calendar, DollarSign, Briefcase, Hash } from 'lucide-react';
import { employeeApi } from '../../api/services';
import { getErrorMessage } from '../../api/axios';
import { formatCurrency, formatDate } from '../../utils/helpers';
import PageHeader from '../../components/PageHeader';
import Spinner from '../../components/Spinner';
import StatusBadge from '../../components/StatusBadge';
import Avatar from '../../components/Avatar';

function DetailRow({ icon: Icon, label, value }) {
  return (
    <div className="flex items-center gap-3 border-b border-slate-100 py-3 last:border-0 dark:border-slate-700">
      <Icon className="h-5 w-5 text-slate-400" />
      <span className="w-32 text-sm text-slate-500">{label}</span>
      <span className="text-sm font-medium">{value || '—'}</span>
    </div>
  );
}

export default function EmployeeDetail() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [employee, setEmployee] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    employeeApi
      .get(id)
      .then(({ data }) => setEmployee(data.data))
      .catch((err) => {
        toast.error(getErrorMessage(err));
        navigate('/employees');
      })
      .finally(() => setLoading(false));
  }, [id, navigate]);

  if (loading) return <Spinner full />;
  if (!employee) return null;

  return (
    <div className="mx-auto max-w-3xl">
      <button className="mb-4 flex items-center gap-1 text-sm text-slate-500 hover:text-brand-600" onClick={() => navigate(-1)}>
        <ArrowLeft className="h-4 w-4" /> Back
      </button>

      <div className="card overflow-hidden">
        <div className="flex flex-col items-center gap-4 bg-gradient-to-r from-brand-600 to-brand-700 p-6 text-center text-white sm:flex-row sm:text-left">
          <Avatar name={employee.full_name} src={employee.profile_picture} size={80} />
          <div>
            <h2 className="text-xl font-bold">{employee.full_name}</h2>
            <p className="text-brand-100">{employee.designation || 'Employee'}</p>
            <div className="mt-2 flex justify-center gap-2 sm:justify-start">
              <span className="rounded-full bg-white/20 px-2.5 py-0.5 text-xs">{employee.employee_code}</span>
            </div>
          </div>
          <div className="sm:ml-auto"><StatusBadge status={employee.status} /></div>
        </div>

        <div className="grid grid-cols-1 gap-x-8 p-6 sm:grid-cols-2">
          <DetailRow icon={Hash} label="Employee ID" value={employee.employee_code} />
          <DetailRow icon={Mail} label="Email" value={employee.email} />
          <DetailRow icon={Phone} label="Mobile" value={employee.mobile_number} />
          <DetailRow icon={Building2} label="Department" value={employee.department_name} />
          <DetailRow icon={Briefcase} label="Designation" value={employee.designation} />
          <DetailRow icon={DollarSign} label="Salary" value={formatCurrency(employee.salary)} />
          <DetailRow icon={Calendar} label="Joining Date" value={formatDate(employee.joining_date)} />
          <DetailRow icon={Building2} label="Organization" value={employee.organization_name} />
        </div>
      </div>
    </div>
  );
}
