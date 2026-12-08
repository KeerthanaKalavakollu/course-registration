import React from 'react';
import { NavLink } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import {
  LayoutDashboard,
  Building2,
  Users,
  GraduationCap,
  BookOpen,
  CalendarDays,
  Layers,
  ClipboardList,
  Award,
  BarChart3,
  Database,
  CheckSquare,
  FileSpreadsheet
} from 'lucide-react';

export const Sidebar = ({ isOpen, closeMobileSidebar }) => {
  const { role } = useAuth();

  const navItemClass = ({ isActive }) =>
    `flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium transition-all duration-150 ${
      isActive
        ? 'bg-indigo-600 text-white shadow-sm shadow-indigo-600/30'
        : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100 dark:text-slate-400 dark:hover:text-white dark:hover:bg-slate-800/60'
    }`;

  return (
    <>
      {/* Mobile backdrop */}
      {isOpen && (
        <div
          onClick={closeMobileSidebar}
          className="fixed inset-0 z-40 bg-slate-900/50 backdrop-blur-sm lg:hidden"
        />
      )}

      <aside
        className={`fixed top-16 bottom-0 left-0 z-40 w-64 bg-white dark:bg-navy-900 border-r border-slate-200 dark:border-slate-800 transition-transform duration-300 ease-in-out flex flex-col ${
          isOpen ? 'translate-x-0' : '-translate-x-full lg:translate-x-0'
        }`}
      >
        <div className="flex-1 overflow-y-auto px-4 py-5 space-y-6">
          {/* General Navigation */}
          <div>
            <p className="px-3 mb-2 text-[11px] font-bold uppercase tracking-wider text-slate-400 dark:text-slate-500">
              Overview
            </p>
            <div className="space-y-1">
              <NavLink to="/dashboard" onClick={closeMobileSidebar} className={navItemClass}>
                <LayoutDashboard className="w-4 h-4" />
                <span>Dashboard</span>
              </NavLink>
            </div>
          </div>

          {/* Student Operations */}
          {(role === 'STUDENT' || role === 'ADMIN') && (
            <div>
              <p className="px-3 mb-2 text-[11px] font-bold uppercase tracking-wider text-slate-400 dark:text-slate-500">
                Student Portal
              </p>
              <div className="space-y-1">
                <NavLink to="/register-courses" onClick={closeMobileSidebar} className={navItemClass}>
                  <CheckSquare className="w-4 h-4 text-indigo-500" />
                  <span>Course Registration</span>
                </NavLink>

                <NavLink to="/my-grades" onClick={closeMobileSidebar} className={navItemClass}>
                  <Award className="w-4 h-4 text-purple-500" />
                  <span>Academic Transcript</span>
                </NavLink>
              </div>
            </div>
          )}

          {/* Faculty Operations */}
          {(role === 'FACULTY' || role === 'ADMIN') && (
            <div>
              <p className="px-3 mb-2 text-[11px] font-bold uppercase tracking-wider text-slate-400 dark:text-slate-500">
                Faculty Portal
              </p>
              <div className="space-y-1">
                <NavLink to="/faculty-marks" onClick={closeMobileSidebar} className={navItemClass}>
                  <FileSpreadsheet className="w-4 h-4 text-blue-500" />
                  <span>Marks & Grading</span>
                </NavLink>
              </div>
            </div>
          )}

          {/* Administrative Academic Management */}
          {role === 'ADMIN' && (
            <div>
              <p className="px-3 mb-2 text-[11px] font-bold uppercase tracking-wider text-slate-400 dark:text-slate-500">
                Academic Administration
              </p>
              <div className="space-y-1">
                <NavLink to="/departments" onClick={closeMobileSidebar} className={navItemClass}>
                  <Building2 className="w-4 h-4" />
                  <span>Departments</span>
                </NavLink>

                <NavLink to="/faculty" onClick={closeMobileSidebar} className={navItemClass}>
                  <Users className="w-4 h-4" />
                  <span>Faculty</span>
                </NavLink>

                <NavLink to="/students" onClick={closeMobileSidebar} className={navItemClass}>
                  <GraduationCap className="w-4 h-4" />
                  <span>Students</span>
                </NavLink>

                <NavLink to="/courses" onClick={closeMobileSidebar} className={navItemClass}>
                  <BookOpen className="w-4 h-4" />
                  <span>Courses</span>
                </NavLink>

                <NavLink to="/semesters" onClick={closeMobileSidebar} className={navItemClass}>
                  <CalendarDays className="w-4 h-4" />
                  <span>Semesters</span>
                </NavLink>

                <NavLink to="/offerings" onClick={closeMobileSidebar} className={navItemClass}>
                  <Layers className="w-4 h-4" />
                  <span>Course Offerings</span>
                </NavLink>

                <NavLink to="/registrations" onClick={closeMobileSidebar} className={navItemClass}>
                  <ClipboardList className="w-4 h-4" />
                  <span>All Registrations</span>
                </NavLink>
              </div>
            </div>
          )}

          {/* Analytics & Reports */}
          <div>
            <p className="px-3 mb-2 text-[11px] font-bold uppercase tracking-wider text-slate-400 dark:text-slate-500">
              Intelligence
            </p>
            <div className="space-y-1">
              <NavLink to="/reports" onClick={closeMobileSidebar} className={navItemClass}>
                <BarChart3 className="w-4 h-4" />
                <span>Reports & Analytics</span>
              </NavLink>
            </div>
          </div>
        </div>

        {/* Sidebar Footer info */}
        <div className="p-4 border-t border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-navy-950/50">
          <div className="flex items-center gap-2">
            <span className="w-2 h-2 rounded-full bg-emerald-500"></span>
            <span className="text-xs font-medium text-slate-600 dark:text-slate-400">MongoDB 127.0.0.1:27017</span>
          </div>
          <p className="text-[11px] text-slate-400 dark:text-slate-500 mt-0.5">universityDB (DA2 Normalized)</p>
        </div>
      </aside>
    </>
  );
};

export default Sidebar;
