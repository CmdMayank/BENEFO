import React from 'react';
import { NavLink, Link, useNavigate } from 'react-router-dom';
import Logo from '../common/Logo';
import { useAuth } from '../../context/AuthContext';
import { useProfile } from '../../context/ProfileContext';
import {
  LayoutDashboard,
  Mic,
  Compass,
  UserCheck,
  FolderLock,
  Bell,
  Settings,
  LogOut,
  ChevronRight,
  ShieldCheck
} from 'lucide-react';

export default function Sidebar({ mobile = false }) {
  const { user, logout } = useAuth();
  const { completionScore } = useProfile();
  const navigate = useNavigate();

  const handleLogout = () => {
    logout();
    navigate('/');
  };

  const navItems = [
    { label: 'Citizen Dashboard', path: '/dashboard', icon: LayoutDashboard },
    { label: 'Voice Assistant', path: '/assistant', icon: Mic, highlight: true },
    { label: 'Explore Schemes', path: '/schemes', icon: Compass },
    { label: 'Citizen Profile', path: '/profile', icon: UserCheck },
    { label: 'Document Vault', path: '/documents', icon: FolderLock },
    { label: 'Notifications', path: '/notifications', icon: Bell },
    { label: 'Settings', path: '/settings', icon: Settings },
  ];

  return (
    <aside
      className={
        mobile
          ? 'w-full bg-white flex flex-col justify-between min-h-full select-none'
          : 'w-64 bg-white border-r border-slate-200/80 flex-col justify-between shrink-0 h-screen sticky top-0 hidden lg:flex select-none'
      }
    >
      {/* Top Branding */}
      <div>
        <div className="h-20 px-6 flex items-center border-b border-slate-100">
          <Logo size="md" showTagline={true} />
        </div>

        {/* Navigation List */}
        <nav className="p-4 space-y-1.5">
          {navItems.map((item) => {
            const Icon = item.icon;
            return (
              <NavLink
                key={item.path}
                to={item.path}
                className={({ isActive }) =>
                  `flex items-center justify-between px-3.5 py-2.5 rounded-xl text-sm font-medium transition-all duration-200 ${
                    isActive
                      ? 'bg-purple-50 text-purple-700 font-semibold shadow-sm shadow-purple-100/50'
                      : item.highlight
                      ? 'text-purple-600 hover:bg-purple-50/60 font-medium'
                      : 'text-slate-600 hover:bg-slate-50 hover:text-slate-900'
                  }`
                }
              >
                {({ isActive }) => (
                  <>
                    <div className="flex items-center gap-3">
                      <Icon className={`w-4 h-4 ${isActive ? 'text-purple-700' : item.highlight ? 'text-purple-600' : 'text-slate-400'}`} />
                      <span>{item.label}</span>
                    </div>
                    {item.highlight && (
                      <span className="w-2 h-2 rounded-full bg-violet-600 animate-pulse"></span>
                    )}
                  </>
                )}
              </NavLink>
            );
          })}
        </nav>
      </div>

      {/* Bottom Profile Completion & User Session Card */}
      <div className="p-4 border-t border-slate-100 space-y-3">
        {/* Profile Completion Indicator */}
        <Link
          to="/profile"
          className="block p-3 rounded-xl bg-gradient-to-br from-purple-50/80 to-violet-50/50 border border-purple-100 hover:border-purple-200 transition-all group"
        >
          <div className="flex items-center justify-between mb-1.5">
            <span className="text-xs font-semibold text-purple-900">Profile Readiness</span>
            <span className="text-xs font-bold text-purple-700">{completionScore}%</span>
          </div>
          <div className="w-full bg-purple-200/60 rounded-full h-1.5 overflow-hidden">
            <div
              className="bg-gradient-to-r from-violet-600 to-fuchsia-500 h-1.5 rounded-full transition-all duration-500"
              style={{ width: `${completionScore}%` }}
            ></div>
          </div>
          <p className="text-[11px] text-purple-700/80 mt-1.5 flex items-center justify-between">
            <span>Unlock all scheme checks</span>
            <ChevronRight className="w-3 h-3 group-hover:translate-x-0.5 transition-transform" />
          </p>
        </Link>

        {/* User Card */}
        <div className="flex items-center justify-between p-2 rounded-xl bg-slate-50 border border-slate-100">
          <div className="flex items-center gap-2.5 overflow-hidden">
            <div className="w-8 h-8 rounded-full bg-violet-600 text-white text-xs font-bold flex items-center justify-center shrink-0 shadow-sm">
              {user?.avatar || 'RP'}
            </div>
            <div className="overflow-hidden">
              <p className="text-xs font-semibold text-slate-800 truncate">{user?.fullName || 'Citizen User'}</p>
              <p className="text-[10px] text-slate-500 truncate">{user?.state || 'India'}</p>
            </div>
          </div>
          <button
            onClick={handleLogout}
            title="Log Out"
            className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 transition-colors"
          >
            <LogOut className="w-4 h-4" />
          </button>
        </div>
      </div>
    </aside>
  );
}
