import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import {
  GraduationCap,
  Database,
  ShieldCheck,
  BookOpen,
  CheckCircle2,
  ArrowRight,
  Layers,
  Users,
  Award,
  Sparkles
} from 'lucide-react';
import axios from 'axios';

export const LandingPage = () => {
  const { isAuthenticated, user } = useAuth();
  const [dbStatus, setDbStatus] = useState({ online: false, checking: true });

  useEffect(() => {
    const checkDb = async () => {
      try {
        const res = await axios.get('/api/health');
        if (res.data && res.data.status === 'healthy') {
          setDbStatus({ online: true, checking: false, details: res.data });
        }
      } catch (err) {
        setDbStatus({ online: false, checking: false });
      }
    };
    checkDb();
  }, []);

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-navy-950 text-slate-800 dark:text-slate-100 flex flex-col transition-colors duration-200">
      {/* Header */}
      <header className="h-20 border-b border-slate-200/80 dark:border-slate-800/80 bg-white/70 dark:bg-navy-900/70 backdrop-blur-md sticky top-0 z-30">
        <div className="max-w-7xl mx-auto h-full px-4 sm:px-6 lg:px-8 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-tr from-indigo-600 via-indigo-700 to-purple-600 flex items-center justify-center text-white shadow-md shadow-indigo-500/20">
              <GraduationCap className="w-6 h-6" />
            </div>
            <div>
              <span className="font-extrabold text-lg text-slate-900 dark:text-white tracking-tight">University Academic Portal</span>
              <span className="text-xs text-indigo-600 dark:text-indigo-400 block -mt-1 font-semibold">DBMS Mini-Project • Local MongoDB Community Server</span>
            </div>
          </div>

          <div className="flex items-center gap-3">
            {isAuthenticated ? (
              <Link
                to="/dashboard"
                className="inline-flex items-center gap-2 px-4 py-2 text-sm font-semibold rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white shadow-sm shadow-indigo-500/30 transition-all hover:gap-3"
              >
                <span>Dashboard ({user?.role})</span>
                <ArrowRight className="w-4 h-4" />
              </Link>
            ) : (
              <Link
                to="/login"
                className="inline-flex items-center gap-2 px-4 py-2 text-sm font-semibold rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white shadow-sm shadow-indigo-500/30 transition-all hover:gap-3"
              >
                <span>Portal Login</span>
                <ArrowRight className="w-4 h-4" />
              </Link>
            )}
          </div>
        </div>
      </header>

      {/* Hero Section */}
      <section className="relative pt-12 pb-20 overflow-hidden">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center max-w-3xl mx-auto">

            <h1 className="text-4xl sm:text-5xl lg:text-6xl font-extrabold tracking-tight text-slate-900 dark:text-white leading-[1.15]">
              University Course Registration &{' '}
              <span className="text-transparent bg-clip-text bg-gradient-to-r from-indigo-600 via-purple-600 to-indigo-600">
                Academic Management
              </span>
            </h1>

            <div className="mt-8 flex flex-wrap items-center justify-center gap-4">
              <Link
                to="/login"
                className="px-6 py-3 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-semibold text-sm shadow-lg shadow-indigo-600/30 hover:shadow-indigo-600/50 transition-all flex items-center gap-2"
              >
                <span>Launch Portal Login</span>
                <ArrowRight className="w-4 h-4" />
              </Link>
            </div>

            {/* Database status banner */}
            <div className="mt-6 inline-flex items-center gap-2 px-3 py-1 rounded-lg bg-slate-100 dark:bg-navy-900 border border-slate-200 dark:border-slate-800 text-xs text-slate-600 dark:text-slate-400">
              <span className={`w-2 h-2 rounded-full ${dbStatus.online ? 'bg-emerald-500 animate-pulse' : 'bg-rose-500'}`} />
              <span>Status: {dbStatus.online ? 'Local MongoDB Connected (mongodb://127.0.0.1:27017/universityDB)' : 'Connecting to local MongoDB...'}</span>
            </div>
          </div>
        </div>
      </section>

      {/* 3 Role Portals Cards */}
      <section className="py-12 bg-white dark:bg-navy-900/50 border-y border-slate-200 dark:border-slate-800">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-10">
            <h2 className="text-2xl font-bold text-slate-900 dark:text-white">Role-Based Academic Architecture</h2>
            <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">Select a role to test granular permissions and workflows</p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {/* Admin */}
            <div className="p-6 rounded-2xl bg-slate-50 dark:bg-navy-900 border border-slate-200 dark:border-slate-800 shadow-sm hover:shadow-md transition-shadow">
              <div className="w-12 h-12 rounded-xl bg-purple-100 dark:bg-purple-950/60 text-purple-600 dark:text-purple-400 flex items-center justify-center mb-4">
                <ShieldCheck className="w-6 h-6" />
              </div>
              <h3 className="text-lg font-bold text-slate-900 dark:text-white">Administrator Portal</h3>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 leading-relaxed">
                Full CRUD control over departments, faculty appointments, student admissions, course catalog, semesters, offerings, and live reports.
              </p>
              <ul className="mt-4 space-y-1.5 text-xs text-slate-600 dark:text-slate-300">
                <li className="flex items-center gap-2"><CheckCircle2 className="w-3.5 h-3.5 text-purple-500" /> Manage 7 Academic Collections</li>
                <li className="flex items-center gap-2"><CheckCircle2 className="w-3.5 h-3.5 text-purple-500" /> Enrollment Aggregations</li>
                <li className="flex items-center gap-2"><CheckCircle2 className="w-3.5 h-3.5 text-purple-500" /> Referential Integrity Protection</li>
              </ul>
              <div className="mt-6 pt-4 border-t border-slate-200 dark:border-slate-800 flex items-center justify-between text-xs">
                <span className="text-slate-400">admin@univ.edu</span>
                <Link to="/login" state={{ role: 'ADMIN' }} className="font-semibold text-purple-600 dark:text-purple-400 hover:underline">Login &rarr;</Link>
              </div>
            </div>

            {/* Faculty */}
            <div className="p-6 rounded-2xl bg-slate-50 dark:bg-navy-900 border border-slate-200 dark:border-slate-800 shadow-sm hover:shadow-md transition-shadow">
              <div className="w-12 h-12 rounded-xl bg-blue-100 dark:bg-blue-950/60 text-blue-600 dark:text-blue-400 flex items-center justify-center mb-4">
                <BookOpen className="w-6 h-6" />
              </div>
              <h3 className="text-lg font-bold text-slate-900 dark:text-white">Faculty Portal</h3>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 leading-relaxed">
                View assigned course offerings, inspect enrolled student rosters, submit marks with [0–100] range validation, and calculate letter grades.
              </p>
              <ul className="mt-4 space-y-1.5 text-xs text-slate-600 dark:text-slate-300">
                <li className="flex items-center gap-2"><CheckCircle2 className="w-3.5 h-3.5 text-blue-500" /> Assigned Sections & Classroom Schedules</li>
                <li className="flex items-center gap-2"><CheckCircle2 className="w-3.5 h-3.5 text-blue-500" /> Marks Entry & Grade Calculation</li>
                <li className="flex items-center gap-2"><CheckCircle2 className="w-3.5 h-3.5 text-blue-500" /> PL/SQL Trigger Verification (0–100)</li>
              </ul>
              <div className="mt-6 pt-4 border-t border-slate-200 dark:border-slate-800 flex items-center justify-between text-xs">
                <span className="text-slate-400">neha.verma@univ.edu</span>
                <Link to="/login" state={{ role: 'FACULTY' }} className="font-semibold text-blue-600 dark:text-blue-400 hover:underline">Login &rarr;</Link>
              </div>
            </div>

            {/* Student */}
            <div className="p-6 rounded-2xl bg-slate-50 dark:bg-navy-900 border border-slate-200 dark:border-slate-800 shadow-sm hover:shadow-md transition-shadow">
              <div className="w-12 h-12 rounded-xl bg-emerald-100 dark:bg-emerald-950/60 text-emerald-600 dark:text-emerald-400 flex items-center justify-center mb-4">
                <Award className="w-6 h-6" />
              </div>
              <h3 className="text-lg font-bold text-slate-900 dark:text-white">Student Portal</h3>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 leading-relaxed">
                Browse available course offerings, register sections with duplicate enrollment protection (uq_student_offering), and inspect transcripts.
              </p>
              <ul className="mt-4 space-y-1.5 text-xs text-slate-600 dark:text-slate-300">
                <li className="flex items-center gap-2"><CheckCircle2 className="w-3.5 h-3.5 text-emerald-500" /> Interactive Course Registration</li>
                <li className="flex items-center gap-2"><CheckCircle2 className="w-3.5 h-3.5 text-emerald-500" /> Duplicate Enrollment Prevention</li>
                <li className="flex items-center gap-2"><CheckCircle2 className="w-3.5 h-3.5 text-emerald-500" /> Academic Transcript & GPA (85.33)</li>
              </ul>
              <div className="mt-6 pt-4 border-t border-slate-200 dark:border-slate-800 flex items-center justify-between text-xs">
                <span className="text-slate-400">aarav.sharma@univ.edu</span>
                <Link to="/login" state={{ role: 'STUDENT' }} className="font-semibold text-emerald-600 dark:text-emerald-400 hover:underline">Login &rarr;</Link>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="mt-auto py-8 border-t border-slate-200 dark:border-slate-800 bg-white dark:bg-navy-900 text-xs text-slate-500 dark:text-slate-400">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-col sm:flex-row items-center justify-between gap-4">
          <div>
            <span className="font-semibold text-slate-800 dark:text-slate-200">University Course Registration and Academic Management System</span>
            <p className="text-[11px] text-slate-400 mt-0.5">DBMS Mini-Project • Developed by Kalavakollu Keerthana (25BCE5085) &amp; Palak Mitharwal (25BCE1958)</p>
          </div>
          <div className="flex items-center gap-4">
            <Link to="/login" className="hover:text-indigo-600 dark:hover:text-indigo-400">Portal Login</Link>
          </div>
        </div>
      </footer>
    </div>
  );
};

export default LandingPage;
