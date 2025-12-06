import React, { useEffect } from 'react';

export type NotificationType = 'success' | 'error' | 'warning' | 'info';

interface NotificationProps {
  message: string;
  type: NotificationType;
  isVisible: boolean;
  onClose: () => void;
}

export const Notification: React.FC<NotificationProps> = ({ message, type, isVisible, onClose }) => {
  useEffect(() => {
    if (isVisible) {
      const timer = setTimeout(() => {
        onClose();
      }, 6000); // Auto dismiss after 6 seconds
      return () => clearTimeout(timer);
    }
  }, [isVisible, onClose]);

  if (!isVisible) return null;

  const bgColors = {
    success: 'bg-emerald-900/90 border-emerald-500/50',
    error: 'bg-rose-900/90 border-rose-500/50',
    warning: 'bg-amber-900/90 border-amber-500/50',
    info: 'bg-slate-800/90 border-slate-600/50'
  };

  const textColors = {
    success: 'text-emerald-200',
    error: 'text-rose-200',
    warning: 'text-amber-200',
    info: 'text-slate-200'
  };

  return (
    <div className={`fixed top-20 right-4 md:right-8 z-[60] flex items-start gap-4 p-4 rounded-xl border shadow-2xl backdrop-blur-md max-w-md w-full transition-all duration-300 transform ${isVisible ? 'translate-x-0 opacity-100' : 'translate-x-10 opacity-0'} ${bgColors[type]}`}>
      <div className="shrink-0 mt-1">
        {type === 'warning' && (
          <svg className="w-6 h-6 text-amber-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
          </svg>
        )}
        {type === 'success' && (
           <svg className="w-6 h-6 text-emerald-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
             <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
           </svg>
        )}
        {type === 'error' && (
           <svg className="w-6 h-6 text-rose-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
             <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
           </svg>
        )}
        {type === 'info' && (
           <svg className="w-6 h-6 text-blue-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
             <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
           </svg>
        )}
      </div>
      <div className="flex-1">
        <h4 className={`text-sm font-bold ${textColors[type]} mb-1 uppercase tracking-wide`}>
            {type === 'warning' ? 'Anomaly Detected' : type === 'success' ? 'Success' : type === 'error' ? 'System Error' : 'Update'}
        </h4>
        <p className={`text-sm opacity-90 leading-relaxed ${textColors[type]}`}>{message}</p>
      </div>
      <button onClick={onClose} className={`shrink-0 p-1.5 hover:bg-black/20 rounded-lg transition-colors ${textColors[type]}`}>
        <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
        </svg>
      </button>
    </div>
  );
};