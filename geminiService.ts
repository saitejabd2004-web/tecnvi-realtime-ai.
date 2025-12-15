import { GoogleGenAI, Chat, FunctionDeclaration, Type, Tool, Part } from "@google/genai";
import { MessageRole, SystemStatus } from "../types";

// Mock function to simulate the "fetch_system_status" tool
const getSystemStatus = (): SystemStatus => {
  const cpu = Math.floor(Math.random() * 40) + 10; // Random 10-50%
  const mem = Math.floor(Math.random() * 60) + 20; // Random 20-80%
  return {
    cpu_usage: cpu,
    memory_usage: mem,
    active_connections: Math.floor(Math.random() * 500) + 100,
    status: cpu > 80 ? 'high_load' : 'optimal'
  };
};

const systemStatusTool: FunctionDeclaration = {
  name: 'get_system_status',
  description: 'Get real-time system metrics (CPU, Memory, Connections) of the backend server.',
  parameters: {
    type: Type.OBJECT,
    properties: {},
  },
};

const tools: Tool[] = [
  {
    functionDeclarations: [systemStatusTool],
  },
];

class GeminiService {
  private ai: GoogleGenAI;
  private chat: Chat | null = null;

  constructor() {
    // Note: In a real production app, this key should not be client-side.
    // This frontend simulates the backend logic for the assignment demo.
    this.ai = new GoogleGenAI({ apiKey: process.env.API_KEY || '' });
  }

  public startChat() {
    this.chat = this.ai.chats.create({
      model: "gemini-2.5-flash",
      config: {
        systemInstruction: `You are a helpful AI assistant for the Tecnvi backend system. 
        You are concise and technical. 
        You have access to a tool 'get_system_status' to check server health. 
        If a user asks about server status/health/performance, ALWAYS use the tool.`,
        tools: tools,
      }
    });
  }

  public async sendMessageStream(
    message: string, 
    onChunk: (text: string) => void,
    onToolStart: (name: string) => void,
    onToolResult: (name: string, result: string) => void
  ): Promise<string> {
    if (!this.chat) throw new Error("Chat not initialized");

    let fullResponse = "";
    let functionCallPart: Part | null = null;
    
    // Send message with streaming
    const result = await this.chat.sendMessageStream({ message });

    for await (const chunk of result) {
      const text = chunk.text;
      if (text) {
        fullResponse += text;
        onChunk(text);
      }
      
      // Check for function calls in the stream candidates
      if (chunk.candidates && chunk.candidates.length > 0) {
        const parts = chunk.candidates[0].content?.parts;
        if (parts) {
          for (const part of parts) {
            if (part.functionCall) {
              functionCallPart = part;
            }
          }
        }
      }
    }
    
    // Handle detected function call
    if (functionCallPart && functionCallPart.functionCall) {
       const fc = functionCallPart.functionCall;
       const functionName = fc.name;
       onToolStart(functionName);
       
       let functionResult = {};
       if (functionName === 'get_system_status') {
          functionResult = getSystemStatus();
       }

       const resultStr = JSON.stringify(functionResult);
       onToolResult(functionName, resultStr);

       // Send tool result back to model to get the final text response
       // Pass the function response as a Part in the message
       const toolResponseResult = await this.chat.sendMessageStream({
          message: [{
             functionResponse: {
                name: functionName,
                response: { result: functionResult }
             }
          }]
       });
       
       for await (const toolChunk of toolResponseResult) {
          const toolText = toolChunk.text;
          if (toolText) {
             fullResponse += toolText;
             onChunk(toolText);
          }
       }
    }

    return fullResponse;
  }

  public async generateSessionSummary(conversationLog: { role: string, content: string }[]): Promise<string> {
    const prompt = `
      Analyze the following conversation log from a technical support session.
      Generate a concise JSON summary with the following fields:
      - topic: Main topic of discussion
      - sentiment: User sentiment (Positive/Neutral/Negative)
      - key_points: Array of bullet points
      - resolution: Was the issue resolved? (Yes/No/Pending)

      Conversation Log:
      ${JSON.stringify(conversationLog)}
    `;

    const response = await this.ai.models.generateContent({
       model: "gemini-2.5-flash",
       contents: prompt,
       config: { responseMimeType: 'application/json' }
    });

    return response.text || "{}";
  }
}

export const geminiService = new GeminiService();