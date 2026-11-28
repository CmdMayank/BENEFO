import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { mockNotifications } from '../data/mockNotifications';
import {
  Bell,
  CheckCircle2,
  AlertCircle,
  FileText,
  Sparkles,
  ArrowRight,
  Check
} from 'lucide-react';

export default function NotificationsPage() {
  const [notifications, setNotifications] = useState(mockNotifications);

  const markAllAsRead = () => {
    setNotifications(prev => prev.map(n => ({ ...n, read: true })));
  };

  const getIcon = (type) => {
    switch (type) {
      case 'credit': return <Sparkles className="w-4 h-4 text-emerald-600" />;
      case 'warning': return <AlertCircle className="w-4 h-4 text-amber-600" />;
      case 'scheme': return <Bell className="w-4 h-4 text-purple-600" />;
      case 'verified': return <CheckCircle2 className="w-4 h-4 text-sky-600" />;
      default: return <Bell className="w-4 h-4 text-slate-400" />;
    }
  };

  return (
    <div className="max-w-4xl mx-auto space-y-6 pb-12">
      <div className="flex items-center justify-between p-6 rounded-3xl bg-white border border-slate-200/80 shadow-soft">
        <div>
          <h1 className="text-2xl font-extrabold text-slate-900">Notifications & Alerts</h1>
          <p className="text-xs text-slate-500 mt-1">
            Real-time updates regarding scheme changes, benefit disbursements, and document expiry.
          </p>
        </div>

        <button
          onClick={markAllAsRead}
          className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl text-xs font-semibold bg-slate-100 hover:bg-slate-200 text-slate-700 transition-colors"
        >
          <Check className="w-3.5 h-3.5" />
          <span>Mark All Read</span>
        </button>
      </div>

      <div className="space-y-3">
        {notifications.map((n) => (
          <div
            key={n.id}
            className={`p-5 rounded-2xl border transition-all flex items-start justify-between gap-4 ${
              !n.read
                ? 'bg-purple-50/40 border-purple-200/80 shadow-soft'
                : 'bg-white border-slate-200/80'
            }`}
          >
            <div className="flex items-start gap-3.5">
              <div className="w-10 h-10 rounded-xl bg-white shadow-xs border border-slate-100 flex items-center justify-center shrink-0 mt-0.5">
                {getIcon(n.type)}
              </div>
              <div>
                <div className="flex items-center gap-2">
                  <h4 className="text-sm font-bold text-slate-900">{n.title}</h4>
                  {!n.read && (
                    <span className="w-2 h-2 rounded-full bg-violet-600"></span>
                  )}
                </div>
                <p className="text-xs text-slate-600 mt-1 leading-relaxed">{n.description}</p>
                <span className="text-[10px] text-slate-400 mt-2 block">{n.time} • {n.date}</span>
              </div>
            </div>

            {n.schemeId && (
              <Link
                to={`/schemes/${n.schemeId}`}
                className="shrink-0 p-2 rounded-xl text-purple-700 hover:bg-purple-100/60"
                title="View Scheme"
              >
                <ArrowRight className="w-4 h-4" />
              </Link>
            )}
            {n.documentId && (
              <Link
                to="/documents"
                className="shrink-0 p-2 rounded-xl text-purple-700 hover:bg-purple-100/60"
                title="Manage Document"
              >
                <ArrowRight className="w-4 h-4" />
              </Link>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}
