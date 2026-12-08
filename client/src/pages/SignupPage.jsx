import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ArrowRight, GraduationCap, Loader2, Lock, Mail, UserRound } from 'lucide-react';
import { authApi } from '../services/api';
import AlertBanner from '../components/AlertBanner';

const inputClass = 'w-full pl-10 pr-4 py-2.5 bg-slate-50 dark:bg-navy-950 border border-slate-200 dark:border-slate-800 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500 dark:text-white transition-colors';

export default function SignupPage() {
  const [form, setForm] = useState({ name: '', email: '', password: '', confirmPassword: '', role: 'STUDENT', phoneNo: '', gender: 'Other', dob: '', street: '', city: '', state: '', pin: '' });
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const navigate = useNavigate();
  const update = (field) => (event) => setForm((current) => ({ ...current, [field]: event.target.value }));

  const handleSubmit = async (event) => {
    event.preventDefault();
    setError('');
    const email = form.email.trim();
    if (!form.name.trim() || !email || !form.password || !form.confirmPassword || !form.role) {
      setError('Complete all fields to create your account.'); return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email)) {
      setError('Enter a valid institutional email address.'); return;
    }
    if (form.password.length < 8) {
      setError('Password must be at least 8 characters long.'); return;
    }
    if (form.password !== form.confirmPassword) {
      setError('Passwords do not match.'); return;
    }
    setSubmitting(true);
    try {
      const { street, city, state, pin, ...account } = form;
      const response = await authApi.register({
        ...account, name: form.name.trim(), email, phoneNo: form.phoneNo.trim(),
        ...(form.role === 'STUDENT' ? { address: { street, city, state, pin } } : {})
      });
      if (response.data.success) {
        navigate('/login', { replace: true, state: { signupSuccess: 'Your account was created. Sign in with your new credentials.' } });
      } else setError(response.data.message || 'Unable to create your account.');
    } catch (requestError) {
      setError(requestError.response?.data?.message || 'Server connection error. Ensure the backend is running.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-navy-950 flex flex-col justify-center py-12 sm:px-6 lg:px-8 transition-colors duration-200">
      <div className="sm:mx-auto sm:w-full sm:max-w-md text-center">
        <Link to="/" className="inline-flex items-center gap-2 mb-4">
          <div className="w-12 h-12 rounded-2xl bg-gradient-to-tr from-indigo-600 via-indigo-700 to-purple-600 flex items-center justify-center text-white shadow-lg shadow-indigo-500/25"><GraduationCap className="w-7 h-7" /></div>
        </Link>
        <h2 className="text-2xl sm:text-3xl font-extrabold text-slate-900 dark:text-white tracking-tight">Create your account</h2>
        <p className="mt-2 text-xs sm:text-sm text-slate-500 dark:text-slate-400">Join the University Portal as a student or faculty member</p>
      </div>
      <div className="mt-8 sm:mx-auto sm:w-full sm:max-w-md px-4">
        <div className="bg-white dark:bg-navy-900 py-8 px-6 sm:px-10 shadow-xl shadow-slate-200/50 dark:shadow-none rounded-2xl border border-slate-200 dark:border-slate-800">
          <AlertBanner type="error" message={error} onClose={() => setError('')} />
          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label htmlFor="signup-name" className="block text-xs font-semibold uppercase tracking-wider text-slate-600 dark:text-slate-300 mb-1.5">Full name</label>
              <div className="relative"><div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-slate-400"><UserRound className="w-4 h-4" /></div><input id="signup-name" autoComplete="name" required maxLength={100} value={form.name} onChange={update('name')} placeholder="Your full name" className={inputClass} /></div>
            </div>
            <div>
              <label htmlFor="signup-email" className="block text-xs font-semibold uppercase tracking-wider text-slate-600 dark:text-slate-300 mb-1.5">Institutional email</label>
              <div className="relative"><div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-slate-400"><Mail className="w-4 h-4" /></div><input id="signup-email" type="email" autoComplete="email" required value={form.email} onChange={update('email')} placeholder="you@univ.edu" className={inputClass} /></div>
            </div>
            <div>
              <label htmlFor="signup-password" className="block text-xs font-semibold uppercase tracking-wider text-slate-600 dark:text-slate-300 mb-1.5">Password</label>
              <div className="relative"><div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-slate-400"><Lock className="w-4 h-4" /></div><input id="signup-password" type="password" autoComplete="new-password" minLength={8} maxLength={128} required value={form.password} onChange={update('password')} placeholder="At least 8 characters" className={inputClass} /></div>
            </div>
            <div>
              <label htmlFor="signup-confirm" className="block text-xs font-semibold uppercase tracking-wider text-slate-600 dark:text-slate-300 mb-1.5">Confirm password</label>
              <div className="relative"><div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-slate-400"><Lock className="w-4 h-4" /></div><input id="signup-confirm" type="password" autoComplete="new-password" required value={form.confirmPassword} onChange={update('confirmPassword')} placeholder="Re-enter your password" className={inputClass} /></div>
            </div>
            <div>
              <label htmlFor="signup-role" className="block text-xs font-semibold uppercase tracking-wider text-slate-600 dark:text-slate-300 mb-1.5">Account role</label>
              <select id="signup-role" required value={form.role} onChange={update('role')} className="w-full px-3.5 py-2.5 bg-slate-50 dark:bg-navy-950 border border-slate-200 dark:border-slate-800 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500 dark:text-white"><option value="STUDENT">Student</option><option value="FACULTY">Faculty</option></select>
            </div>
            <div>
              <label htmlFor="signup-phone" className="block text-xs font-semibold uppercase tracking-wider text-slate-600 dark:text-slate-300 mb-1.5">Phone number</label>
              <input id="signup-phone" type="tel" autoComplete="tel" required maxLength={20} value={form.phoneNo} onChange={update('phoneNo')} placeholder="Your contact number" className="w-full px-3.5 py-2.5 bg-slate-50 dark:bg-navy-950 border border-slate-200 dark:border-slate-800 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500 dark:text-white" />
            </div>
            {form.role === 'STUDENT' && <>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label htmlFor="signup-gender" className="block text-xs font-semibold uppercase tracking-wider text-slate-600 dark:text-slate-300 mb-1.5">Gender</label>
                  <select id="signup-gender" required value={form.gender} onChange={update('gender')} className="w-full px-3.5 py-2.5 bg-slate-50 dark:bg-navy-950 border border-slate-200 dark:border-slate-800 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500 dark:text-white"><option>Other</option><option>Female</option><option>Male</option></select>
                </div>
                <div>
                  <label htmlFor="signup-dob" className="block text-xs font-semibold uppercase tracking-wider text-slate-600 dark:text-slate-300 mb-1.5">Date of birth</label>
                  <input id="signup-dob" type="date" required max={new Date().toISOString().slice(0, 10)} value={form.dob} onChange={update('dob')} className="w-full px-3 py-2.5 bg-slate-50 dark:bg-navy-950 border border-slate-200 dark:border-slate-800 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500 dark:text-white" />
                </div>
              </div>
              <div>
                <label htmlFor="signup-street" className="block text-xs font-semibold uppercase tracking-wider text-slate-600 dark:text-slate-300 mb-1.5">Street address</label>
                <input id="signup-street" required maxLength={100} value={form.street} onChange={update('street')} placeholder="Street and building" className="w-full px-3.5 py-2.5 bg-slate-50 dark:bg-navy-950 border border-slate-200 dark:border-slate-800 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500 dark:text-white" />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div><label htmlFor="signup-city" className="block text-xs font-semibold uppercase tracking-wider text-slate-600 dark:text-slate-300 mb-1.5">City</label><input id="signup-city" required maxLength={100} value={form.city} onChange={update('city')} className="w-full px-3.5 py-2.5 bg-slate-50 dark:bg-navy-950 border border-slate-200 dark:border-slate-800 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500 dark:text-white" /></div>
                <div><label htmlFor="signup-state" className="block text-xs font-semibold uppercase tracking-wider text-slate-600 dark:text-slate-300 mb-1.5">State</label><input id="signup-state" required maxLength={100} value={form.state} onChange={update('state')} className="w-full px-3.5 py-2.5 bg-slate-50 dark:bg-navy-950 border border-slate-200 dark:border-slate-800 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500 dark:text-white" /></div>
                <div className="col-span-2"><label htmlFor="signup-pin" className="block text-xs font-semibold uppercase tracking-wider text-slate-600 dark:text-slate-300 mb-1.5">Postal code</label><input id="signup-pin" required maxLength={100} value={form.pin} onChange={update('pin')} className="w-full px-3.5 py-2.5 bg-slate-50 dark:bg-navy-950 border border-slate-200 dark:border-slate-800 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500 dark:text-white" /></div>
              </div>
            </>}
            <button type="submit" disabled={submitting} className="w-full py-2.5 px-4 rounded-xl text-sm font-semibold text-white bg-indigo-600 hover:bg-indigo-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-indigo-500 shadow-md shadow-indigo-600/30 transition-all flex items-center justify-center gap-2 disabled:opacity-60">
              {submitting ? <><Loader2 className="w-4 h-4 animate-spin" /><span>Creating account...</span></> : <><span>Sign Up</span><ArrowRight className="w-4 h-4" /></>}
            </button>
          </form>
          <p className="mt-5 text-center text-sm text-slate-500 dark:text-slate-400">Already have an account? <Link to="/login" className="font-semibold text-indigo-600 hover:text-indigo-500 dark:text-indigo-400">Sign In</Link></p>
        </div>
      </div>
    </div>
  );
}
