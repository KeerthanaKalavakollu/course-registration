import React, { useState, useEffect } from 'react';
import { coursesApi, departmentsApi } from '../services/api';
import { BookOpen, Plus, Search, Edit2, Trash2, Eye, Loader2, AlertCircle, Layers } from 'lucide-react';
import Modal from '../components/Modal';
import AlertBanner from '../components/AlertBanner';

export const CourseManagement = () => {
  const [courses, setCourses] = useState([]);
  const [departments, setDepartments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [selectedDept, setSelectedDept] = useState('');
  const [selectedCredits, setSelectedCredits] = useState('');
  const [alert, setAlert] = useState(null);

  // Modals state
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [isDetailOpen, setIsDetailOpen] = useState(false);
  const [isDeleteOpen, setIsDeleteOpen] = useState(false);
  const [activeCourse, setActiveCourse] = useState(null);
  const [detailData, setDetailData] = useState(null);

  // Form inputs
  const [formData, setFormData] = useState({
    courseId: '',
    courseName: '',
    credits: 4,
    departmentId: ''
  });
  const [submitting, setSubmitting] = useState(false);

  const fetchCourses = async () => {
    try {
      setLoading(true);
      const params = {};
      if (search) params.search = search;
      if (selectedDept) params.departmentId = selectedDept;
      if (selectedCredits) params.credits = selectedCredits;

      const res = await coursesApi.getAll(params);
      if (res.data.success) {
        setCourses(res.data.data);
      }
    } catch (err) {
      setAlert({ type: 'error', message: err.response?.data?.message || 'Error loading courses' });
    } finally {
      setLoading(false);
    }
  };

  const fetchDepartments = async () => {
    try {
      const res = await departmentsApi.getAll();
      if (res.data.success) {
        setDepartments(res.data.data);
      }
    } catch (err) {
      console.error(err);
    }
  };

  useEffect(() => {
    fetchDepartments();
  }, []);

  useEffect(() => {
    fetchCourses();
  }, [search, selectedDept, selectedCredits]);

  const handleOpenCreate = () => {
    setActiveCourse(null);
    setFormData({
      courseId: '',
      courseName: '',
      credits: 4,
      departmentId: departments[0]?.departmentId || ''
    });
    setIsFormOpen(true);
  };

  const handleOpenEdit = (c) => {
    setActiveCourse(c);
    setFormData({
      courseId: c.courseId,
      courseName: c.courseName,
      credits: c.credits,
      departmentId: c.departmentId
    });
    setIsFormOpen(true);
  };

  const handleOpenDetail = async (c) => {
    try {
      const res = await coursesApi.getById(c.courseId);
      if (res.data.success) {
        setDetailData(res.data.data);
        setIsDetailOpen(true);
      }
    } catch (err) {
      setAlert({ type: 'error', message: err.response?.data?.message || 'Failed to fetch details' });
    }
  };

  const handleOpenDelete = (c) => {
    setActiveCourse(c);
    setIsDeleteOpen(true);
  };

  const handleFormSubmit = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    setAlert(null);

    try {
      if (activeCourse) {
        const res = await coursesApi.update(activeCourse.courseId, formData);
        setAlert({ type: 'success', message: res.data.message });
      } else {
        const res = await coursesApi.create(formData);
        setAlert({ type: 'success', message: res.data.message });
      }
      setIsFormOpen(false);
      fetchCourses();
    } catch (err) {
      setAlert({ type: 'error', message: err.response?.data?.message || 'Failed to save course' });
    } finally {
      setSubmitting(false);
    }
  };

  const handleDeleteConfirm = async () => {
    if (!activeCourse) return;
    setSubmitting(true);
    try {
      const res = await coursesApi.delete(activeCourse.courseId);
      setAlert({ type: 'success', message: res.data.message });
      setIsDeleteOpen(false);
      fetchCourses();
    } catch (err) {
      setAlert({ type: 'error', message: err.response?.data?.message || 'Referential integrity violation: Cannot delete course.' });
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
            <BookOpen className="w-6 h-6 text-amber-500" />
            <span>Course Catalog Management</span>
          </h1>
          <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 mt-1">
            DA2 Course Entity (ID 301–308). Permanent curriculum titles, credit weights, and offering instances.
          </p>
        </div>

        <button
          onClick={handleOpenCreate}
          className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-semibold text-xs sm:text-sm shadow-md shadow-indigo-600/30 transition-all self-start sm:self-auto"
        >
          <Plus className="w-4 h-4" />
          <span>Add Course</span>
        </button>
      </div>

      <AlertBanner 
        type={alert?.type} 
        message={alert?.message} 
        onClose={() => setAlert(null)} 
      />

      {/* Filters & Search */}
      <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
        <div className="sm:col-span-2 flex items-center gap-3 p-3 bg-white dark:bg-navy-900 rounded-xl border border-slate-200 dark:border-slate-800 shadow-sm">
          <Search className="w-4 h-4 text-slate-400" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search courses by name or code (e.g. 301)..."
            className="w-full bg-transparent text-sm focus:outline-none dark:text-white placeholder:text-slate-400"
          />
        </div>

        <div className="p-1 bg-white dark:bg-navy-900 rounded-xl border border-slate-200 dark:border-slate-800 shadow-sm">
          <select
            value={selectedDept}
            onChange={(e) => setSelectedDept(e.target.value)}
            className="w-full p-2 bg-transparent text-sm text-slate-700 dark:text-slate-300 focus:outline-none"
          >
            <option value="">All Departments</option>
            {departments.map((d) => (
              <option key={d.departmentId} value={d.departmentId}>
                {d.departmentName}
              </option>
            ))}
          </select>
        </div>

        <div className="p-1 bg-white dark:bg-navy-900 rounded-xl border border-slate-200 dark:border-slate-800 shadow-sm">
          <select
            value={selectedCredits}
            onChange={(e) => setSelectedCredits(e.target.value)}
            className="w-full p-2 bg-transparent text-sm text-slate-700 dark:text-slate-300 focus:outline-none"
          >
            <option value="">All Credits</option>
            <option value="3">3 Credits</option>
            <option value="4">4 Credits</option>
          </select>
        </div>
      </div>

      {/* Table */}
      <div className="bg-white dark:bg-navy-900 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="bg-slate-50 dark:bg-navy-950 text-slate-500 dark:text-slate-400 uppercase font-semibold text-xs border-b border-slate-200 dark:border-slate-800">
              <tr>
                <th className="py-3.5 px-4">Course ID</th>
                <th className="py-3.5 px-4">Course Name</th>
                <th className="py-3.5 px-4 text-center">Credits</th>
                <th className="py-3.5 px-4">Offering Department ($lookup)</th>
                <th className="py-3.5 px-4 text-center">Offerings</th>
                <th className="py-3.5 px-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
              {loading ? (
                <tr>
                  <td colSpan={6} className="py-12 text-center text-slate-400">
                    <Loader2 className="w-6 h-6 animate-spin mx-auto mb-2 text-indigo-600" />
                    <span>Loading courses from MongoDB...</span>
                  </td>
                </tr>
              ) : courses.length === 0 ? (
                <tr>
                  <td colSpan={6} className="py-12 text-center text-slate-400">
                    No courses found matching the search criteria.
                  </td>
                </tr>
              ) : (
                courses.map((c) => (
                  <tr key={c.courseId} className="hover:bg-slate-50/60 dark:hover:bg-navy-950/60 transition-colors">
                    <td className="py-3.5 px-4 font-mono font-bold text-amber-600 dark:text-amber-400">
                      {c.courseId}
                    </td>
                    <td className="py-3.5 px-4 font-semibold text-slate-900 dark:text-white">
                      {c.courseName}
                    </td>
                    <td className="py-3.5 px-4 text-center">
                      <span className="px-2.5 py-1 text-xs font-mono font-semibold rounded-lg bg-amber-50 text-amber-800 dark:bg-amber-950/60 dark:text-amber-300">
                        {c.credits} Cr
                      </span>
                    </td>
                    <td className="py-3.5 px-4 text-slate-700 dark:text-slate-300 font-medium text-xs">
                      {c.departmentName || `Dept #${c.departmentId}`}
                    </td>
                    <td className="py-3.5 px-4 text-center">
                      <span className="px-2 py-0.5 text-xs font-semibold rounded-full bg-indigo-50 text-indigo-700 dark:bg-indigo-950/60 dark:text-indigo-300">
                        {c.offeringsCount}
                      </span>
                    </td>
                    <td className="py-3.5 px-4 text-right">
                      <div className="flex items-center justify-end gap-1.5">
                        <button
                          onClick={() => handleOpenDetail(c)}
                          title="View Course Sections"
                          className="p-1.5 rounded-lg text-slate-400 hover:text-indigo-600 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
                        >
                          <Eye className="w-4 h-4" />
                        </button>
                        <button
                          onClick={() => handleOpenEdit(c)}
                          title="Edit Course"
                          className="p-1.5 rounded-lg text-slate-400 hover:text-amber-600 hover:bg-amber-50 dark:hover:bg-amber-950/40 transition-colors"
                        >
                          <Edit2 className="w-4 h-4" />
                        </button>
                        <button
                          onClick={() => handleOpenDelete(c)}
                          title="Delete Course"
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
        title={activeCourse ? `Edit Course #${activeCourse.courseId}` : "Create New Course"}
      >
        <form onSubmit={handleFormSubmit} className="space-y-4 text-xs">
          <div>
            <label className="block font-semibold uppercase tracking-wider text-slate-600 dark:text-slate-300 mb-1">
              Course ID (Unique PK)
            </label>
            <input
              type="number"
              required
              disabled={!!activeCourse}
              value={formData.courseId}
              onChange={(e) => setFormData({ ...formData, courseId: e.target.value })}
              placeholder="e.g. 309"
              className="w-full px-3.5 py-2.5 bg-slate-50 dark:bg-navy-950 border border-slate-200 dark:border-slate-800 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500 dark:text-white disabled:opacity-60"
            />
          </div>

          <div>
            <label className="block font-semibold uppercase tracking-wider text-slate-600 dark:text-slate-300 mb-1">
              Course Title
            </label>
            <input
              type="text"
              required
              value={formData.courseName}
              onChange={(e) => setFormData({ ...formData, courseName: e.target.value })}
              placeholder="e.g. Distributed Computing"
              className="w-full px-3.5 py-2.5 bg-slate-50 dark:bg-navy-950 border border-slate-200 dark:border-slate-800 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500 dark:text-white"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block font-semibold uppercase tracking-wider text-slate-600 dark:text-slate-300 mb-1">
                Credits
              </label>
              <input
                type="number"
                min="1"
                max="10"
                required
                value={formData.credits}
                onChange={(e) => setFormData({ ...formData, credits: e.target.value })}
                className="w-full px-3.5 py-2.5 bg-slate-50 dark:bg-navy-950 border border-slate-200 dark:border-slate-800 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500 dark:text-white"
              />
            </div>

            <div>
              <label className="block font-semibold uppercase tracking-wider text-slate-600 dark:text-slate-300 mb-1">
                Department (FK)
              </label>
              <select
                required
                value={formData.departmentId}
                onChange={(e) => setFormData({ ...formData, departmentId: e.target.value })}
                className="w-full px-3.5 py-2.5 bg-slate-50 dark:bg-navy-950 border border-slate-200 dark:border-slate-800 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500 dark:text-white"
              >
                <option value="">Select Department</option>
                {departments.map((d) => (
                  <option key={d.departmentId} value={d.departmentId}>
                    {d.departmentId} - {d.departmentName}
                  </option>
                ))}
              </select>
            </div>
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
              <span>{activeCourse ? "Save Changes" : "Create Course"}</span>
            </button>
          </div>
        </form>
      </Modal>

      {/* Delete Confirmation Modal */}
      <Modal
        isOpen={isDeleteOpen}
        onClose={() => setIsDeleteOpen(false)}
        title="Confirm Course Deletion"
        maxWidth="max-w-md"
      >
        <div className="space-y-4 text-sm text-slate-600 dark:text-slate-300">
          <p>
            Are you sure you want to delete course <strong className="text-slate-900 dark:text-white">{activeCourse?.courseName}</strong> (ID: {activeCourse?.courseId})?
          </p>
          <div className="p-3 rounded-xl bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800/60 text-xs text-amber-800 dark:text-amber-300 flex items-start gap-2">
            <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
            <span>Referential Integrity Guarantee: Deletion is rejected if this course has active semester course offerings.</span>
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

      {/* Details & Offerings Drawer */}
      <Modal
        isOpen={isDetailOpen}
        onClose={() => setIsDetailOpen(false)}
        title={`Course Details: ${detailData?.courseName || ''}`}
        maxWidth="max-w-2xl"
      >
        <div className="space-y-5 text-sm">
          <div className="grid grid-cols-2 gap-4 p-4 rounded-xl bg-slate-50 dark:bg-navy-950 border border-slate-200 dark:border-slate-800 text-xs">
            <div>
              <span className="text-slate-400 block">Course ID</span>
              <span className="font-mono font-bold text-slate-900 dark:text-white text-sm">{detailData?.courseId}</span>
            </div>
            <div>
              <span className="text-slate-400 block">Credits</span>
              <span className="font-semibold text-slate-900 dark:text-white text-sm">{detailData?.credits} Credits</span>
            </div>
            <div>
              <span className="text-slate-400 block">Department</span>
              <span className="font-semibold text-slate-900 dark:text-white text-sm">{detailData?.department?.departmentName || detailData?.departmentId}</span>
            </div>
            <div>
              <span className="text-slate-400 block">Total Active Offerings</span>
              <span className="font-semibold text-indigo-600 dark:text-indigo-400 text-sm">{detailData?.offerings?.length || 0} Scheduled Sections</span>
            </div>
          </div>

          <div>
            <h4 className="text-xs font-bold uppercase tracking-wider text-slate-400 mb-2 flex items-center gap-1.5">
              <Layers className="w-3.5 h-3.5 text-indigo-500" />
              <span>Course Offerings in Semesters (1:N)</span>
            </h4>
            {detailData?.offerings?.length === 0 ? (
              <p className="text-xs text-slate-400">No active offerings scheduled for this course.</p>
            ) : (
              <div className="space-y-2 text-xs">
                {detailData?.offerings?.map((o) => (
                  <div key={o.offeringId} className="p-3 rounded-xl border border-slate-100 dark:border-slate-800 bg-white dark:bg-navy-900 flex items-center justify-between">
                    <div>
                      <span className="font-bold text-slate-900 dark:text-white block">Section {o.section} • {o.classroom}</span>
                      <span className="text-slate-400 text-[11px]">{o.timeSlot} • Instructor: {o.facultyName}</span>
                    </div>
                    <div className="text-right">
                      <span className="px-2 py-0.5 rounded bg-indigo-50 text-indigo-700 dark:bg-indigo-950/60 dark:text-indigo-300 font-mono text-[11px] block">
                        Offering #{o.offeringId}
                      </span>
                      <span className="text-[10px] text-slate-400">{o.enrolledCount} Students Enrolled</span>
                    </div>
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

export default CourseManagement;
