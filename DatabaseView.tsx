import React, { useRef, useEffect } from 'react';
import { SessionMetadata, EventLog } from '../types';
import { Database, Table, Clock, Activity, FileJson } from 'lucide-react';

interface DatabaseViewProps {
  sessionMetadata: SessionMetadata | null;
  logs: EventLog[];
}

export const DatabaseView: React.FC<DatabaseViewProps> = ({ sessionMetadata, logs }) => {
  const scrollRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [logs]);

  return (
    <div className="flex flex-col h-full bg-slate-900 border-l border-slate-800">
      {/* Header */}
      <div className="p-4 border-b border-slate-800 flex items-center gap-2 bg-slate-900/50 backdrop-blur-sm">
        <Database className="w-4 h-4 text-purple-400" />
        <h2 className="text-sm font-semibold text-slate-200">Simulated Supabase State</h2>
      </div>

      <div className="flex-1 overflow-y-auto p-4 space-y-6 custom-scrollbar">
        {/* Table 1: Session Metadata */}
        <div className="space-y-2">
          <div className="flex items-center gap-2 text-xs font-medium text-slate-400 uppercase tracking-wider">
            <Table className="w-3 h-3" />
            <span>Table: sessions_metadata</span>
          </div>
          <div className="bg-slate-950 rounded-lg border border-slate-800 p-3 overflow-hidden">
            {sessionMetadata ? (
              <div className="grid grid-cols-2 gap-x-4 gap-y-2 text-xs">
                <div className="text-slate-500">session_id</div>
                <div className="text-purple-300 font-mono truncate">{sessionMetadata.session_id}</div>
                
                <div className="text-slate-500">user_id</div>
                <div className="text-slate-300 font-mono truncate">{sessionMetadata.user_id}</div>
                
                <div className="text-slate-500">start_time</div>
                <div className="text-slate-300">{new Date(sessionMetadata.start_time).toLocaleTimeString()}</div>
                
                <div className="text-slate-500">status</div>
                <div className={`${
                    sessionMetadata.status === 'active' ? 'text-green-400' : 
                    sessionMetadata.status === 'processing' ? 'text-yellow-400' : 'text-blue-400'
                }`}>
                  {sessionMetadata.status.toUpperCase()}
                </div>

                {sessionMetadata.end_time && (
                  <>
                    <div className="text-slate-500">end_time</div>
                    <div className="text-slate-300">{new Date(sessionMetadata.end_time).toLocaleTimeString()}</div>
                  </>
                )}
                
                {sessionMetadata.duration_seconds !== undefined && (
                  <>
                    <div className="text-slate-500">duration</div>
                    <div className="text-slate-300">{sessionMetadata.duration_seconds}s</div>
                  </>
                )}

                {sessionMetadata.final_summary && (
                   <>
                    <div className="text-slate-500 col-span-2 mt-2 pt-2 border-t border-slate-800">final_summary (JSON)</div>
                    <div className="col-span-2 p-2 bg-slate-900/50 rounded border border-slate-800/50">
                        <pre className="text-[10px] text-emerald-400 whitespace-pre-wrap font-mono">
                            {sessionMetadata.final_summary}
                        </pre>
                    </div>
                   </>
                )}
              </div>
            ) : (
              <div className="text-slate-600 text-xs italic py-2 text-center">No active session record</div>
            )}
          </div>
        </div>

        {/* Table 2: Detailed Event Logs */}
        <div className="space-y-2 flex-1 flex flex-col min-h-0">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2 text-xs font-medium text-slate-400 uppercase tracking-wider">
              <Activity className="w-3 h-3" />
              <span>Table: event_logs</span>
            </div>
            <span className="text-[10px] bg-slate-800 text-slate-400 px-1.5 py-0.5 rounded-full">
              {logs.length} records
            </span>
          </div>
          
          <div 
            ref={scrollRef}
            className="bg-slate-950 rounded-lg border border-slate-800 flex-1 overflow-y-auto max-h-[400px]"
          >
            <table className="w-full text-left border-collapse">
              <thead className="bg-slate-900/50 sticky top-0 backdrop-blur-sm z-10">
                <tr>
                  <th className="p-2 text-[10px] text-slate-500 font-medium border-b border-slate-800 w-20">Time</th>
                  <th className="p-2 text-[10px] text-slate-500 font-medium border-b border-slate-800 w-24">Type</th>
                  <th className="p-2 text-[10px] text-slate-500 font-medium border-b border-slate-800">Details (JSON)</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/50">
                {logs.map((log) => (
                  <tr key={log.id} className="hover:bg-slate-900/30 transition-colors">
                    <td className="p-2 text-[10px] text-slate-500 font-mono whitespace-nowrap align-top">
                      {new Date(log.timestamp).toLocaleTimeString([], { hour12: false, hour: '2-digit', minute:'2-digit', second:'2-digit' })}
                    </td>
                    <td className="p-2 align-top">
                      <span className={`text-[9px] px-1.5 py-0.5 rounded border ${
                        log.event_type === 'USER_MESSAGE' ? 'bg-blue-500/10 text-blue-400 border-blue-500/20' :
                        log.event_type === 'AI_RESPONSE' ? 'bg-purple-500/10 text-purple-400 border-purple-500/20' :
                        log.event_type.includes('TOOL') ? 'bg-orange-500/10 text-orange-400 border-orange-500/20' :
                        'bg-slate-700/30 text-slate-400 border-slate-700'
                      }`}>
                        {log.event_type}
                      </span>
                    </td>
                    <td className="p-2 text-[10px] text-slate-400 font-mono break-all align-top">
                        {JSON.stringify(log.details).substring(0, 100)}
                        {JSON.stringify(log.details).length > 100 && '...'}
                    </td>
                  </tr>
                ))}
                {logs.length === 0 && (
                   <tr>
                       <td colSpan={3} className="p-8 text-center text-xs text-slate-600 italic">
                           Waiting for events...
                       </td>
                   </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
};