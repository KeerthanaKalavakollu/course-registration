import React, { useState, useEffect } from 'react';
import { registrationsApi, semestersApi } from '../services/api';
import { ClipboardList, Search, Edit2, Trash2, Loader2, AlertCircle, CheckCircle2 } from 'lucide-react';
import Modal from '../components/Modal';
import AlertBanner from '../components/AlertBanner';

export const AllRegistrationsPage = () => {
  const [registrations, setRegistrations] = useState([]);
  const [semesters, setSemesters] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [alert, setAlert] = useState(null);

  // Edit status modal
  const [isEditOpen, setIsEditOpen] = useState(false);
  const [isDeleteOpen, setIsDeleteOpen] = useState(false);
  const [activeReg, setActiveReg] = useState(null);
  const [editStatus, setEditStatus] = useState('Completed');
  const [submitting, setSubmitting] = useState(false);

  const fetchRegistrations = async () => {
    try {
      setLoading(true);
      const params = {};
      if (statusFilter) params.status = statusFilter;

      const res = await registrationsApi.getAll(params);
      if (res.data.success) {
        setRegistrations(res.data.data);
      }
    } catch (err) {
      setAlert({ type: 'error', message: err.response?.data?.message || 'Error loading registrations' });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchRegistrations();
    semestersApi.getAll().then(res => {
      if (res.data.success) setSemesters(res.data.data);
    }).catch(console.error);
  }, [statusFilter]);

  const handleOpenEdit = (reg) => {
    setActiveReg(reg);
    setEditStatus(reg.status);
    setIsEditOpen(true);
  };

  const handleOpenDelete = (reg) => {
    setActiveReg(reg);
    setIsDeleteOpen(true);
  };

  const handleStatusSubmit = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      const res = await registrationsApi.updateStatus(activeReg.registrationId, { status: editStatus });
      setAlert({ type: 'success', message: res.data.message });
      setIsEditOpen(false);
      fetchRegistrations();
    } catch (err) {
      setAlert({ type: 'error', message: err.response?.data?.message || 'Failed to update status' });
    } finally {
      setSubmitting(false);
    }
  };

  const handleDeleteConfirm = async () => {
    if (!activeReg) return;
    setSubmitting(true);
    try {
      const res = await registrationsApi.delete(activeReg.registrationId);
      setAlert({ type: 'success', message: res.data.message });
      setIsDeleteOpen(false);
      fetchRegistrations();
    } catch (err) {
      setAlert({ type: 'error', message: err.response?.data?.message || 'Failed to drop registration' });
    } finally {
      setSubmitting(false);
    }
  };

  const filtered = registrations.filter(r => {
    if (!search) return true;
    const s = search.toLowerCase();
    return (
      r.studentName?.toLowerCase().includes(s) ||
      r.courseName?.toLowerCase().includes(s) ||
      String(r.registrationId).includes(s) ||
      String(r.studentId).includes(s)
    );
  });

  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <h1 className="text-2xl font-bold text-slate-900 dark:text-white flex items-center gap-2.5">
          <ClipboardList className="w-6 h-6 text-rose-600 dark:text-rose-400" />
          <span>All Course Registrations</span>
        </h1>
        <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 mt-1">
          DA2 Registration Collection (ID 601–616). M:N associative records linking Students and Course Offerings.
        </p>
      </div>

      <AlertBanner 
        type={alert?.type} 
        message={alert?.message} 
        onClose={() => setAlert(null)} 
      />

      {/* Filter and Search */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        <div className="sm:col-span-2 flex items-center gap-3 p-3 bg-white dark:bg-navy-900 rounded-xl border border-slate-200 dark:border-slate-800 shadow-sm">
          <Search className="w-4 h-4 text-slate-400" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by student name, ID (e.g. 25001), or course title..."
            className="w-full bg-transparent text-sm focus:outline-none dark:text-white placeholder:text-slate-400"
          />
        </div>

        <div className="p-1 bg-white dark:bg-navy-900 rounded-xl border border-slate-200 dark:border-slate-800 shadow-sm">
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="w-full p-2 bg-transparent text-sm text-slate-700 dark:text-slate-300 focus:outline-none"
          >
            <option value="">All Statuses</option>
            <option value="Completed">Completed</option>
            <option value="Registered">Registered</option>
            <option value="Dropped">Dropped</option>
          </select>
        </div>
      </div>

      {/* Table */}
      <div className="bg-white dark:bg-navy-900 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="bg-slate-50 dark:bg-navy-950 text-slate-500 dark:text-slate-400 uppercase font-semibold text-xs border-b border-slate-200 dark:border-slate-800">
              <tr>
                <th className="py-3.5 px-4">Reg ID</th>
                <th className="py-3.5 px-4">Student</th>
                <th className="py-3.5 px-4">Course</th>
                <th className="py-3.5 px-4">Offering / Sec</th>
                <th className="py-3.5 px-4">Instructor</th>
                <th className="py-3.5 px-4">Date</th>
                <th className="py-3.5 px-4">Status</th>
                <th className="py-3.5 px-4 text-center">Marks</th>
                <th className="py-3.5 px-4 text-center">Grade</th>
                <th className="py-3.5 px-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
              {loading ? (
                <tr>
                  <td colSpan={10} className="py-12 text-center text-slate-400">
                    <Loader2 className="w-6 h-6 animate-spin mx-auto mb-2 text-indigo-600" />
                    <span>Loading registrations from MongoDB...</span>
                  </td>
                </tr>
              ) : filtered.length === 0 ? (
                <tr>
                  <td colSpan={10} className="py-12 text-center text-slate-400">
                    No registrations found.
                  </td>
                </tr>
              ) : (
                filtered.map((r) => (
                  <tr key={r.registrationId} className="hover:bg-slate-50/60 dark:hover:bg-navy-950/60 transition-colors">
                    <td className="py-3.5 px-4 font-mono font-bold text-indigo-600 dark:text-indigo-400">
                      #{r.registrationId}
                    </td>
                    <td className="py-3.5 px-4">
                      <span className="font-semibold text-slate-900 dark:text-white block">{r.studentName}</span>
                      <span className="text-slate-400 text-[11px] font-mono">ID: {r.studentId}</span>
                    </td>
                    <td className="py-3.5 px-4">
                      <span className="font-medium text-slate-800 dark:text-slate-200 block">{r.courseName}</span>
                      <span className="text-slate-400 text-[11px] font-mono">{r.credits} Credits</span>
                    </td>
                    <td className="py-3.5 px-4 text-xs">
                      <span className="font-mono">Offering #{r.offeringId}</span>
                      <span className="text-slate-400 block text-[11px]">Sec {r.section} • {r.classroom}</span>
                    </td>
                    <td className="py-3.5 px-4 text-slate-600 dark:text-slate-400 text-xs">
                      {r.facultyName}
                    </td>
                    <td className="py-3.5 px-4 text-slate-500 text-xs">
                      {r.registrationDate ? new Date(r.registrationDate).toLocaleDateString('en-GB') : '—'}
                    </td>
                    <td className="py-3.5 px-4">
                      <span className={`px-2 py-0.5 rounded-full text-[10px] font-semibold ${
                        r.status === 'Completed'
                          ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300'
                          : r.status === 'Dropped'
                          ? 'bg-rose-100 text-rose-800 dark:bg-rose-950 dark:text-rose-300'
                          : 'bg-blue-100 text-blue-800 dark:bg-blue-950 dark:text-blue-300'
                      }`}>
                        {r.status}
                      </span>
                    </td>
                    <td className="py-3.5 px-4 text-center font-mono font-bold">
                      {r.marks !== null ? r.marks : <span className="text-slate-400 font-normal">—</span>}
                    </td>
                    <td className="py-3.5 px-4 text-center">
                      {r.grade ? (
                        <span className="px-2 py-0.5 rounded text-xs font-mono font-bold bg-purple-100 text-purple-800 dark:bg-purple-950 dark:text-purple-300">
                          {r.grade}
                        </span>
                      ) : (
                        <span className="text-slate-400 text-xs">—</span>
                      )}
                    </td>
                    <td className="py-3.5 px-4 text-right">
                      <div className="flex items-center justify-end gap-1.5">
                        <button
                          onClick={() => handleOpenEdit(r)}
                          title="Update Status"
                          className="p-1.5 rounded-lg text-slate-400 hover:text-amber-600 hover:bg-amber-50 dark:hover:bg-amber-950/40 transition-colors"
                        >
                          <Edit2 className="w-4 h-4" />
                        </button>
                        <button
                          onClick={() => handleOpenDelete(r)}
                          title="Withdraw / Delete"
                          className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/40 transition-colors"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Edit Status Modal */}
      <Modal
        isOpen={isEditOpen}
        onClose={() => setIsEditOpen(false)}
        title={`Update Status: Registration #${activeReg?.registrationId}`}
        maxWidth="max-w-md"
      >
        <form onSubmit={handleStatusSubmit} className="space-y-4 text-xs">
          <div>
            <label className="block font-semibold uppercase tracking-wider text-slate-600 dark:text-slate-300 mb-1">
              Registration Status
            </label>
            <select
              value={editStatus}
              onChange={(e) => setEditStatus(e.target.value)}
              className="w-full px-3.5 py-2.5 bg-slate-50 dark:bg-navy-950 border border-slate-200 dark:border-slate-800 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500 dark:text-white"
            >
              <option value="Registered">Registered</option>
              <option value="Completed">Completed</option>
              <option value="Dropped">Dropped</option>
            </select>
          </div>

          <div className="pt-4 flex items-center justify-end gap-3 border-t border-slate-100 dark:border-slate-800">
            <button
              type="button"
              onClick={() => setIsEditOpen(false)}
              className="px-4 py-2 rounded-xl text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 font-semibold"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="px-5 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-semibold shadow-md shadow-indigo-600/30 disabled:opacity-60 flex items-center gap-2"
            >
              {submitting && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
              <span>Update Status</span>
            </button>
          </div>
        </form>
      </Modal>

      {/* Delete Confirmation Modal */}
      <Modal
        isOpen={isDeleteOpen}
        onClose={() => setIsDeleteOpen(false)}
        title="Confirm Registration Withdrawal"
        maxWidth="max-w-md"
      >
        <div className="space-y-4 text-sm text-slate-600 dark:text-slate-300">
          <p>
            Are you sure you want to withdraw registration <strong className="text-slate-900 dark:text-white">#{activeReg?.registrationId}</strong> for student {activeReg?.studentName} in {activeReg?.courseName}?
          </p>

          <div className="pt-4 flex items-center justify-end gap-3 border-t border-slate-100 dark:border-slate-800">
            <button
              type="button"
              onClick={() => setIsDeleteOpen(false)}
              className="px-4 py-2 rounded-xl text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 font-semibold"
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={handleDeleteConfirm}
              disabled={submitting}
              className="px-4 py-2 rounded-xl bg-rose-600 hover:bg-rose-700 text-white font-semibold shadow-md shadow-rose-600/30 flex items-center gap-2"
            >
              {submitting && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
              <span>Confirm Withdraw</span>
            </button>
          </div>
        </div>
      </Modal>
    </div>
  );
};

export default AllRegistrationsPage;
