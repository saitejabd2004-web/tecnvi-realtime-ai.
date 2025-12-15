import React, { useState, useCallback } from 'react';
import { v4 as uuidv4 } from 'uuid';
import { geminiService } from './services/geminiService';
import { Message, MessageRole, SessionMetadata, EventLog } from './types';
import { ChatWindow } from './components/ChatWindow';
import { DatabaseView } from './components/DatabaseView';
import { StatusBadge } from './components/StatusBadge';
import { Power, Terminal } from 'lucide-react';

export default function App() {
  // State
  const [messages, setMessages] = useState<Message[]>([]);
  const [inputValue, setInputValue] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [session, setSession] = useState<SessionMetadata | null>(null);
  const [logs, setLogs] = useState<EventLog[]>([]);

  // Helpers
  const addLog = useCallback((type: EventLog['event_type'], details: any) => {
    const newLog: EventLog = {
      id: uuidv4(),
      session_id: session?.session_id || 'pending',
      timestamp: new Date().toISOString(),
      event_type: type,
      details: details
    };
    setLogs(prev => [...prev, newLog]);
  }, [session?.session_id]);

  const handleConnect = () => {
    if (session?.status === 'active') return;

    // 1. Initialize Session
    const newSessionId = uuidv4();
    const newSession: SessionMetadata = {
      session_id: newSessionId,
      user_id: `user_${Math.floor(Math.random() * 1000)}`,
      start_time: new Date().toISOString(),
      status: 'active'
    };
    
    setSession(newSession);
    setLogs([]); // Clear old logs
    setMessages([{
        id: uuidv4(),
        role: MessageRole.SYSTEM,
        content: "Backend Connected. WebSocket Stream Active.",
        timestamp: new Date().toISOString()
    }]);

    // 2. Log Session Start
    const startLog: EventLog = {
      id: uuidv4(),
      session_id: newSessionId,
      timestamp: new Date().toISOString(),
      event_type: 'SESSION_START',
      details: { initial_handshake: 'ACK', protocol: 'wss' }
    };
    setLogs([startLog]);

    // 3. Initialize AI Service
    geminiService.startChat();
  };

  const handleDisconnect = async () => {
    if (!session || session.status !== 'active') return;

    // 1. Update status to Processing
    setSession(prev => prev ? { ...prev, status: 'processing', end_time: new Date().toISOString() } : null);
    
    // 2. Log End
    addLog('SESSION_END', { reason: 'user_disconnect' });

    try {
        // 3. Trigger Post-Session Automation (Simulated Backend Job)
        const simplifiedLog = messages
            .filter(m => m.role !== MessageRole.SYSTEM)
            .map(m => ({ role: m.role, content: m.content }));
            
        const summaryJsonString = await geminiService.generateSessionSummary(simplifiedLog);
        
        const startTime = new Date(session.start_time).getTime();
        const endTime = new Date().getTime();
        const duration = Math.round((endTime - startTime) / 1000);

        // 4. Finalize Session Record
        setSession(prev => prev ? { 
            ...prev, 
            status: 'completed',
            final_summary: summaryJsonString,
            duration_seconds: duration
        } : null);

        addLog('SUMMARY_GENERATED', JSON.parse(summaryJsonString));

    } catch (error) {
        console.error("Summary generation failed", error);
        addLog('SUMMARY_GENERATED', { error: 'Failed to generate summary' });
        setSession(prev => prev ? { ...prev, status: 'completed' } : null);
    }
  };

  const handleSendMessage = async () => {
    if (!inputValue.trim() || !session) return;

    const userText = inputValue;
    setInputValue('');
    setIsLoading(true);

    // 1. Add User Message
    const userMsgId = uuidv4();
    const newUserMsg: Message = {
      id: userMsgId,
      role: MessageRole.USER,
      content: userText,
      timestamp: new Date().toISOString()
    };
    setMessages(prev => [...prev, newUserMsg]);
    addLog('USER_MESSAGE', { content: userText, length: userText.length });

    try {
      // 2. Prepare AI Message Placeholder
      const aiMsgId = uuidv4();
      setMessages(prev => [...prev, {
        id: aiMsgId,
        role: MessageRole.MODEL,
        content: '',
        timestamp: new Date().toISOString(),
        isStreaming: true
      }]);

      // 3. Stream Response
      let accumulatedText = "";
      
      await geminiService.sendMessageStream(
        userText,
        (textChunk) => {
          accumulatedText += textChunk;
          setMessages(prev => prev.map(m => 
            m.id === aiMsgId ? { ...m, content: accumulatedText } : m
          ));
        },
        (toolName) => {
            addLog('TOOL_CALL', { tool: toolName, status: 'executing' });
        },
        (toolName, result) => {
            addLog('TOOL_RESULT', { tool: toolName, result: JSON.parse(result) });
        }
      );

      // 4. Finalize AI Message
      setMessages(prev => prev.map(m => 
        m.id === aiMsgId ? { ...m, isStreaming: false } : m
      ));
      addLog('AI_RESPONSE', { 
        content_preview: accumulatedText.substring(0, 50) + '...', 
        total_tokens_approx: accumulatedText.split(' ').length * 1.3 
      });

    } catch (error) {
      console.error(error);
      setMessages(prev => [...prev, {
          id: uuidv4(),
          role: MessageRole.SYSTEM,
          content: "Error: Failed to communicate with AI Backend.",
          timestamp: new Date().toISOString()
      }]);
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="flex flex-col h-screen bg-slate-950 text-slate-200 overflow-hidden font-inter">
      {/* Top Navigation / Header */}
      <header className="h-14 bg-slate-900 border-b border-slate-800 flex items-center justify-between px-6 shrink-0">
        <div className="flex items-center gap-3">
          <div className="w-8 h-8 bg-gradient-to-br from-purple-600 to-blue-600 rounded-lg flex items-center justify-center shadow-lg shadow-purple-900/20">
             <Terminal className="text-white w-5 h-5" />
          </div>
          <div>
            <h1 className="font-bold text-slate-100 tracking-tight">Tecnvi AI</h1>
            <p className="text-[10px] text-slate-400 font-mono tracking-wide">REALTIME BACKEND SESSION</p>
          </div>
        </div>

        <div className="flex items-center gap-4">
          <StatusBadge status={session ? session.status : 'disconnected'} />
          
          {(!session || session.status === 'completed') ? (
             <button 
                onClick={handleConnect}
                className="flex items-center gap-2 bg-blue-600 hover:bg-blue-500 text-white px-4 py-1.5 rounded-md text-sm font-medium transition-all shadow-lg shadow-blue-900/20"
             >
                <Power className="w-4 h-4" />
                Initialize Session
             </button>
          ) : (
             <button 
                onClick={handleDisconnect}
                disabled={session.status === 'processing'}
                className="flex items-center gap-2 bg-slate-800 hover:bg-red-900/20 hover:text-red-400 border border-slate-700 text-slate-300 px-4 py-1.5 rounded-md text-sm font-medium transition-all"
             >
                <Power className="w-4 h-4" />
                End Session
             </button>
          )}
        </div>
      </header>

      {/* Main Content Grid */}
      <main className="flex-1 grid grid-cols-1 md:grid-cols-12 min-h-0">
        
        {/* Left: Chat Interface */}
        <div className="md:col-span-7 lg:col-span-8 h-full flex flex-col relative">
           <ChatWindow 
              messages={messages} 
              input={inputValue}
              setInput={setInputValue}
              onSend={handleSendMessage}
              isLoading={isLoading}
              isSessionActive={session?.status === 'active'}
           />
           {/* Overlay for inactive state */}
           {!session && (
              <div className="absolute inset-0 bg-slate-950/80 backdrop-blur-[2px] flex flex-col items-center justify-center z-10 text-center p-6">
                  <div className="max-w-md space-y-4">
                      <h3 className="text-xl font-semibold text-white">Ready to Start</h3>
                      <p className="text-slate-400">
                          Initialize a new WebSocket session to demonstrate the Realtime AI Backend features, 
                          including streaming, function calling, and persistent logging.
                      </p>
                      <button 
                        onClick={handleConnect}
                        className="bg-purple-600 hover:bg-purple-500 text-white px-6 py-2 rounded-lg font-medium transition-colors shadow-lg shadow-purple-900/20"
                      >
                        Connect to Backend
                      </button>
                  </div>
              </div>
           )}
        </div>

        {/* Right: Database/State Simulation */}
        <div className="md:col-span-5 lg:col-span-4 h-full border-l border-slate-800 bg-slate-900">
           <DatabaseView sessionMetadata={session} logs={logs} />
        </div>

      </main>
    </div>
  );
}