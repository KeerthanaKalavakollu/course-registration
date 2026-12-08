import React, { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import { studentsApi, registrationsApi } from '../services/api';
import { 
  Award, 
  GraduationCap, 
  MapPin, 
  Calendar, 
  Building2, 
  BookOpen, 
  CheckCircle2, 
  Loader2, 
  Mail, 
  Phone,
  FileText
} from 'lucide-react';
import AlertBanner from '../components/AlertBanner';

export const StudentAcademicResults = () => {
  const { user, isAdmin, isStudent } = useAuth();
  
  const [studentData, setStudentData] = useState(null);
  const [studentsList, setStudentsList] = useState([]);
  const [targetStudentId, setTargetStudentId] = useState(() => user?.studentId || 25001);
  const [loading, setLoading] = useState(true);
  const [alert, setAlert] = useState(null);

  useEffect(() => {
    if (isAdmin) {
      studentsApi.getAll().then(res => {
        if (res.data.success) setStudentsList(res.data.data);
      }).catch(console.error);
    }
  }, [isAdmin]);

  useEffect(() => {
    const fetchStudentProfile = async () => {
      if (!targetStudentId) return;
      try {
        setLoading(true);
        const res = await studentsApi.getById(targetStudentId);
        if (res.data.success) {
          setStudentData(res.data.data);
        }
      } catch (err) {
        setAlert({ type: 'error', message: err.response?.data?.message || 'Error loading academic transcript.' });
      } finally {
        setLoading(false);
      }
    };

    fetchStudentProfile();
  }, [targetStudentId]);

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 dark:text-white flex items-center gap-2.5">
            <Award className="w-6 h-6 text-purple-600 dark:text-purple-400" />
            <span>Academic Transcript &amp; Results</span>
          </h1>
        </div>

        {/* Admin Switcher */}
        {isAdmin && (
          <div className="flex items-center gap-2 p-2 rounded-xl bg-white dark:bg-navy-900 border border-slate-200 dark:border-slate-800 text-xs">
            <span className="text-slate-500 font-semibold">View Transcript For:</span>
            <select
              value={targetStudentId}
              onChange={(e) => setTargetStudentId(parseInt(e.target.value, 10))}
              className="bg-transparent font-bold text-indigo-600 dark:text-indigo-400 focus:outline-none"
            >
              {studentsList.map((st) => (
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

      {loading ? (
        <div className="py-20 text-center text-slate-400">
          <Loader2 className="w-8 h-8 animate-spin mx-auto mb-2 text-indigo-600" />
          <p className="text-sm">Fetching student record and transcript aggregations...</p>
        </div>
      ) : studentData ? (
        <>
          {/* Student Profile Card with 1NF Composite Address */}
          <div className="p-6 rounded-2xl bg-white dark:bg-navy-900 border border-slate-200 dark:border-slate-800 shadow-sm relative overflow-hidden">
            <div className="flex flex-col md:flex-row md:items-start justify-between gap-6">
              <div className="flex items-start gap-4">
                <div className="w-16 h-16 rounded-2xl bg-gradient-to-tr from-indigo-600 via-indigo-700 to-purple-600 text-white flex items-center justify-center font-bold text-xl shadow-md">
                  {studentData.studentName.split(' ').map(n => n[0]).join('')}
                </div>
                <div>
                  <div className="flex items-center gap-2">
                    <h2 className="text-xl font-bold text-slate-900 dark:text-white">
                      {studentData.studentName}
                    </h2>
                    <span className="px-2 py-0.5 rounded-full text-xs font-semibold bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300">
                      Active Student
                    </span>
                  </div>

                  <div className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1.5 text-xs text-slate-500 dark:text-slate-400">
                    <span className="font-mono font-bold text-indigo-600 dark:text-indigo-400">
                      ID: #{studentData.studentId}
                    </span>
                    <span className="flex items-center gap-1">
                      <Building2 className="w-3.5 h-3.5" />
                      {studentData.department?.departmentName || `Dept #${studentData.departmentId}`}
                    </span>
                    <span className="flex items-center gap-1">
                      <Mail className="w-3.5 h-3.5" />
                      {studentData.email}
                    </span>
                    <span className="flex items-center gap-1">
                      <Phone className="w-3.5 h-3.5" />
                      {studentData.phoneNo}
                    </span>
                  </div>

                  {/* Composite Address */}
                  {studentData.address && (
                    <div className="mt-3 flex items-center gap-1.5 text-xs text-slate-600 dark:text-slate-300">
                      <MapPin className="w-3.5 h-3.5 text-rose-500 shrink-0" />
                      <span className="font-medium">
                        Composite Address (1NF): {studentData.address.street}, {studentData.address.city}, {studentData.address.state} - {studentData.address.pin}
                      </span>
                    </div>
                  )}
                </div>
              </div>

              {/* Summary Performance Metric Block (PL/SQL Function Equivalence) */}
              <div className="p-4 rounded-xl bg-indigo-50/70 dark:bg-indigo-950/40 border border-indigo-100 dark:border-indigo-900/60 min-w-[220px] text-right self-stretch sm:self-auto flex flex-col justify-center">
                <span className="text-[11px] font-bold uppercase tracking-wider text-indigo-600 dark:text-indigo-400">
                  Cumulative Academic Average
                </span>
                <div className="text-3xl font-extrabold text-indigo-900 dark:text-white mt-1">
                  {studentData.academicSummary?.averageMarks !== null
                    ? `${studentData.academicSummary.averageMarks}%`
                    : 'Pending'}
                </div>
                <span className="text-[10px] text-slate-500 dark:text-slate-400 mt-1">
                  PL/SQL Get_Student_Average({studentData.studentId})
                </span>
              </div>
            </div>

            {/* Quick Metrics */}
            <div className="mt-6 pt-6 border-t border-slate-100 dark:border-slate-800 grid grid-cols-2 sm:grid-cols-4 gap-4 text-center">
              <div>
                <span className="text-xs text-slate-400 block">Admission Year</span>
                <span className="text-base font-bold text-slate-900 dark:text-white">{studentData.admissionYear}</span>
              </div>
              <div>
                <span className="text-xs text-slate-400 block">Total Enrolled</span>
                <span className="text-base font-bold text-slate-900 dark:text-white">{studentData.academicSummary?.totalEnrolled || 0} Courses</span>
              </div>
              <div>
                <span className="text-xs text-slate-400 block">Completed &amp; Graded</span>
                <span className="text-base font-bold text-emerald-600 dark:text-emerald-400">{studentData.academicSummary?.completedCourses || 0} Courses</span>
              </div>
              <div>
                <span className="text-xs text-slate-400 block">Total Credits Earned</span>
                <span className="text-base font-bold text-purple-600 dark:text-purple-400">{studentData.academicSummary?.totalCredits || 0} Credits</span>
              </div>
            </div>
          </div>

          {/* Registrations & Grade Table */}
          <div className="bg-white dark:bg-navy-900 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-sm overflow-hidden">
            <div className="p-4 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
              <div>
                <h3 className="font-bold text-slate-900 dark:text-white text-base">Course Registration History &amp; Grades</h3>
                <p className="text-xs text-slate-400">PL/SQL Show_Student_Registrations Procedure Reproduction</p>
              </div>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="bg-slate-50 dark:bg-navy-950 text-slate-500 dark:text-slate-400 uppercase font-semibold text-xs border-b border-slate-200 dark:border-slate-800">
                  <tr>
                    <th className="py-3.5 px-4">Reg ID</th>
                    <th className="py-3.5 px-4">Course Name</th>
                    <th className="py-3.5 px-4 text-center">Credits</th>
                    <th className="py-3.5 px-4">Instructor</th>
                    <th className="py-3.5 px-4">Section / Room</th>
                    <th className="py-3.5 px-4">Semester</th>
                    <th className="py-3.5 px-4">Status</th>
                    <th className="py-3.5 px-4 text-center">Marks</th>
                    <th className="py-3.5 px-4 text-center">Grade</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                  {studentData.registrations?.length === 0 ? (
                    <tr>
                      <td colSpan={9} className="py-12 text-center text-slate-400">
                        No course registrations on record for this student.
                      </td>
                    </tr>
                  ) : (
                    studentData.registrations?.map((r) => (
                      <tr key={r.registrationId} className="hover:bg-slate-50/60 dark:hover:bg-navy-950/60 transition-colors">
                        <td className="py-3.5 px-4 font-mono font-bold text-indigo-600 dark:text-indigo-400">
                          #{r.registrationId}
                        </td>
                        <td className="py-3.5 px-4 font-semibold text-slate-900 dark:text-white">
                          <div>{r.courseName}</div>
                          <span className="text-[11px] font-mono text-slate-400">Course #{r.courseId}</span>
                        </td>
                        <td className="py-3.5 px-4 text-center font-mono font-bold text-xs">
                          {r.credits}
                        </td>
                        <td className="py-3.5 px-4 text-slate-700 dark:text-slate-300 text-xs">
                          {r.facultyName}
                        </td>
                        <td className="py-3.5 px-4 text-xs text-slate-500 dark:text-slate-400">
                          Sec {r.section} • {r.classroom}
                        </td>
                        <td className="py-3.5 px-4 text-xs text-slate-500 dark:text-slate-400">
                          {r.semesterName}
                        </td>
                        <td className="py-3.5 px-4">
                          <span className={`px-2 py-0.5 rounded-full text-[10px] font-semibold ${
                            r.status === 'Completed'
                              ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300'
                              : 'bg-blue-100 text-blue-800 dark:bg-blue-950 dark:text-blue-300'
                          }`}>
                            {r.status}
                          </span>
                        </td>
                        <td className="py-3.5 px-4 text-center font-mono font-bold text-slate-900 dark:text-white">
                          {r.marks !== null ? r.marks : <span className="text-slate-400 font-normal">—</span>}
                        </td>
                        <td className="py-3.5 px-4 text-center">
                          {r.grade ? (
                            <span className="px-2.5 py-1 rounded-lg text-xs font-mono font-bold bg-purple-100 text-purple-800 dark:bg-purple-950 dark:text-purple-300">
                              {r.grade}
                            </span>
                          ) : (
                            <span className="text-slate-400 text-xs">—</span>
                          )}
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </>
      ) : null}
    </div>
  );
};

export default StudentAcademicResults;
