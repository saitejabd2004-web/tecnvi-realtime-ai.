export enum MessageRole {
  USER = 'user',
  MODEL = 'model',
  SYSTEM = 'system'
}

export interface Message {
  id: string;
  role: MessageRole;
  content: string;
  timestamp: string;
  isStreaming?: boolean;
}

// Assignment Requirement: "Session Metadata" schema simulation
export interface SessionMetadata {
  session_id: string;
  user_id: string;
  start_time: string;
  end_time?: string;
  duration_seconds?: number;
  final_summary?: string;
  status: 'active' | 'completed' | 'processing';
}

// Assignment Requirement: "Detailed Event Log" schema simulation
export interface EventLog {
  id: string;
  session_id: string;
  timestamp: string;
  event_type: 'USER_MESSAGE' | 'AI_RESPONSE' | 'TOOL_CALL' | 'TOOL_RESULT' | 'SESSION_START' | 'SESSION_END' | 'SUMMARY_GENERATED';
  details: any;
}

export interface SystemStatus {
  cpu_usage: number;
  memory_usage: number;
  active_connections: number;
  status: 'optimal' | 'high_load' | 'critical';
}