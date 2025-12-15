import React from 'react';

interface StatusBadgeProps {
  status: 'active' | 'completed' | 'processing' | 'disconnected';
}

export const StatusBadge: React.FC<StatusBadgeProps> = ({ status }) => {
  const colors = {
    active: 'bg-green-500/10 text-green-400 border-green-500/20',
    completed: 'bg-blue-500/10 text-blue-400 border-blue-500/20',
    processing: 'bg-yellow-500/10 text-yellow-400 border-yellow-500/20',
    disconnected: 'bg-slate-500/10 text-slate-400 border-slate-500/20',
  };

  const labels = {
    active: 'Live Session',
    completed: 'Session Ended',
    processing: 'Generating Summary...',
    disconnected: 'Ready to Connect',
  };

  return (
    <span className={`px-2.5 py-0.5 rounded-full text-xs font-medium border ${colors[status]} flex items-center gap-1.5`}>
      <span className={`w-1.5 h-1.5 rounded-full ${status === 'active' || status === 'processing' ? 'animate-pulse' : ''} bg-current`}></span>
      {labels[status]}
    </span>
  );
};