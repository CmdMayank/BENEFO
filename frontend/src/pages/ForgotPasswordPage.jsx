import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import Logo from '../components/common/Logo';
import { Phone, ArrowRight, CheckCircle2, ShieldCheck } from 'lucide-react';

export default function ForgotPasswordPage() {
  const [mobile, setMobile] = useState("");
  const [otpSent, setOtpSent] = useState(false);
  const [otp, setOtp] = useState("");
  const [success, setSuccess] = useState(false);

  const handleSendOtp = (e) => {
    e.preventDefault();
    if (mobile.trim()) {
      setOtpSent(true);
    }
  };

  const handleVerify = (e) => {
    e.preventDefault();
    if (otp.length === 6) {
      setSuccess(true);
    }
  };

  return (
    <div className="min-h-screen bg-[#FAF9FD] flex flex-col justify-center py-12 sm:px-6 lg:px-8 mesh-bg">
      <div className="sm:mx-auto sm:w-full sm:max-w-md text-center">
        <div className="flex justify-center">
          <Logo size="lg" showTagline={true} />
        </div>
        <h2 className="mt-6 text-2xl font-extrabold text-slate-900">
          Reset Password
        </h2>
        <p className="mt-2 text-xs text-slate-600">
          Enter your registered mobile number to receive an OTP verification code
        </p>
      </div>

      <div className="mt-8 sm:mx-auto sm:w-full sm:max-w-md px-4 sm:px-0">
        <div className="bg-white py-8 px-6 shadow-elevated rounded-3xl sm:px-10 border border-purple-100">
          {success ? (
            <div className="text-center py-4 space-y-3">
              <div className="w-12 h-12 bg-emerald-100 text-emerald-600 rounded-full flex items-center justify-center mx-auto">
                <CheckCircle2 className="w-7 h-7" />
              </div>
              <h3 className="text-base font-bold text-slate-900">Password Reset Link Sent</h3>
              <p className="text-xs text-slate-600 leading-relaxed">
                A temporary recovery link and SMS instruction has been sent to your registered number.
              </p>
              <Link
                to="/login"
                className="inline-block mt-4 py-2.5 px-6 rounded-xl text-xs font-bold text-white bg-violet-600 hover:bg-violet-700 shadow-md"
              >
                Return to Login
              </Link>
            </div>
          ) : !otpSent ? (
            <form onSubmit={handleSendOtp} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Registered Mobile Number
                </label>
                <div className="relative">
                  <Phone className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    type="tel"
                    required
                    value={mobile}
                    onChange={(e) => setMobile(e.target.value)}
                    placeholder="+91 98765 43210"
                    className="w-full pl-10 pr-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs sm:text-sm text-slate-800 focus:bg-white focus:outline-none focus:ring-2 focus:ring-purple-400"
                  />
                </div>
              </div>

              <button
                type="submit"
                className="w-full py-3 px-4 rounded-xl text-sm font-bold text-white bg-violet-600 hover:bg-violet-700 shadow-md transition-all flex items-center justify-center gap-2"
              >
                <span>Send Verification OTP</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            </form>
          ) : (
            <form onSubmit={handleVerify} className="space-y-4">
              <div className="p-3 bg-purple-50 rounded-xl border border-purple-100 text-xs text-purple-800">
                OTP sent to {mobile || '+91 98765 43210'}. (Enter demo OTP: <span className="font-bold">123456</span>)
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Enter 6-digit OTP
                </label>
                <input
                  type="text"
                  maxLength={6}
                  required
                  value={otp}
                  onChange={(e) => setOtp(e.target.value)}
                  placeholder="123456"
                  className="w-full px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-center text-lg font-mono tracking-widest text-slate-800 focus:bg-white focus:outline-none focus:ring-2 focus:ring-purple-400"
                />
              </div>

              <button
                type="submit"
                className="w-full py-3 px-4 rounded-xl text-sm font-bold text-white bg-violet-600 hover:bg-violet-700 shadow-md transition-all"
              >
                Verify & Reset
              </button>
            </form>
          )}

          <div className="mt-6 text-center">
            <Link to="/login" className="text-xs font-semibold text-purple-600 hover:text-purple-700">
              Back to Sign In
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
