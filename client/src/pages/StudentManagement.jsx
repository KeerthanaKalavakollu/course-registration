import React, { useState, useEffect } from 'react';
import { studentsApi, departmentsApi, facultyApi } from '../services/api';
import { GraduationCap, Plus, Search, Edit2, Trash2, Eye, Loader2, AlertCircle, MapPin, Award } from 'lucide-react';
import Modal from '../components/Modal';
import AlertBanner from '../components/AlertBanner';

export const StudentManagement = () => {
  const [students, setStudents] = useState([]);
  const [departments, setDepartments] = useState([]);
  const [faculty, setFaculty] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [selectedDept, setSelectedDept] = useState('');
  const [alert, setAlert] = useState(null);

  // Modals state
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [isDetailOpen, setIsDetailOpen] = useState(false);
  const [isDeleteOpen, setIsDeleteOpen] = useState(false);
  const [activeStudent, setActiveStudent] = useState(null);
  const [detailData, setDetailData] = useState(null);

  // Form inputs (includes 1NF composite address fields)
  const [formData, setFormData] = useState({
    studentId: '',
    studentName: '',
    gender: 'Male',
    dob: '2006-01-01',
    email: '',
    phoneNo: '',
    street: '',
    city: '',
    state: '',
    pin: '',
    admissionYear: 2025,
    departmentId: '',
    facultyId: ''
  });
  const [submitting, setSubmitting] = useState(false);

  const fetchStudents = async () => {
    try {
      setLoading(true);
      const params = {};
      if (search) params.search = search;
      if (selectedDept) params.departmentId = selectedDept;

      const res = await studentsApi.getAll(params);
      if (res.data.success) {
        setStudents(res.data.data);
      }
    } catch (err) {
      setAlert({ type: 'error', message: err.response?.data?.message || 'Error loading students' });
    } finally {
      setLoading(false);
    }
  };

  const fetchDependencies = async () => {
    try {
      const [deptRes, facRes] = await Promise.all([
        departmentsApi.getAll(),
        facultyApi.getAll()
      ]);
      if (deptRes.data.success) setDepartments(deptRes.data.data);
      if (facRes.data.success) setFaculty(facRes.data.data);
    } catch (err) {
      console.error(err);
    }
  };

  useEffect(() => {
    fetchDependencies();
  }, []);

  useEffect(() => {
    fetchStudents();
  }, [search, selectedDept]);

  const handleOpenCreate = () => {
    setActiveStudent(null);
    setFormData({
      studentId: '',
      studentName: '',
      gender: 'Male',
      dob: '2006-01-01',
      email: '',
      phoneNo: '',
      street: '',
      city: '',
      state: 'Rajasthan',
      pin: '',
      admissionYear: 2025,
      departmentId: departments[0]?.departmentId || '',
      facultyId: ''
    });
    setIsFormOpen(true);
  };

  const handleOpenEdit = (st) => {
    setActiveStudent(st);
    setFormData({
      studentId: st.studentId,
      studentName: st.studentName,
      gender: st.gender,
      dob: st.dob ? new Date(st.dob).toISOString().split('T')[0] : '',
      email: st.email,
      phoneNo: st.phoneNo,
      street: st.address?.street || '',
      city: st.address?.city || '',
      state: st.address?.state || '',
      pin: st.address?.pin || '',
      admissionYear: st.admissionYear,
      departmentId: st.departmentId,
      facultyId: st.facultyId || ''
    });
    setIsFormOpen(true);
  };

  const handleOpenDetail = async (st) => {
    try {
      const res = await studentsApi.getById(st.studentId);
      if (res.data.success) {
        setDetailData(res.data.data);
        setIsDetailOpen(true);
      }
    } catch (err) {
      setAlert({ type: 'error', message: err.response?.data?.message || 'Failed to fetch details' });
    }
  };

  const handleOpenDelete = (st) => {
    setActiveStudent(st);
    setIsDeleteOpen(true);
  };

  const handleFormSubmit = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    setAlert(null);

    const payload = {
      studentId: formData.studentId,
      studentName: formData.studentName,
      gender: formData.gender,
      dob: formData.dob,
      email: formData.email,
      phoneNo: formData.phoneNo,
      address: {
        street: formData.street,
        city: formData.city,
        state: formData.state,
        pin: formData.pin
      },
      admissionYear: formData.admissionYear,
      departmentId: formData.departmentId,
      facultyId: formData.facultyId || null
    };

    try {
      if (activeStudent) {
        const res = await studentsApi.update(activeStudent.studentId, payload);
        setAlert({ type: 'success', message: res.data.message });
      } else {
        const res = await studentsApi.create(payload);
        setAlert({ type: 'success', message: res.data.message });
      }
      setIsFormOpen(false);
      fetchStudents();
    } catch (err) {
      setAlert({ type: 'error', message: err.response?.data?.message || 'Failed to save student record' });
    } finally {
      setSubmitting(false);
    }
  };

  const handleDeleteConfirm = async () => {
    if (!activeStudent) return;
    setSubmitting(true);
    try {
      const res = await studentsApi.delete(activeStudent.studentId);
      setAlert({ type: 'success', message: res.data.message });
      setIsDeleteOpen(false);
      fetchStudents();
    } catch (err) {
      setAlert({ type: 'error', message: err.response?.data?.message || 'Referential integrity violation: Cannot delete student.' });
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
            <GraduationCap className="w-6 h-6 text-emerald-600 dark:text-emerald-400" />
            <span>Student Management</span>
          </h1>
          <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 mt-1">
            DA2 Student Entity (ID 25001–25008). 1NF Composite Address subdocuments and course enrollment records.
          </p>
        </div>

        <button
          onClick={handleOpenCreate}
          className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-semibold text-xs sm:text-sm shadow-md shadow-indigo-600/30 transition-all self-start sm:self-auto"
        >
          <Plus className="w-4 h-4" />
          <span>Register Student</span>
        </button>
      </div>

      <AlertBanner 
        type={alert?.type} 
        message={alert?.message} 
        onClose={() => setAlert(null)} 
      />

      {/* Filters & Search */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        <div className="sm:col-span-2 flex items-center gap-3 p-3 bg-white dark:bg-navy-900 rounded-xl border border-slate-200 dark:border-slate-800 shadow-sm">
          <Search className="w-4 h-4 text-slate-400" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search students by name, ID (e.g. 25001), email, or city..."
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
      </div>

      {/* Table */}
      <div className="bg-white dark:bg-navy-900 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="bg-slate-50 dark:bg-navy-950 text-slate-500 dark:text-slate-400 uppercase font-semibold text-xs border-b border-slate-200 dark:border-slate-800">
              <tr>
                <th className="py-3.5 px-4">Student ID</th>
                <th className="py-3.5 px-4">Name &amp; Gender</th>
                <th className="py-3.5 px-4">Department ($lookup)</th>
                <th className="py-3.5 px-4">Email</th>
                <th className="py-3.5 px-4">Composite Address (1NF)</th>
                <th className="py-3.5 px-4">Year</th>
                <th className="py-3.5 px-4 text-center">Courses</th>
                <th className="py-3.5 px-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
              {loading ? (
                <tr>
                  <td colSpan={8} className="py-12 text-center text-slate-400">
                    <Loader2 className="w-6 h-6 animate-spin mx-auto mb-2 text-indigo-600" />
                    <span>Loading student records from MongoDB...</span>
                  </td>
                </tr>
              ) : students.length === 0 ? (
                <tr>
                  <td colSpan={8} className="py-12 text-center text-slate-400">
                    No students found matching your search.
                  </td>
                </tr>
              ) : (
                students.map((s) => (
                  <tr key={s.studentId} className="hover:bg-slate-50/60 dark:hover:bg-navy-950/60 transition-colors">
                    <td className="py-3.5 px-4 font-mono font-bold text-emerald-600 dark:text-emerald-400">
                      {s.studentId}
                    </td>
                    <td className="py-3.5 px-4">
                      <span className="font-semibold text-slate-900 dark:text-white block">{s.studentName}</span>
                      <span className="text-slate-400 text-[11px]">{s.gender}</span>
                    </td>
                    <td className="py-3.5 px-4 text-slate-700 dark:text-slate-300 font-medium text-xs">
                      {s.departmentName || `Dept #${s.departmentId}`}
                    </td>
                    <td className="py-3.5 px-4 text-slate-500 dark:text-slate-400 font-mono text-xs">
                      {s.email}
                    </td>
                    <td className="py-3.5 px-4 text-xs">
                      {s.address ? (
                        <div className="flex items-center gap-1.5 text-slate-600 dark:text-slate-300">
                          <MapPin className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                          <span>{s.address.street}, {s.address.city}, {s.address.state} - {s.address.pin}</span>
                        </div>
                      ) : (
                        <span className="text-slate-400">—</span>
                      )}
                    </td>
                    <td className="py-3.5 px-4 font-mono text-xs">
                      {s.admissionYear}
                    </td>
                    <td className="py-3.5 px-4 text-center">
                      <span className="px-2 py-0.5 text-xs font-semibold rounded-full bg-emerald-50 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300">
                        {s.enrolledCoursesCount}
                      </span>
                    </td>
                    <td className="py-3.5 px-4 text-right">
                      <div className="flex items-center justify-end gap-1.5">
                        <button
                          onClick={() => handleOpenDetail(s)}
                          title="View Student Academic Profile"
                          className="p-1.5 rounded-lg text-slate-400 hover:text-indigo-600 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
                        >
                          <Eye className="w-4 h-4" />
                        </button>
                        <button
                          onClick={() => handleOpenEdit(s)}
                          title="Edit Student"
                          className="p-1.5 rounded-lg text-slate-400 hover:text-amber-600 hover:bg-amber-50 dark:hover:bg-amber-950/40 transition-colors"
                        >
                          <Edit2 className="w-4 h-4" />
                        </button>
                        <button
                          onClick={() => handleOpenDelete(s)}
                          title="Delete Student"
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
        title={activeStudent ? `Edit Student #${activeStudent.studentId}` : "Register New Student"}
        maxWidth="max-w-xl"
      >
        <form onSubmit={handleFormSubmit} className="space-y-4 text-xs">
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block font-semibold uppercase tracking-wider text-slate-600 dark:text-slate-300 mb-1">
                Student ID (PK)
              </label>
              <input
                type="number"
                required
                disabled={!!activeStudent}
                value={formData.studentId}
                onChange={(e) => setFormData({ ...formData, studentId: e.target.value })}
                placeholder="e.g. 25009"
                className="w-full px-3.5 py-2.5 bg-slate-50 dark:bg-navy-950 border border-slate-200 dark:border-slate-800 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500 dark:text-white disabled:opacity-60"
              />
            </div>

            <div>
              <label className="block font-semibold uppercase tracking-wider text-slate-600 dark:text-slate-300 mb-1">
                Admission Year
              </label>
              <input
                type="number"
                required
                value={formData.admissionYear}
                onChange={(e) => setFormData({ ...formData, admissionYear: e.target.value })}
                placeholder="e.g. 2025"
                className="w-full px-3.5 py-2.5 bg-slate-50 dark:bg-navy-950 border border-slate-200 dark:border-slate-800 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500 dark:text-white"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block font-semibold uppercase tracking-wider text-slate-600 dark:text-slate-300 mb-1">
                Full Student Name
              </label>
              <input
                type="text"
                required
                value={formData.studentName}
                onChange={(e) => setFormData({ ...formData, studentName: e.target.value })}
                placeholder="e.g. Aarav Sharma"
                className="w-full px-3.5 py-2.5 bg-slate-50 dark:bg-navy-950 border border-slate-200 dark:border-slate-800 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500 dark:text-white"
              />
            </div>

            <div>
              <label className="block font-semibold uppercase tracking-wider text-slate-600 dark:text-slate-300 mb-1">
                Gender
              </label>
              <select
                value={formData.gender}
                onChange={(e) => setFormData({ ...formData, gender: e.target.value })}
                className="w-full px-3.5 py-2.5 bg-slate-50 dark:bg-navy-950 border border-slate-200 dark:border-slate-800 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500 dark:text-white"
              >
                <option value="Male">Male</option>
                <option value="Female">Female</option>
                <option value="Other">Other</option>
              </select>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block font-semibold uppercase tracking-wider text-slate-600 dark:text-slate-300 mb-1">
                Date of Birth
              </label>
              <input
                type="date"
                required
                value={formData.dob}
                onChange={(e) => setFormData({ ...formData, dob: e.target.value })}
                className="w-full px-3.5 py-2.5 bg-slate-50 dark:bg-navy-950 border border-slate-200 dark:border-slate-800 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500 dark:text-white"
              />
            </div>

            <div>
              <label className="block font-semibold uppercase tracking-wider text-slate-600 dark:text-slate-300 mb-1">
                Phone Number
              </label>
              <input
                type="text"
                required
                value={formData.phoneNo}
                onChange={(e) => setFormData({ ...formData, phoneNo: e.target.value })}
                placeholder="e.g. 9876510001"
                className="w-full px-3.5 py-2.5 bg-slate-50 dark:bg-navy-950 border border-slate-200 dark:border-slate-800 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500 dark:text-white"
              />
            </div>
          </div>

          <div>
            <label className="block font-semibold uppercase tracking-wider text-slate-600 dark:text-slate-300 mb-1">
              Institutional Email
            </label>
            <input
              type="email"
              required
              value={formData.email}
              onChange={(e) => setFormData({ ...formData, email: e.target.value })}
              placeholder="e.g. aarav.sharma@univ.edu"
              className="w-full px-3.5 py-2.5 bg-slate-50 dark:bg-navy-950 border border-slate-200 dark:border-slate-800 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500 dark:text-white"
            />
          </div>

          {/* Composite Address Section (1NF Subdocument) */}
          <div className="p-3.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-navy-950/50 space-y-3">
            <span className="font-bold text-[11px] uppercase tracking-wider text-indigo-600 dark:text-indigo-400 block">
              Composite Address Subdocument (1NF)
            </span>
            <div>
              <label className="block text-[11px] text-slate-500 mb-1">Street Address</label>
              <input
                type="text"
                required
                value={formData.street}
                onChange={(e) => setFormData({ ...formData, street: e.target.value })}
                placeholder="e.g. 12 MG Road"
                className="w-full px-3 py-2 bg-white dark:bg-navy-900 border border-slate-200 dark:border-slate-800 rounded-lg text-xs dark:text-white"
              />
            </div>
            <div className="grid grid-cols-3 gap-2">
              <div>
                <label className="block text-[11px] text-slate-500 mb-1">City</label>
                <input
                  type="text"
                  required
                  value={formData.city}
                  onChange={(e) => setFormData({ ...formData, city: e.target.value })}
                  placeholder="Jaipur"
                  className="w-full px-3 py-2 bg-white dark:bg-navy-900 border border-slate-200 dark:border-slate-800 rounded-lg text-xs dark:text-white"
                />
              </div>
              <div>
                <label className="block text-[11px] text-slate-500 mb-1">State</label>
                <input
                  type="text"
                  required
                  value={formData.state}
                  onChange={(e) => setFormData({ ...formData, state: e.target.value })}
                  placeholder="Rajasthan"
                  className="w-full px-3 py-2 bg-white dark:bg-navy-900 border border-slate-200 dark:border-slate-800 rounded-lg text-xs dark:text-white"
                />
              </div>
              <div>
                <label className="block text-[11px] text-slate-500 mb-1">Postal PIN</label>
                <input
                  type="text"
                  required
                  value={formData.pin}
                  onChange={(e) => setFormData({ ...formData, pin: e.target.value })}
                  placeholder="302001"
                  className="w-full px-3 py-2 bg-white dark:bg-navy-900 border border-slate-200 dark:border-slate-800 rounded-lg text-xs dark:text-white"
                />
              </div>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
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

            <div>
              <label className="block font-semibold uppercase tracking-wider text-slate-600 dark:text-slate-300 mb-1">
                Faculty Advisor (Optional FK)
              </label>
              <select
                value={formData.facultyId}
                onChange={(e) => setFormData({ ...formData, facultyId: e.target.value })}
                className="w-full px-3.5 py-2.5 bg-slate-50 dark:bg-navy-950 border border-slate-200 dark:border-slate-800 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500 dark:text-white"
              >
                <option value="">None / Unassigned</option>
                {faculty.map((f) => (
                  <option key={f.facultyId} value={f.facultyId}>
                    {f.facultyId} - {f.facultyName}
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
              <span>{activeStudent ? "Save Changes" : "Register Student"}</span>
            </button>
          </div>
        </form>
      </Modal>

      {/* Delete Confirmation Modal */}
      <Modal
        isOpen={isDeleteOpen}
        onClose={() => setIsDeleteOpen(false)}
        title="Confirm Student Deletion"
        maxWidth="max-w-md"
      >
        <div className="space-y-4 text-sm text-slate-600 dark:text-slate-300">
          <p>
            Are you sure you want to delete student <strong className="text-slate-900 dark:text-white">{activeStudent?.studentName}</strong> (ID: {activeStudent?.studentId})?
          </p>
          <div className="p-3 rounded-xl bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800/60 text-xs text-amber-800 dark:text-amber-300 flex items-start gap-2">
            <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
            <span>Referential Integrity Guarantee: Deletion is blocked if this student has active course registrations in the registrations collection.</span>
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

      {/* Student Academic Details & Registrations Drawer */}
      <Modal
        isOpen={isDetailOpen}
        onClose={() => setIsDetailOpen(false)}
        title={`Student Profile: ${detailData?.studentName || ''}`}
        maxWidth="max-w-2xl"
      >
        <div className="space-y-6 text-sm">
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 p-4 rounded-xl bg-slate-50 dark:bg-navy-950 border border-slate-200 dark:border-slate-800 text-xs">
            <div>
              <span className="text-slate-400 block">Student ID</span>
              <span className="font-mono font-bold text-slate-900 dark:text-white text-sm">{detailData?.studentId}</span>
            </div>
            <div>
              <span className="text-slate-400 block">Department</span>
              <span className="font-semibold text-slate-900 dark:text-white">{detailData?.department?.departmentName || detailData?.departmentId}</span>
            </div>
            <div>
              <span className="text-slate-400 block">Admission Year</span>
              <span className="font-semibold text-slate-900 dark:text-white">{detailData?.admissionYear}</span>
            </div>
            <div className="sm:col-span-2">
              <span className="text-slate-400 block">Composite Address (1NF)</span>
              <span className="text-slate-700 dark:text-slate-300">
                {detailData?.address?.street}, {detailData?.address?.city}, {detailData?.address?.state} - {detailData?.address?.pin}
              </span>
            </div>
            <div>
              <span className="text-slate-400 block">Cumulative Average</span>
              <span className="font-mono font-bold text-emerald-600 dark:text-emerald-400 text-sm">
                {detailData?.academicSummary?.averageMarks ? `${detailData.academicSummary.averageMarks}%` : 'N/A'}
              </span>
            </div>
          </div>

          <div>
            <h4 className="text-xs font-bold uppercase tracking-wider text-slate-400 mb-2 flex items-center gap-1.5">
              <Award className="w-3.5 h-3.5 text-indigo-500" />
              <span>Registered Courses & Grades (M:N Associative Entity)</span>
            </h4>
            {detailData?.registrations?.length === 0 ? (
              <p className="text-xs text-slate-400">No course registrations recorded for this student.</p>
            ) : (
              <div className="space-y-2 text-xs">
                {detailData?.registrations?.map((r) => (
                  <div key={r.registrationId} className="p-3 rounded-xl border border-slate-100 dark:border-slate-800 bg-white dark:bg-navy-900 flex items-center justify-between">
                    <div>
                      <span className="font-bold text-slate-900 dark:text-white block">{r.courseName}</span>
                      <span className="text-slate-400 text-[11px]">Offering #{r.offeringId} • Section {r.section} • Instructor: {r.facultyName}</span>
                    </div>
                    <div className="text-right">
                      <span className="px-2 py-0.5 rounded text-[11px] font-mono font-bold bg-indigo-50 text-indigo-700 dark:bg-indigo-950 dark:text-indigo-300 block">
                        {r.marks !== null ? `${r.marks} Marks (${r.grade})` : r.status}
                      </span>
                      <span className="text-[10px] text-slate-400">{r.semesterName}</span>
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

export default StudentManagement;
