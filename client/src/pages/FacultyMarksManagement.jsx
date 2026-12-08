import React, { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import { offeringsApi, registrationsApi, facultyApi } from '../services/api';
import { 
  FileSpreadsheet, 
  CheckCircle2, 
  Save, 
  Loader2, 
  AlertCircle, 
  Award, 
  Layers, 
  User, 
  Clock, 
  ShieldAlert 
} from 'lucide-react';
import AlertBanner from '../components/AlertBanner';

export const FacultyMarksManagement = () => {
  const { user, role, isFaculty, isAdmin } = useAuth();

  const [myOfferings, setMyOfferings] = useState([]);
  const [selectedOfferingId, setSelectedOfferingId] = useState('');
  const [activeOffering, setActiveOffering] = useState(null);
  const [enrolledStudents, setEnrolledStudents] = useState([]);
  const [facultyList, setFacultyList] = useState([]);
  const [targetFacultyId, setTargetFacultyId] = useState(() => user?.facultyId || 201);

  const [loadingOfferings, setLoadingOfferings] = useState(true);
  const [loadingStudents, setLoadingStudents] = useState(false);
  const [savingId, setSavingId] = useState(null);
  const [alert, setAlert] = useState(null);

  // Local state for editable marks
  const [marksState, setMarksState] = useState({});

  // Helper for grade preview
  const getGradePreview = (marks) => {
    if (marks === '' || marks === null || marks === undefined || isNaN(marks)) return '—';
    const num = parseFloat(marks);
    if (num < 0 || num > 100) return 'INVALID';
    if (num >= 90) return 'A+';
    if (num >= 80) return 'A';
    if (num >= 70) return 'B+';
    if (num >= 60) return 'B';
    if (num >= 50) return 'C';
    return 'F';
  };

  // Fetch faculty list if admin
  useEffect(() => {
    if (isAdmin) {
      facultyApi.getAll().then(res => {
        if (res.data.success) setFacultyList(res.data.data);
      }).catch(console.error);
    }
  }, [isAdmin]);

  // Fetch assigned offerings for this faculty member
  useEffect(() => {
    const fetchOfferings = async () => {
      try {
        setLoadingOfferings(true);
        const params = {};
        if (isFaculty && user?.facultyId) {
          params.facultyId = user.facultyId;
        } else if (isAdmin && targetFacultyId) {
          params.facultyId = targetFacultyId;
        }

        const res = await offeringsApi.getAll(params);
        if (res.data.success) {
          setMyOfferings(res.data.data);
          if (res.data.data.length > 0) {
            setSelectedOfferingId(res.data.data[0].offeringId);
          } else {
            setSelectedOfferingId('');
            setEnrolledStudents([]);
          }
        }
      } catch (err) {
        setAlert({ type: 'error', message: err.response?.data?.message || 'Error fetching assigned offerings' });
      } finally {
        setLoadingOfferings(false);
      }
    };

    fetchOfferings();
  }, [targetFacultyId, isFaculty, isAdmin]);

  // Fetch enrolled students whenever selected offering changes
  useEffect(() => {
    if (!selectedOfferingId) return;

    const fetchOfferingRoster = async () => {
      try {
        setLoadingStudents(true);
        const [offDetailRes, regRes] = await Promise.all([
          offeringsApi.getById(selectedOfferingId),
          registrationsApi.getByOffering(selectedOfferingId)
        ]);

        if (offDetailRes.data.success) {
          setActiveOffering(offDetailRes.data.data);
        }

        if (regRes.data.success) {
          setEnrolledStudents(regRes.data.data);
          // Initialize local marks state
          const initialMarks = {};
          regRes.data.data.forEach(s => {
            initialMarks[s.registrationId] = s.marks !== null ? String(s.marks) : '';
          });
          setMarksState(initialMarks);
        }
      } catch (err) {
        setAlert({ type: 'error', message: err.response?.data?.message || 'Error fetching student roster' });
      } finally {
        setLoadingStudents(false);
      }
    };

    fetchOfferingRoster();
  }, [selectedOfferingId]);

  const handleMarksChange = (registrationId, value) => {
    setMarksState(prev => ({
      ...prev,
      [registrationId]: value
    }));
  };

  const handleSaveMarks = async (registrationId, studentName) => {
    const enteredMarks = marksState[registrationId];
    if (enteredMarks === '' || enteredMarks === undefined) {
      setAlert({ type: 'warning', message: 'Please enter a mark before submitting.' });
      return;
    }

    const marksNum = parseFloat(enteredMarks);
    if (isNaN(marksNum) || marksNum < 0 || marksNum > 100) {
      setAlert({
        type: 'error',
        message: `Validation Error: Marks must be between 0 and 100 (Oracle PL/SQL trigger Check_Registration_Marks). Entered: ${enteredMarks}`
      });
      return;
    }

    setSavingId(registrationId);
    setAlert(null);

    try {
      const res = await registrationsApi.updateMarks(registrationId, {
        marks: marksNum,
        status: 'Completed'
      });

      setAlert({
        type: 'success',
        message: `Marks recorded for ${studentName}: ${marksNum} (Awarded Grade: ${res.data.data.grade})`
      });

      // Update enrolled students in-memory
      setEnrolledStudents(prev => prev.map(s => {
        if (s.registrationId === registrationId) {
          return {
            ...s,
            marks: marksNum,
            grade: res.data.data.grade,
            status: 'Completed'
          };
        }
        return s;
      }));
    } catch (err) {
      setAlert({
        type: 'error',
        message: err.response?.data?.message || 'Failed to update marks in database.'
      });
    } finally {
      setSavingId(null);
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 dark:text-white flex items-center gap-2.5">
            <FileSpreadsheet className="w-6 h-6 text-blue-600 dark:text-blue-400" />
            <span>Faculty Marks &amp; Grade Management</span>
          </h1>
          <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 mt-1">
            Authorized grade entry for assigned sections. Validates <code>0 &le; Marks &le; 100</code> with auto-calculated letter grades.
          </p>
        </div>

        {/* Admin Instructor Selector */}
        {isAdmin && (
          <div className="flex items-center gap-2 p-2 rounded-xl bg-white dark:bg-navy-900 border border-slate-200 dark:border-slate-800 text-xs">
            <span className="text-slate-500 font-semibold">Acting as Faculty:</span>
            <select
              value={targetFacultyId}
              onChange={(e) => setTargetFacultyId(parseInt(e.target.value, 10))}
              className="bg-transparent font-bold text-blue-600 dark:text-blue-400 focus:outline-none"
            >
              {facultyList.map((f) => (
                <option key={f.facultyId} value={f.facultyId}>
                  {f.facultyId} - {f.facultyName} ({f.designationId})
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

      {/* Offering Selector Bar */}
      <div className="p-4 rounded-2xl bg-white dark:bg-navy-900 border border-slate-200 dark:border-slate-800 shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="w-9 h-9 rounded-xl bg-blue-50 dark:bg-blue-950/60 text-blue-600 flex items-center justify-center">
            <Layers className="w-5 h-5" />
          </div>
          <div>
            <span className="text-xs font-bold uppercase tracking-wider text-slate-400 block">Select Assigned Offering</span>
            <span className="text-sm font-semibold text-slate-900 dark:text-white">
              {myOfferings.length} Section Offering(s) Assigned
            </span>
          </div>
        </div>

        <div className="w-full sm:w-auto min-w-[280px]">
          <select
            value={selectedOfferingId}
            onChange={(e) => setSelectedOfferingId(parseInt(e.target.value, 10))}
            disabled={loadingOfferings || myOfferings.length === 0}
            className="w-full p-2.5 rounded-xl bg-slate-50 dark:bg-navy-950 border border-slate-200 dark:border-slate-800 text-xs font-semibold text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-indigo-500"
          >
            {myOfferings.map((o) => (
              <option key={o.offeringId} value={o.offeringId}>
                Offering #{o.offeringId} — {o.courseName} (Sec {o.section}, {o.timeSlot})
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Selected Offering Info Box */}
      {activeOffering && (
        <div className="p-4 rounded-xl bg-slate-100 dark:bg-navy-900/80 border border-slate-200 dark:border-slate-800 grid grid-cols-2 sm:grid-cols-4 gap-4 text-xs">
          <div>
            <span className="text-slate-400 block">Course Code &amp; Title</span>
            <span className="font-bold text-slate-900 dark:text-white">{activeOffering.course?.courseName} (#{activeOffering.course?.courseId})</span>
          </div>
          <div>
            <span className="text-slate-400 block">Credits</span>
            <span className="font-semibold text-slate-900 dark:text-white">{activeOffering.course?.credits} Credits</span>
          </div>
          <div>
            <span className="text-slate-400 block">Classroom &amp; Schedule</span>
            <span className="font-mono text-slate-900 dark:text-white">{activeOffering.classroom} • {activeOffering.timeSlot}</span>
          </div>
          <div>
            <span className="text-slate-400 block">Total Enrolled</span>
            <span className="font-bold text-emerald-600 dark:text-emerald-400">{enrolledStudents.length} Students</span>
          </div>
        </div>
      )}

      {/* Enrolled Students Table */}
      <div className="bg-white dark:bg-navy-900 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-sm overflow-hidden">
        <div className="p-4 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
          <h3 className="font-bold text-slate-900 dark:text-white text-sm">
            Enrolled Students Marks Roster
          </h3>
          <span className="text-xs text-slate-400">
            Grading Scale: 90+ (A+), 80+ (A), 70+ (B+), 60+ (B), 50+ (C), &lt;50 (F)
          </span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="bg-slate-50 dark:bg-navy-950 text-slate-500 dark:text-slate-400 uppercase font-semibold text-xs border-b border-slate-200 dark:border-slate-800">
              <tr>
                <th className="py-3.5 px-4">Reg ID</th>
                <th className="py-3.5 px-4">Student ID</th>
                <th className="py-3.5 px-4">Student Name</th>
                <th className="py-3.5 px-4">Email</th>
                <th className="py-3.5 px-4">Status</th>
                <th className="py-3.5 px-4 w-32">Marks (0–100)</th>
                <th className="py-3.5 px-4 text-center">Grade Preview</th>
                <th className="py-3.5 px-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
              {loadingStudents ? (
                <tr>
                  <td colSpan={8} className="py-12 text-center text-slate-400">
                    <Loader2 className="w-6 h-6 animate-spin mx-auto mb-2 text-indigo-600" />
                    <span>Loading student roster from MongoDB registrations...</span>
                  </td>
                </tr>
              ) : enrolledStudents.length === 0 ? (
                <tr>
                  <td colSpan={8} className="py-12 text-center text-slate-400">
                    No students currently registered in this course offering section.
                  </td>
                </tr>
              ) : (
                enrolledStudents.map((s) => {
                  const currentMarkVal = marksState[s.registrationId] ?? '';
                  const gradePreview = getGradePreview(currentMarkVal);
                  const isModified = String(s.marks ?? '') !== currentMarkVal;

                  return (
                    <tr key={s.registrationId} className="hover:bg-slate-50/60 dark:hover:bg-navy-950/60 transition-colors">
                      <td className="py-3.5 px-4 font-mono font-bold text-indigo-600 dark:text-indigo-400">
                        #{s.registrationId}
                      </td>
                      <td className="py-3.5 px-4 font-mono text-xs">
                        {s.studentId}
                      </td>
                      <td className="py-3.5 px-4 font-semibold text-slate-900 dark:text-white">
                        {s.studentName}
                      </td>
                      <td className="py-3.5 px-4 text-slate-400 font-mono text-xs">
                        {s.email}
                      </td>
                      <td className="py-3.5 px-4">
                        <span className={`px-2 py-0.5 rounded-full text-[10px] font-semibold ${
                          s.status === 'Completed'
                            ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300'
                            : 'bg-blue-100 text-blue-800 dark:bg-blue-950 dark:text-blue-300'
                        }`}>
                          {s.status}
                        </span>
                      </td>
                      <td className="py-3.5 px-4">
                        <input
                          type="number"
                          min="0"
                          max="100"
                          step="0.5"
                          value={currentMarkVal}
                          onChange={(e) => handleMarksChange(s.registrationId, e.target.value)}
                          placeholder="e.g. 88"
                          className={`w-24 px-2.5 py-1.5 rounded-lg border text-sm font-mono font-bold text-center focus:outline-none dark:bg-navy-950 dark:text-white ${
                            gradePreview === 'INVALID'
                              ? 'border-rose-500 bg-rose-50 dark:bg-rose-950/50 text-rose-600'
                              : 'border-slate-200 dark:border-slate-800 focus:ring-2 focus:ring-indigo-500'
                          }`}
                        />
                      </td>
                      <td className="py-3.5 px-4 text-center">
                        <span className={`px-2.5 py-1 text-xs font-mono font-bold rounded-lg ${
                          gradePreview === 'INVALID'
                            ? 'bg-rose-100 text-rose-700'
                            : gradePreview === 'A+' || gradePreview === 'A'
                            ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300'
                            : 'bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300'
                        }`}>
                          {gradePreview}
                        </span>
                      </td>
                      <td className="py-3.5 px-4 text-right">
                        <button
                          onClick={() => handleSaveMarks(s.registrationId, s.studentName)}
                          disabled={savingId === s.registrationId || gradePreview === 'INVALID'}
                          className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl font-semibold text-xs transition-all shadow-sm ${
                            isModified
                              ? 'bg-emerald-600 hover:bg-emerald-700 text-white shadow-emerald-600/30'
                              : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700'
                          } disabled:opacity-50`}
                        >
                          {savingId === s.registrationId ? (
                            <Loader2 className="w-3.5 h-3.5 animate-spin" />
                          ) : (
                            <Save className="w-3.5 h-3.5" />
                          )}
                          <span>{isModified ? "Save & Grade" : "Update"}</span>
                        </button>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};

export default FacultyMarksManagement;
