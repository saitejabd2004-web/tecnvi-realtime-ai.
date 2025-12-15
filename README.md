# Tecnvi Realtime AI Session

A sophisticated React frontend demonstrating realtime AI session management, streaming, tool calling, and post-session summarization using the Gemini 2.5 Flash API.

## Features

- **Realtime Chat Interface**: Clean, responsive UI built with React and TailwindCSS.
- **Simulated Backend Database**: Visualizes session metadata and event logs in real-time (mocking a Supabase connection).
- **Gemini 2.5 Integration**:
  - **Streaming Responses**: Character-by-character typing effect using `sendMessageStream`.
  - **Tool Calling**: Simulated `get_system_status` tool that the AI uses to fetch server metrics.
  - **Auto-Summarization**: Automatically generates a JSON summary of the session when disconnected.
- **Type-Safe**: Built with TypeScript.

## Prerequisites

- Node.js (v18 or higher)
- A Google Gemini API Key

## Installation

1.  Clone the repository:
    ```bash
    git clone https://github.com/YOUR_USERNAME/tecnvi-realtime-ai.git
    cd tecnvi-realtime-ai
    ```

2.  Install dependencies:
    ```bash
    npm install
    ```

3.  Create a `.env` file in the root directory:
    ```env
    API_KEY=your_gemini_api_key_here
    ```

4.  Start the development server:
    ```bash
    npm run dev
    ```

## Project Structure

- `services/geminiService.ts`: Handles all interactions with `@google/genai` SDK.
- `components/`: Reusable UI components (ChatWindow, DatabaseView, etc.).
- `types.ts`: TypeScript definitions for the simulated database schema.

## License

MIT
