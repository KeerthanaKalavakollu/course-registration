import React, { useState, useEffect } from 'react';
import { departmentsApi } from '../services/api';
import { Building2, Plus, Search, Edit2, Trash2, Eye, Loader2, AlertCircle, Users, BookOpen } from 'lucide-react';
import Modal from '../components/Modal';
import AlertBanner from '../components/AlertBanner';

export const DepartmentManagement = () => {
  const [departments, setDepartments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [alert, setAlert] = useState(null);

  // Modals state
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [isDetailOpen, setIsDetailOpen] = useState(false);
  const [isDeleteOpen, setIsDeleteOpen] = useState(false);
  const [activeDept, setActiveDept] = useState(null);
  const [detailData, setDetailData] = useState(null);

  // Form inputs
  const [formData, setFormData] = useState({
    departmentId: '',
    departmentName: '',
    hodName: '',
    officeLocation: ''
  });
  const [submitting, setSubmitting] = useState(false);

  const fetchDepartments = async () => {
    try {
      setLoading(true);
      const res = await departmentsApi.getAll({ search });
      if (res.data.success) {
        setDepartments(res.data.data);
      }
    } catch (err) {
      setAlert({ type: 'error', message: err.response?.data?.message || 'Error loading departments' });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchDepartments();
  }, [search]);

  const handleOpenCreate = () => {
    setActiveDept(null);
    setFormData({
      departmentId: '',
      departmentName: '',
      hodName: '',
      officeLocation: ''
    });
    setIsFormOpen(true);
  };

  const handleOpenEdit = (dept) => {
    setActiveDept(dept);
    setFormData({
      departmentId: dept.departmentId,
      departmentName: dept.departmentName,
      hodName: dept.hodName,
      officeLocation: dept.officeLocation
    });
    setIsFormOpen(true);
  };

  const handleOpenDetail = async (dept) => {
    try {
      const res = await departmentsApi.getById(dept.departmentId);
      if (res.data.success) {
        setDetailData(res.data.data);
        setIsDetailOpen(true);
      }
    } catch (err) {
      setAlert({ type: 'error', message: err.response?.data?.message || 'Failed to fetch details' });
    }
  };

  const handleOpenDelete = (dept) => {
    setActiveDept(dept);
    setIsDeleteOpen(true);
  };

  const handleFormSubmit = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    setAlert(null);

    try {
      if (activeDept) {
        // Update
        const res = await departmentsApi.update(activeDept.departmentId, formData);
        setAlert({ type: 'success', message: res.data.message });
      } else {
        // Create
        const res = await departmentsApi.create(formData);
        setAlert({ type: 'success', message: res.data.message });
      }
      setIsFormOpen(false);
      fetchDepartments();
    } catch (err) {
      setAlert({ type: 'error', message: err.response?.data?.message || 'Failed to save department' });
    } finally {
      setSubmitting(false);
    }
  };

  const handleDeleteConfirm = async () => {
    if (!activeDept) return;
    setSubmitting(true);
    try {
      const res = await departmentsApi.delete(activeDept.departmentId);
      setAlert({ type: 'success', message: res.data.message });
      setIsDeleteOpen(false);
      fetchDepartments();
    } catch (err) {
      setAlert({ type: 'error', message: err.response?.data?.message || 'Referential integrity violation: Cannot delete department.' });
      setIsDeleteOpen(false);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 dark:text-white flex items-center gap-2.5">
            <Building2 className="w-6 h-6 text-indigo-600 dark:text-indigo-400" />
            <span>Department Management</span>
          </h1>
          <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 mt-1">
            DA2 Department Entity (ID 101–104). Central administrative anchor for faculty, courses, and students.
          </p>
        </div>

        <button
          onClick={handleOpenCreate}
          className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-semibold text-xs sm:text-sm shadow-md shadow-indigo-600/30 transition-all self-start sm:self-auto"
        >
          <Plus className="w-4 h-4" />
          <span>Add Department</span>
        </button>
      </div>

      <AlertBanner 
        type={alert?.type} 
        message={alert?.message} 
        onClose={() => setAlert(null)} 
      />

      {/* Search Bar */}
      <div className="flex items-center gap-3 p-3 bg-white dark:bg-navy-900 rounded-xl border border-slate-200 dark:border-slate-800 shadow-sm">
        <Search className="w-4 h-4 text-slate-400" />
        <input
          type="text"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search departments by name, HOD, or office location..."
          className="w-full bg-transparent text-sm focus:outline-none dark:text-white placeholder:text-slate-400"
        />
      </div>

      {/* Table */}
      <div className="bg-white dark:bg-navy-900 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="bg-slate-50 dark:bg-navy-950 text-slate-500 dark:text-slate-400 uppercase font-semibold text-xs border-b border-slate-200 dark:border-slate-800">
              <tr>
                <th className="py-3.5 px-4">Dept ID (PK)</th>
                <th className="py-3.5 px-4">Department Name</th>
                <th className="py-3.5 px-4">Head of Department</th>
                <th className="py-3.5 px-4">Office Location</th>
                <th className="py-3.5 px-4 text-center">Faculty</th>
                <th className="py-3.5 px-4 text-center">Courses</th>
                <th className="py-3.5 px-4 text-center">Students</th>
                <th className="py-3.5 px-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
              {loading ? (
                <tr>
                  <td colSpan={8} className="py-12 text-center text-slate-400">
                    <Loader2 className="w-6 h-6 animate-spin mx-auto mb-2 text-indigo-600" />
                    <span>Loading departments from MongoDB...</span>
                  </td>
                </tr>
              ) : departments.length === 0 ? (
                <tr>
                  <td colSpan={8} className="py-12 text-center text-slate-400">
                    No departments found matching your search.
                  </td>
                </tr>
              ) : (
                departments.map((d) => (
                  <tr key={d.departmentId} className="hover:bg-slate-50/60 dark:hover:bg-navy-950/60 transition-colors">
                    <td className="py-3.5 px-4 font-mono font-bold text-indigo-600 dark:text-indigo-400">
                      {d.departmentId}
                    </td>
                    <td className="py-3.5 px-4 font-semibold text-slate-900 dark:text-white">
                      {d.departmentName}
                    </td>
                    <td className="py-3.5 px-4 text-slate-600 dark:text-slate-300">
                      {d.hodName}
                    </td>
                    <td className="py-3.5 px-4">
                      <span className="px-2.5 py-1 text-xs rounded-lg bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 font-mono">
                        {d.officeLocation}
                      </span>
                    </td>
                    <td className="py-3.5 px-4 text-center">
                      <span className="px-2 py-0.5 text-xs font-semibold rounded-full bg-blue-50 text-blue-700 dark:bg-blue-950/60 dark:text-blue-300">
                        {d.facultyCount}
                      </span>
                    </td>
                    <td className="py-3.5 px-4 text-center">
                      <span className="px-2 py-0.5 text-xs font-semibold rounded-full bg-purple-50 text-purple-700 dark:bg-purple-950/60 dark:text-purple-300">
                        {d.courseCount}
                      </span>
                    </td>
                    <td className="py-3.5 px-4 text-center">
                      <span className="px-2 py-0.5 text-xs font-semibold rounded-full bg-emerald-50 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300">
                        {d.studentCount}
                      </span>
                    </td>
                    <td className="py-3.5 px-4 text-right">
                      <div className="flex items-center justify-end gap-1.5">
                        <button
                          onClick={() => handleOpenDetail(d)}
                          title="View Associated Entities"
                          className="p-1.5 rounded-lg text-slate-400 hover:text-indigo-600 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
                        >
                          <Eye className="w-4 h-4" />
                        </button>
                        <button
                          onClick={() => handleOpenEdit(d)}
                          title="Edit Department"
                          className="p-1.5 rounded-lg text-slate-400 hover:text-amber-600 hover:bg-amber-50 dark:hover:bg-amber-950/40 transition-colors"
                        >
                          <Edit2 className="w-4 h-4" />
                        </button>
                        <button
                          onClick={() => handleOpenDelete(d)}
                          title="Delete Department"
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

      {/* Add / Edit Modal */}
      <Modal
        isOpen={isFormOpen}
        onClose={() => setIsFormOpen(false)}
        title={activeDept ? `Edit Department #${activeDept.departmentId}` : "Create New Department"}
      >
        <form onSubmit={handleFormSubmit} className="space-y-4 text-xs">
          <div>
            <label className="block font-semibold uppercase tracking-wider text-slate-600 dark:text-slate-300 mb-1">
              Department ID (Unique PK)
            </label>
            <input
              type="number"
              required
              disabled={!!activeDept}
              value={formData.departmentId}
              onChange={(e) => setFormData({ ...formData, departmentId: e.target.value })}
              placeholder="e.g. 105"
              className="w-full px-3.5 py-2.5 bg-slate-50 dark:bg-navy-950 border border-slate-200 dark:border-slate-800 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500 dark:text-white disabled:opacity-60"
            />
          </div>

          <div>
            <label className="block font-semibold uppercase tracking-wider text-slate-600 dark:text-slate-300 mb-1">
              Department Name
            </label>
            <input
              type="text"
              required
              value={formData.departmentName}
              onChange={(e) => setFormData({ ...formData, departmentName: e.target.value })}
              placeholder="e.g. Electrical and Electronics Engineering"
              className="w-full px-3.5 py-2.5 bg-slate-50 dark:bg-navy-950 border border-slate-200 dark:border-slate-800 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500 dark:text-white"
            />
          </div>

          <div>
            <label className="block font-semibold uppercase tracking-wider text-slate-600 dark:text-slate-300 mb-1">
              Head of Department (HOD)
            </label>
            <input
              type="text"
              required
              value={formData.hodName}
              onChange={(e) => setFormData({ ...formData, hodName: e.target.value })}
              placeholder="e.g. Dr. Vikram Sen"
              className="w-full px-3.5 py-2.5 bg-slate-50 dark:bg-navy-950 border border-slate-200 dark:border-slate-800 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500 dark:text-white"
            />
          </div>

          <div>
            <label className="block font-semibold uppercase tracking-wider text-slate-600 dark:text-slate-300 mb-1">
              Office Location
            </label>
            <input
              type="text"
              required
              value={formData.officeLocation}
              onChange={(e) => setFormData({ ...formData, officeLocation: e.target.value })}
              placeholder="e.g. Block E, Room 302"
              className="w-full px-3.5 py-2.5 bg-slate-50 dark:bg-navy-950 border border-slate-200 dark:border-slate-800 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500 dark:text-white"
            />
          </div>

          <div className="pt-4 flex items-center justify-end gap-3 border-t border-slate-100 dark:border-slate-800">
            <button
              type="button"
              onClick={() => setIsFormOpen(false)}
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
              <span>{activeDept ? "Save Changes" : "Create Department"}</span>
            </button>
          </div>
        </form>
      </Modal>

      {/* Delete Confirmation Modal */}
      <Modal
        isOpen={isDeleteOpen}
        onClose={() => setIsDeleteOpen(false)}
        title="Confirm Department Deletion"
        maxWidth="max-w-md"
      >
        <div className="space-y-4 text-sm text-slate-600 dark:text-slate-300">
          <p>
            Are you sure you want to delete <strong className="text-slate-900 dark:text-white">{activeDept?.departmentName}</strong> (ID: {activeDept?.departmentId})?
          </p>
          <div className="p-3 rounded-xl bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800/60 text-xs text-amber-800 dark:text-amber-300 flex items-start gap-2">
            <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
            <span>Referential Integrity Guarantee: MongoDB will reject this deletion if any faculty, courses, or students are assigned to this department.</span>
          </div>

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
              <span>Confirm Delete</span>
            </button>
          </div>
        </div>
      </Modal>

      {/* Detail / Relationship Drawer Modal */}
      <Modal
        isOpen={isDetailOpen}
        onClose={() => setIsDetailOpen(false)}
        title={`Department Details: ${detailData?.departmentName || ''}`}
        maxWidth="max-w-2xl"
      >
        <div className="space-y-6 text-sm">
          <div className="grid grid-cols-2 gap-4 p-4 rounded-xl bg-slate-50 dark:bg-navy-950 border border-slate-200 dark:border-slate-800 text-xs">
            <div>
              <span className="text-slate-400 block">Department ID</span>
              <span className="font-mono font-bold text-slate-900 dark:text-white text-sm">{detailData?.departmentId}</span>
            </div>
            <div>
              <span className="text-slate-400 block">Head of Department</span>
              <span className="font-semibold text-slate-900 dark:text-white text-sm">{detailData?.hodName}</span>
            </div>
            <div>
              <span className="text-slate-400 block">Office Location</span>
              <span className="font-semibold text-slate-900 dark:text-white text-sm">{detailData?.officeLocation}</span>
            </div>
            <div>
              <span className="text-slate-400 block">Total Affiliated Entities</span>
              <span className="text-slate-900 dark:text-white font-semibold">
                {detailData?.faculty?.length || 0} Faculty • {detailData?.courses?.length || 0} Courses • {detailData?.students?.length || 0} Students
              </span>
            </div>
          </div>

          {/* Associated Faculty List */}
          <div>
            <h4 className="text-xs font-bold uppercase tracking-wider text-slate-400 mb-2 flex items-center gap-1.5">
              <Users className="w-3.5 h-3.5 text-blue-500" />
              <span>Employed Faculty Members (1:N)</span>
            </h4>
            {detailData?.faculty?.length === 0 ? (
              <p className="text-xs text-slate-400">No faculty members currently assigned.</p>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs">
                {detailData?.faculty?.map((f) => (
                  <div key={f.facultyId} className="p-2.5 rounded-lg border border-slate-100 dark:border-slate-800 bg-white dark:bg-navy-900">
                    <span className="font-bold text-slate-900 dark:text-white block">{f.facultyName}</span>
                    <span className="text-slate-400 text-[11px] font-mono">{f.designationId} • {f.email}</span>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Associated Courses List */}
          <div>
            <h4 className="text-xs font-bold uppercase tracking-wider text-slate-400 mb-2 flex items-center gap-1.5">
              <BookOpen className="w-3.5 h-3.5 text-indigo-500" />
              <span>Offered Courses (1:N)</span>
            </h4>
            {detailData?.courses?.length === 0 ? (
              <p className="text-xs text-slate-400">No courses offered by this department yet.</p>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs">
                {detailData?.courses?.map((c) => (
                  <div key={c.courseId} className="p-2.5 rounded-lg border border-slate-100 dark:border-slate-800 bg-white dark:bg-navy-900">
                    <span className="font-bold text-slate-900 dark:text-white block">{c.courseName}</span>
                    <span className="text-slate-400 text-[11px] font-mono">ID: #{c.courseId} • {c.credits} Credits</span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </Modal>
    </div>
  );
};

export default DepartmentManagement;
