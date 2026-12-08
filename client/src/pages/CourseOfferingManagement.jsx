import React, { useState, useEffect } from 'react';
import { offeringsApi, coursesApi, facultyApi, semestersApi } from '../services/api';
import { Layers, Plus, Search, Edit2, Trash2, Eye, Loader2, AlertCircle, Users, Clock, MapPin } from 'lucide-react';
import Modal from '../components/Modal';
import AlertBanner from '../components/AlertBanner';

export const CourseOfferingManagement = () => {
  const [offerings, setOfferings] = useState([]);
  const [courses, setCourses] = useState([]);
  const [faculty, setFaculty] = useState([]);
  const [semesters, setSemesters] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [selectedSemester, setSelectedSemester] = useState('');
  const [selectedFaculty, setSelectedFaculty] = useState('');
  const [alert, setAlert] = useState(null);

  // Modals state
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [isDetailOpen, setIsDetailOpen] = useState(false);
  const [isDeleteOpen, setIsDeleteOpen] = useState(false);
  const [activeOffering, setActiveOffering] = useState(null);
  const [detailData, setDetailData] = useState(null);

  // Form inputs
  const [formData, setFormData] = useState({
    offeringId: '',
    courseId: '',
    facultyId: '',
    semesterId: '',
    section: 'A',
    classroom: 'Room A101',
    timeSlot: '09:00-10:00'
  });
  const [submitting, setSubmitting] = useState(false);

  const fetchOfferings = async () => {
    try {
      setLoading(true);
      const params = {};
      if (search) params.search = search;
      if (selectedSemester) params.semesterId = selectedSemester;
      if (selectedFaculty) params.facultyId = selectedFaculty;

      const res = await offeringsApi.getAll(params);
      if (res.data.success) {
        setOfferings(res.data.data);
      }
    } catch (err) {
      setAlert({ type: 'error', message: err.response?.data?.message || 'Error loading course offerings' });
    } finally {
      setLoading(false);
    }
  };

  const fetchDropdowns = async () => {
    try {
      const [cRes, fRes, sRes] = await Promise.all([
        coursesApi.getAll(),
        facultyApi.getAll(),
        semestersApi.getAll()
      ]);
      if (cRes.data.success) setCourses(cRes.data.data);
      if (fRes.data.success) setFaculty(fRes.data.data);
      if (sRes.data.success) setSemesters(sRes.data.data);
    } catch (err) {
      console.error(err);
    }
  };

  useEffect(() => {
    fetchDropdowns();
  }, []);

  useEffect(() => {
    fetchOfferings();
  }, [search, selectedSemester, selectedFaculty]);

  const handleOpenCreate = () => {
    setActiveOffering(null);
    setFormData({
      offeringId: '',
      courseId: courses[0]?.courseId || '',
      facultyId: faculty[0]?.facultyId || '',
      semesterId: semesters[0]?.semesterId || '',
      section: 'A',
      classroom: 'Room A101',
      timeSlot: '09:00-10:00'
    });
    setIsFormOpen(true);
  };

  const handleOpenEdit = (o) => {
    setActiveOffering(o);
    setFormData({
      offeringId: o.offeringId,
      courseId: o.courseId,
      facultyId: o.facultyId,
      semesterId: o.semesterId,
      section: o.section,
      classroom: o.classroom,
      timeSlot: o.timeSlot
    });
    setIsFormOpen(true);
  };

  const handleOpenDetail = async (o) => {
    try {
      const res = await offeringsApi.getById(o.offeringId);
      if (res.data.success) {
        setDetailData(res.data.data);
        setIsDetailOpen(true);
      }
    } catch (err) {
      setAlert({ type: 'error', message: err.response?.data?.message || 'Failed to load details' });
    }
  };

  const handleOpenDelete = (o) => {
    setActiveOffering(o);
    setIsDeleteOpen(true);
  };

  const handleFormSubmit = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    setAlert(null);

    try {
      if (activeOffering) {
        const res = await offeringsApi.update(activeOffering.offeringId, formData);
        setAlert({ type: 'success', message: res.data.message });
      } else {
        const res = await offeringsApi.create(formData);
        setAlert({ type: 'success', message: res.data.message });
      }
      setIsFormOpen(false);
      fetchOfferings();
    } catch (err) {
      setAlert({ type: 'error', message: err.response?.data?.message || 'Failed to save course offering' });
    } finally {
      setSubmitting(false);
    }
  };

  const handleDeleteConfirm = async () => {
    if (!activeOffering) return;
    setSubmitting(true);
    try {
      const res = await offeringsApi.delete(activeOffering.offeringId);
      setAlert({ type: 'success', message: res.data.message });
      setIsDeleteOpen(false);
      fetchOfferings();
    } catch (err) {
      setAlert({ type: 'error', message: err.response?.data?.message || 'Referential integrity violation: Cannot delete offering.' });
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
            <Layers className="w-6 h-6 text-indigo-600 dark:text-indigo-400" />
            <span>Course Offering Management</span>
          </h1>
          <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 mt-1">
            DA2 Course Offering Entity (ID 501–510). Connects Courses, Faculty Instructors, and Semesters.
          </p>
        </div>

        <button
          onClick={handleOpenCreate}
          className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-semibold text-xs sm:text-sm shadow-md shadow-indigo-600/30 transition-all self-start sm:self-auto"
        >
          <Plus className="w-4 h-4" />
          <span>Create Offering Section</span>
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
            placeholder=""
            className="w-full bg-transparent text-sm focus:outline-none dark:text-white placeholder:text-slate-400"
          />
        </div>

        <div className="p-1 bg-white dark:bg-navy-900 rounded-xl border border-slate-200 dark:border-slate-800 shadow-sm">
          <select
            value={selectedSemester}
            onChange={(e) => setSelectedSemester(e.target.value)}
            className="w-full p-2 bg-transparent text-sm text-slate-700 dark:text-slate-300 focus:outline-none"
          >
            <option value="">All Semesters</option>
            {semesters.map((s) => (
              <option key={s.semesterId} value={s.semesterId}>
                {s.semesterName} ({s.academicYear})
              </option>
            ))}
          </select>
        </div>

        <div className="p-1 bg-white dark:bg-navy-900 rounded-xl border border-slate-200 dark:border-slate-800 shadow-sm">
          <select
            value={selectedFaculty}
            onChange={(e) => setSelectedFaculty(e.target.value)}
            className="w-full p-2 bg-transparent text-sm text-slate-700 dark:text-slate-300 focus:outline-none"
          >
            <option value="">All Instructors</option>
            {faculty.map((f) => (
              <option key={f.facultyId} value={f.facultyId}>
                {f.facultyName}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Table */}
      <div className="bg-white dark:bg-navy-900 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="bg-slate-50 dark:bg-navy-950 text-slate-500 dark:text-slate-400 uppercase font-semibold text-xs border-b border-slate-200 dark:border-slate-800">
              <tr>
                <th className="py-3.5 px-4">Offering ID</th>
                <th className="py-3.5 px-4">Course Name</th>
                <th className="py-3.5 px-4">Faculty Instructor</th>
                <th className="py-3.5 px-4">Semester Term</th>
                <th className="py-3.5 px-4 text-center">Sec</th>
                <th className="py-3.5 px-4">Classroom</th>
                <th className="py-3.5 px-4">Time Slot</th>
                <th className="py-3.5 px-4 text-center">Enrolled</th>
                <th className="py-3.5 px-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
              {loading ? (
                <tr>
                  <td colSpan={9} className="py-12 text-center text-slate-400">
                    <Loader2 className="w-6 h-6 animate-spin mx-auto mb-2 text-indigo-600" />
                    <span>Loading offerings using 4-way $lookup aggregation...</span>
                  </td>
                </tr>
              ) : offerings.length === 0 ? (
                <tr>
                  <td colSpan={9} className="py-12 text-center text-slate-400">
                    No course offerings found.
                  </td>
                </tr>
              ) : (
                offerings.map((o) => (
                  <tr key={o.offeringId} className="hover:bg-slate-50/60 dark:hover:bg-navy-950/60 transition-colors">
                    <td className="py-3.5 px-4 font-mono font-bold text-indigo-600 dark:text-indigo-400">
                      {o.offeringId}
                    </td>
                    <td className="py-3.5 px-4 font-semibold text-slate-900 dark:text-white">
                      <div>{o.courseName}</div>
                      <span className="text-[11px] font-mono text-slate-400">Course #{o.courseId} • {o.credits} Credits</span>
                    </td>
                    <td className="py-3.5 px-4 text-slate-700 dark:text-slate-300 font-medium text-xs">
                      {o.facultyName}
                    </td>
                    <td className="py-3.5 px-4 text-slate-600 dark:text-slate-400 text-xs">
                      {o.semesterName} ({o.academicYear})
                    </td>
                    <td className="py-3.5 px-4 text-center font-mono font-bold text-xs">
                      <span className="px-2 py-0.5 rounded bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300">
                        {o.section}
                      </span>
                    </td>
                    <td className="py-3.5 px-4 text-xs font-mono">
                      {o.classroom}
                    </td>
                    <td className="py-3.5 px-4 text-xs font-mono">
                      {o.timeSlot}
                    </td>
                    <td className="py-3.5 px-4 text-center">
                      <span className="px-2 py-0.5 text-xs font-semibold rounded-full bg-emerald-50 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300">
                        {o.enrolledCount}
                      </span>
                    </td>
                    <td className="py-3.5 px-4 text-right">
                      <div className="flex items-center justify-end gap-1.5">
                        <button
                          onClick={() => handleOpenDetail(o)}
                          title="View Enrolled Students Roster"
                          className="p-1.5 rounded-lg text-slate-400 hover:text-indigo-600 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
                        >
                          <Eye className="w-4 h-4" />
                        </button>
                        <button
                          onClick={() => handleOpenEdit(o)}
                          title="Edit Offering"
                          className="p-1.5 rounded-lg text-slate-400 hover:text-amber-600 hover:bg-amber-50 dark:hover:bg-amber-950/40 transition-colors"
                        >
                          <Edit2 className="w-4 h-4" />
                        </button>
                        <button
                          onClick={() => handleOpenDelete(o)}
                          title="Delete Offering"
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
        title={activeOffering ? `Edit Offering #${activeOffering.offeringId}` : "Create Course Offering"}
        maxWidth="max-w-xl"
      >
        <form onSubmit={handleFormSubmit} className="space-y-4 text-xs">
          <div>
            <label className="block font-semibold uppercase tracking-wider text-slate-600 dark:text-slate-300 mb-1">
              Offering ID (Unique PK)
            </label>
            <input
              type="number"
              required
              disabled={!!activeOffering}
              value={formData.offeringId}
              onChange={(e) => setFormData({ ...formData, offeringId: e.target.value })}
              placeholder="e.g. 511"
              className="w-full px-3.5 py-2.5 bg-slate-50 dark:bg-navy-950 border border-slate-200 dark:border-slate-800 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500 dark:text-white disabled:opacity-60"
            />
          </div>

          <div>
            <label className="block font-semibold uppercase tracking-wider text-slate-600 dark:text-slate-300 mb-1">
              Course (FK)
            </label>
            <select
              required
              value={formData.courseId}
              onChange={(e) => setFormData({ ...formData, courseId: e.target.value })}
              className="w-full px-3.5 py-2.5 bg-slate-50 dark:bg-navy-950 border border-slate-200 dark:border-slate-800 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500 dark:text-white"
            >
              <option value="">Select Course</option>
              {courses.map((c) => (
                <option key={c.courseId} value={c.courseId}>
                  {c.courseId} - {c.courseName} ({c.credits} Credits)
                </option>
              ))}
            </select>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block font-semibold uppercase tracking-wider text-slate-600 dark:text-slate-300 mb-1">
                Faculty Instructor (FK)
              </label>
              <select
                required
                value={formData.facultyId}
                onChange={(e) => setFormData({ ...formData, facultyId: e.target.value })}
                className="w-full px-3.5 py-2.5 bg-slate-50 dark:bg-navy-950 border border-slate-200 dark:border-slate-800 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500 dark:text-white"
              >
                <option value="">Select Faculty</option>
                {faculty.map((f) => (
                  <option key={f.facultyId} value={f.facultyId}>
                    {f.facultyId} - {f.facultyName}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block font-semibold uppercase tracking-wider text-slate-600 dark:text-slate-300 mb-1">
                Semester Term (FK)
              </label>
              <select
                required
                value={formData.semesterId}
                onChange={(e) => setFormData({ ...formData, semesterId: e.target.value })}
                className="w-full px-3.5 py-2.5 bg-slate-50 dark:bg-navy-950 border border-slate-200 dark:border-slate-800 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500 dark:text-white"
              >
                <option value="">Select Semester</option>
                {semesters.map((s) => (
                  <option key={s.semesterId} value={s.semesterId}>
                    {s.semesterId} - {s.semesterName} ({s.academicYear})
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid grid-cols-3 gap-3">
            <div>
              <label className="block font-semibold uppercase tracking-wider text-slate-600 dark:text-slate-300 mb-1">
                Section
              </label>
              <input
                type="text"
                required
                value={formData.section}
                onChange={(e) => setFormData({ ...formData, section: e.target.value })}
                placeholder="A"
                className="w-full px-3.5 py-2.5 bg-slate-50 dark:bg-navy-950 border border-slate-200 dark:border-slate-800 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500 dark:text-white"
              />
            </div>

            <div>
              <label className="block font-semibold uppercase tracking-wider text-slate-600 dark:text-slate-300 mb-1">
                Classroom
              </label>
              <input
                type="text"
                required
                value={formData.classroom}
                onChange={(e) => setFormData({ ...formData, classroom: e.target.value })}
                placeholder="Room A101"
                className="w-full px-3.5 py-2.5 bg-slate-50 dark:bg-navy-950 border border-slate-200 dark:border-slate-800 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500 dark:text-white"
              />
            </div>

            <div>
              <label className="block font-semibold uppercase tracking-wider text-slate-600 dark:text-slate-300 mb-1">
                Time Slot
              </label>
              <input
                type="text"
                required
                value={formData.timeSlot}
                onChange={(e) => setFormData({ ...formData, timeSlot: e.target.value })}
                placeholder="09:00-10:00"
                className="w-full px-3.5 py-2.5 bg-slate-50 dark:bg-navy-950 border border-slate-200 dark:border-slate-800 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500 dark:text-white"
              />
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
              <span>{activeOffering ? "Save Changes" : "Create Offering"}</span>
            </button>
          </div>
        </form>
      </Modal>

      {/* Delete Confirmation Modal */}
      <Modal
        isOpen={isDeleteOpen}
        onClose={() => setIsDeleteOpen(false)}
        title="Confirm Offering Deletion"
        maxWidth="max-w-md"
      >
        <div className="space-y-4 text-sm text-slate-600 dark:text-slate-300">
          <p>
            Are you sure you want to delete course offering <strong className="text-slate-900 dark:text-white">#{activeOffering?.offeringId}</strong> ({activeOffering?.courseName}, Section {activeOffering?.section})?
          </p>
          <div className="p-3 rounded-xl bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800/60 text-xs text-amber-800 dark:text-amber-300 flex items-start gap-2">
            <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
            <span>Referential Integrity Guarantee: Deletion is rejected if students are registered for this offering section in registrations.</span>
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

      {/* Details & Enrolled Students Roster Drawer */}
      <Modal
        isOpen={isDetailOpen}
        onClose={() => setIsDetailOpen(false)}
        title={`Offering #${detailData?.offeringId}: ${detailData?.course?.courseName || ''}`}
        maxWidth="max-w-2xl"
      >
        <div className="space-y-5 text-sm">
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 p-4 rounded-xl bg-slate-50 dark:bg-navy-950 border border-slate-200 dark:border-slate-800 text-xs">
            <div>
              <span className="text-slate-400 block">Instructor</span>
              <span className="font-semibold text-slate-900 dark:text-white">{detailData?.faculty?.facultyName}</span>
            </div>
            <div>
              <span className="text-slate-400 block">Section &amp; Hall</span>
              <span className="font-semibold text-slate-900 dark:text-white">Sec {detailData?.section} • {detailData?.classroom}</span>
            </div>
            <div>
              <span className="text-slate-400 block">Time Schedule</span>
              <span className="font-mono text-slate-900 dark:text-white">{detailData?.timeSlot}</span>
            </div>
            <div>
              <span className="text-slate-400 block">Enrolled Count</span>
              <span className="font-bold text-emerald-600 dark:text-emerald-400 text-sm">{detailData?.enrolledCount || 0} Students</span>
            </div>
          </div>

          <div>
            <h4 className="text-xs font-bold uppercase tracking-wider text-slate-400 mb-2 flex items-center gap-1.5">
              <Users className="w-3.5 h-3.5 text-indigo-500" />
              <span>Enrolled Students Roster ($lookup registrations &rarr; students)</span>
            </h4>
            {detailData?.enrolledStudents?.length === 0 ? (
              <p className="text-xs text-slate-400">No students enrolled in this section yet.</p>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="bg-slate-50 dark:bg-navy-950 text-slate-400 uppercase font-semibold text-[10px]">
                    <tr>
                      <th className="py-2 px-3">Student ID</th>
                      <th className="py-2 px-3">Name</th>
                      <th className="py-2 px-3">Email</th>
                      <th className="py-2 px-3">Status</th>
                      <th className="py-2 px-3">Marks/Grade</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                    {detailData?.enrolledStudents?.map((s) => (
                      <tr key={s.studentId}>
                        <td className="py-2 px-3 font-mono font-bold text-indigo-600 dark:text-indigo-400">{s.studentId}</td>
                        <td className="py-2 px-3 font-semibold text-slate-900 dark:text-white">{s.studentName}</td>
                        <td className="py-2 px-3 text-slate-400 font-mono">{s.email}</td>
                        <td className="py-2 px-3">
                          <span className="px-2 py-0.5 rounded text-[10px] font-semibold bg-emerald-50 text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300">
                            {s.status}
                          </span>
                        </td>
                        <td className="py-2 px-3 font-mono">
                          {s.marks !== null ? `${s.marks} (${s.grade})` : '—'}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
      </Modal>
    </div>
  );
};

export default CourseOfferingManagement;
