import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import Logo from '../components/common/Logo';
import { useAuth } from '../context/AuthContext';
import { ArrowRight, Lock, Mail, Sparkles, AlertCircle } from 'lucide-react';

export default function LoginPage() {
  const { login, loginAsDemo, loading, error, clearError, isMockMode } = useAuth();
  const [emailOrPhone, setEmailOrPhone] = useState(
    isMockMode ? 'ramesh.patel.farmer@gmail.com' : ''
  );
  const [password, setPassword] = useState(isMockMode ? 'password123' : '');
  const [localError, setLocalError] = useState(null);
  const navigate = useNavigate();

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLocalError(null);
    clearError?.();
    const res = await login(emailOrPhone, password);
    if (res?.ok) {
      navigate('/dashboard');
    } else if (res?.error) {
      setLocalError(res.error);
    }
  };

  const handleDemoLogin = () => {
    const res = loginAsDemo();
    if (res?.ok) {
      navigate('/dashboard');
    }
  };

  const displayError = localError || error;

  return (
    <div className="min-h-screen bg-[#FAF9FD] flex flex-col justify-center py-12 sm:px-6 lg:px-8 mesh-bg">
      <div className="sm:mx-auto sm:w-full sm:max-w-md text-center">
        <div className="flex justify-center">
          <Logo size="lg" showTagline={true} />
        </div>
        <h2 className="mt-6 text-2xl font-extrabold text-slate-900">
          Sign In to Your Citizen Portal
        </h2>
        <p className="mt-2 text-xs text-slate-600">
          Access your personalized scheme eligibility and voice assistance
        </p>
      </div>

      <div className="mt-8 sm:mx-auto sm:w-full sm:max-w-md px-4 sm:px-0">
        <div className="bg-white py-8 px-6 shadow-elevated rounded-3xl sm:px-10 border border-purple-100">
          {isMockMode && (
            <>
              <div className="mb-6 p-4 rounded-2xl bg-gradient-to-br from-purple-50 to-violet-50 border border-purple-200/80">
                <div className="flex items-center gap-2 mb-1.5">
                  <Sparkles className="w-4 h-4 text-purple-600 animate-pulse" />
                  <span className="text-xs font-bold text-purple-900">
                    Demo Mode Quick Access
                  </span>
                </div>
                <p className="text-[11px] text-purple-700 leading-relaxed mb-3">
                  Running with demo fixtures (`VITE_USE_MOCK_DATA=true`). Sign in instantly as Ramesh Patel (Farmer, Gorakhpur UP).
                </p>
                <button
                  type="button"
                  onClick={handleDemoLogin}
                  className="w-full py-2 px-3 text-xs font-bold text-white bg-violet-600 hover:bg-violet-700 rounded-xl shadow-sm transition-all flex items-center justify-center gap-1.5"
                >
                  <span>Continue as Demo Citizen (Ramesh Patel)</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
              </div>

              <div className="relative mb-6">
                <div className="absolute inset-0 flex items-center">
                  <div className="w-full border-t border-slate-200"></div>
                </div>
                <div className="relative flex justify-center text-xs uppercase">
                  <span className="bg-white px-2 text-slate-400 font-semibold">
                    Or sign in with credentials
                  </span>
                </div>
              </div>
            </>
          )}

          {displayError && (
            <div
              role="alert"
              className="mb-4 p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-800 text-xs flex items-start gap-2"
            >
              <AlertCircle className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
              <span>{displayError}</span>
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Email or Mobile Number
              </label>
              <div className="relative">
                <Mail className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  required
                  value={emailOrPhone}
                  onChange={(e) => setEmailOrPhone(e.target.value)}
                  placeholder="citizen@example.com or +91 98765 43210"
                  className="w-full pl-10 pr-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs sm:text-sm text-slate-800 focus:bg-white focus:outline-none focus:ring-2 focus:ring-purple-400"
                />
              </div>
            </div>

            <div>
              <div className="flex items-center justify-between mb-1">
                <label className="block text-xs font-semibold text-slate-700">
                  Password
                </label>
                <Link
                  to="/forgot-password"
                  className="text-xs font-medium text-purple-600 hover:text-purple-800"
                >
                  Forgot password?
                </Link>
              </div>
              <div className="relative">
                <Lock className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="password"
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                  className="w-full pl-10 pr-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs sm:text-sm text-slate-800 focus:bg-white focus:outline-none focus:ring-2 focus:ring-purple-400"
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full mt-2 py-3 px-4 rounded-xl text-sm font-bold text-white bg-gradient-to-r from-violet-600 to-purple-600 hover:from-violet-700 hover:to-purple-700 disabled:opacity-60 shadow-md shadow-purple-500/20 transition-all flex items-center justify-center gap-2"
            >
              <span>{loading ? 'Signing In...' : 'Sign In to BENEFO'}</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </form>

          <div className="mt-6 text-center">
            <p className="text-xs text-slate-600">
              New to BENEFO?{' '}
              <Link
                to="/register"
                className="font-semibold text-purple-600 hover:text-purple-700"
              >
                Create a Free Citizen Account
              </Link>
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
