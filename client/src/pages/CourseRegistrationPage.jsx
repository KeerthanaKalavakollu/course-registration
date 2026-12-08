import React, { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import { offeringsApi, registrationsApi, semestersApi, studentsApi } from '../services/api';
import { 
  CheckSquare, 
  Search, 
  Clock, 
  MapPin, 
  User, 
  Layers, 
  BookOpen, 
  CheckCircle2, 
  Trash2, 
  Loader2, 
  AlertCircle,
  Sparkles,
  Calendar
} from 'lucide-react';
import AlertBanner from '../components/AlertBanner';

export const CourseRegistrationPage = () => {
  const { user, role, isStudent, isAdmin } = useAuth();
  
  const [offerings, setOfferings] = useState([]);
  const [myRegistrations, setMyRegistrations] = useState([]);
  const [semesters, setSemesters] = useState([]);
  const [students, setStudents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [registeringId, setRegisteringId] = useState(null);
  const [droppingId, setDroppingId] = useState(null);

  // Filters & Selected target student (for Admin mode)
  const [search, setSearch] = useState('');
  const [selectedSemester, setSelectedSemester] = useState('');
  const [targetStudentId, setTargetStudentId] = useState(() => user?.studentId || 25001);
  const [alert, setAlert] = useState(null);

  const fetchData = async () => {
    try {
      setLoading(true);
      const params = {};
      if (search) params.search = search;
      if (selectedSemester) params.semesterId = selectedSemester;

      const [offRes, semRes] = await Promise.all([
        offeringsApi.getAll(params),
        semestersApi.getAll()
      ]);

      if (offRes.data.success) setOfferings(offRes.data.data);
      if (semRes.data.success) {
        setSemesters(semRes.data.data);
        if (!selectedSemester && semRes.data.data.length > 0) {
          // Default to latest semester
          const latest = semRes.data.data[semRes.data.data.length - 1];
          setSelectedSemester(latest.semesterId);
        }
      }

      if (isAdmin) {
        const stRes = await studentsApi.getAll();
        if (stRes.data.success) setStudents(stRes.data.data);
      }
    } catch (err) {
      setAlert({ type: 'error', message: err.response?.data?.message || 'Error loading registration catalog' });
    } finally {
      setLoading(false);
    }
  };

  const fetchStudentRegistrations = async () => {
    if (!targetStudentId) return;
    try {
      const res = await registrationsApi.getByStudent(targetStudentId);
      if (res.data.success) {
        setMyRegistrations(res.data.data);
      }
    } catch (err) {
      console.error(err);
    }
  };

  useEffect(() => {
    fetchData();
  }, [search, selectedSemester]);

  useEffect(() => {
    fetchStudentRegistrations();
  }, [targetStudentId]);

  const registeredOfferingIds = new Set(myRegistrations.map(r => r.offeringId));

  const handleRegister = async (offering) => {
    if (!targetStudentId) {
      setAlert({ type: 'warning', message: 'Please select a student to register.' });
      return;
    }

    setRegisteringId(offering.offeringId);
    setAlert(null);

    try {
      const res = await registrationsApi.create({
        studentId: targetStudentId,
        offeringId: offering.offeringId
      });

      setAlert({
        type: 'success',
        message: `Registered successfully into ${offering.courseName} (Section ${offering.section})! MongoDB unique index verified.`
      });

      // Refresh registrations and offering list
      await Promise.all([
        fetchStudentRegistrations(),
        fetchData()
      ]);
    } catch (err) {
      setAlert({
        type: 'error',
        message: err.response?.data?.message || 'Registration rejected by database.'
      });
    } finally {
      setRegisteringId(null);
    }
  };

  const handleDrop = async (registrationId, courseName) => {
    if (!window.confirm(`Are you sure you want to withdraw from ${courseName}?`)) return;

    setDroppingId(registrationId);
    setAlert(null);

    try {
      const res = await registrationsApi.delete(registrationId);
      setAlert({ type: 'info', message: res.data.message || 'Course registration withdrawn.' });
      await Promise.all([
        fetchStudentRegistrations(),
        fetchData()
      ]);
    } catch (err) {
      setAlert({ type: 'error', message: err.response?.data?.message || 'Error withdrawing from course.' });
    } finally {
      setDroppingId(null);
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 dark:text-white flex items-center gap-2.5">
            <CheckSquare className="w-6 h-6 text-indigo-600 dark:text-indigo-400" />
            <span>Course Registration Portal</span>
          </h1>
        </div>

        {/* Admin Student Switcher */}
        {isAdmin && (
          <div className="flex items-center gap-2 p-2 rounded-xl bg-white dark:bg-navy-900 border border-slate-200 dark:border-slate-800 text-xs">
            <span className="text-slate-500 font-semibold">Registering as:</span>
            <select
              value={targetStudentId}
              onChange={(e) => setTargetStudentId(parseInt(e.target.value, 10))}
              className="bg-transparent font-bold text-indigo-600 dark:text-indigo-400 focus:outline-none"
            >
              {students.map((st) => (
                <option key={st.studentId} value={st.studentId}>
                  {st.studentId} - {st.studentName} ({st.departmentName})
                </option>
              ))}
            </select>
          </div>
        )}
      </div>

      <AlertBanner 
        type={alert?.type} 
        message={alert?.message} 
        onClose={() => setAlert(null)} 
      />

      {/* Currently Enrolled Courses Drawer Banner */}
      <div className="p-5 rounded-2xl bg-white dark:bg-navy-900 border border-slate-200 dark:border-slate-800 shadow-sm">
        <div className="flex items-center justify-between mb-3">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-lg bg-indigo-50 dark:bg-indigo-950/60 text-indigo-600 flex items-center justify-center">
              <CheckCircle2 className="w-4 h-4" />
            </div>
            <div>
              <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                Active Enrolled Courses ({myRegistrations.length})
              </h3>
              <p className="text-[11px] text-slate-400">
                Student ID: <span className="font-mono font-semibold text-slate-700 dark:text-slate-300">#{targetStudentId}</span>
              </p>
            </div>
          </div>
          <span className="px-2.5 py-1 text-xs font-semibold rounded-lg bg-emerald-50 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300">
            {myRegistrations.reduce((acc, curr) => acc + (curr.credits || 0), 0)} Total Credits Enrolled
          </span>
        </div>

        {myRegistrations.length === 0 ? (
          <p className="text-xs text-slate-400 py-3 text-center border-t border-slate-100 dark:border-slate-800">
            No active course registrations found. Select an offering below to enroll.
          </p>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 pt-2">
            {myRegistrations.map((reg) => (
              <div 
                key={reg.registrationId}
                className="p-3.5 rounded-xl border border-indigo-100 dark:border-indigo-900/40 bg-indigo-50/30 dark:bg-indigo-950/20 flex flex-col justify-between"
              >
                <div>
                  <div className="flex items-center justify-between gap-2 mb-1">
                    <span className="font-mono text-[10px] font-bold px-1.5 py-0.5 rounded bg-indigo-100 dark:bg-indigo-900 text-indigo-700 dark:text-indigo-300">
                      Reg #{reg.registrationId}
                    </span>
                    <span className="text-[11px] font-mono font-semibold text-emerald-600 dark:text-emerald-400">
                      {reg.status}
                    </span>
                  </div>
                  <h4 className="font-bold text-slate-900 dark:text-white text-xs">{reg.courseName}</h4>
                  <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
                    Sec {reg.section} • {reg.classroom} • {reg.timeSlot}
                  </p>
                  <p className="text-[11px] text-slate-400 mt-0.5">Instructor: {reg.facultyName}</p>
                </div>

                <div className="mt-3 pt-2 border-t border-indigo-100 dark:border-indigo-900/30 flex items-center justify-between text-xs">
                  <span className="font-mono font-semibold text-slate-600 dark:text-slate-400">{reg.credits} Credits</span>
                  <button
                    onClick={() => handleDrop(reg.registrationId, reg.courseName)}
                    disabled={droppingId === reg.registrationId}
                    className="inline-flex items-center gap-1 text-[11px] font-semibold text-rose-600 dark:text-rose-400 hover:text-rose-700 hover:underline disabled:opacity-50"
                  >
                    <Trash2 className="w-3 h-3" />
                    <span>Drop Course</span>
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Filter & Search Bar */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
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
            <option value="">All Academic Semesters</option>
            {semesters.map((s) => (
              <option key={s.semesterId} value={s.semesterId}>
                {s.semesterName} ({s.academicYear})
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Course Offerings Cards Grid */}
      <div>
        <h2 className="text-base font-bold text-slate-900 dark:text-white mb-3">
          Available Course Offerings for Enrollment
        </h2>

        {loading ? (
          <div className="py-16 text-center text-slate-400">
            <Loader2 className="w-8 h-8 animate-spin mx-auto mb-2 text-indigo-600" />
            <p className="text-sm">Loading course offerings catalog from MongoDB...</p>
          </div>
        ) : offerings.length === 0 ? (
          <div className="p-12 text-center bg-white dark:bg-navy-900 rounded-2xl border border-slate-200 dark:border-slate-800">
            <p className="text-sm text-slate-400">No course offerings match your filter.</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {offerings.map((o) => {
              const isEnrolled = registeredOfferingIds.has(o.offeringId);

              return (
                <div
                  key={o.offeringId}
                  className={`p-5 rounded-2xl border transition-all flex flex-col justify-between ${
                    isEnrolled
                      ? 'border-emerald-300 dark:border-emerald-800/80 bg-emerald-50/30 dark:bg-emerald-950/10 shadow-sm'
                      : 'border-slate-200 dark:border-slate-800 bg-white dark:bg-navy-900 hover:border-indigo-300 dark:hover:border-indigo-800 hover:shadow-md'
                  }`}
                >
                  <div>
                    {/* Top tags */}
                    <div className="flex items-center justify-between gap-2 mb-2">
                      <span className="font-mono text-xs font-bold px-2 py-0.5 rounded-md bg-indigo-50 dark:bg-indigo-950/60 text-indigo-700 dark:text-indigo-300 border border-indigo-200/60 dark:border-indigo-800/60">
                        Course #{o.courseId}
                      </span>
                      <span className="text-xs font-mono font-semibold px-2 py-0.5 rounded-md bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300">
                        {o.credits} Credits
                      </span>
                    </div>

                    <h3 className="font-bold text-slate-900 dark:text-white text-base">
                      {o.courseName}
                    </h3>

                    {/* Metadata details */}
                    <div className="mt-3 space-y-1.5 text-xs text-slate-600 dark:text-slate-400">
                      <div className="flex items-center gap-2">
                        <User className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                        <span>Instructor: <strong className="text-slate-800 dark:text-slate-200">{o.facultyName}</strong></span>
                      </div>
                      <div className="flex items-center gap-2">
                        <MapPin className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                        <span>Section {o.section} • {o.classroom}</span>
                      </div>
                      <div className="flex items-center gap-2">
                        <Clock className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                        <span className="font-mono">{o.timeSlot}</span>
                      </div>
                      <div className="flex items-center gap-2">
                        <Calendar className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                        <span>{o.semesterName} ({o.academicYear})</span>
                      </div>
                    </div>
                  </div>

                  {/* Action Button */}
                  <div className="mt-5 pt-3 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between">
                    <span className="text-[11px] font-mono text-slate-400">
                      Offering ID: #{o.offeringId} • {o.enrolledCount} Enrolled
                    </span>

                    {isEnrolled ? (
                      <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-emerald-100 dark:bg-emerald-900/60 text-emerald-800 dark:text-emerald-300 font-semibold text-xs">
                        <CheckCircle2 className="w-3.5 h-3.5" />
                        <span>Enrolled</span>
                      </span>
                    ) : (
                      <button
                        onClick={() => handleRegister(o)}
                        disabled={registeringId === o.offeringId}
                        className="inline-flex items-center gap-1.5 px-4 py-1.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-semibold text-xs shadow-sm shadow-indigo-600/30 transition-all disabled:opacity-50"
                      >
                        {registeringId === o.offeringId ? (
                          <>
                            <Loader2 className="w-3.5 h-3.5 animate-spin" />
                            <span>Enrolling...</span>
                          </>
                        ) : (
                          <>
                            <span>Register</span>
                          </>
                        )}
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
};

export default CourseRegistrationPage;
