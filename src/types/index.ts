// Type definitions for LLM models and messages

export type MessageRole = "user" | "assistant" | "system";

export interface Message {
  role: MessageRole;
  content: string;
  tool_calls?: ToolCall[];
}

export interface ToolCall {
  id: string;
  type: "function";
  function: {
    name: string;
    arguments: string;
  };
}

export interface ToolResult {
  tool_use_id: string;
  content: string;
}

export interface LLMConfig {
  provider: string;
  model: string;
  apiKey: string;
  apiBase?: string | null;
  temperature: number;
  maxTokens: number;
  enableThinking?: boolean;
}

export interface AgentConfig {
  name: string;
  description: string;
  llm: LLMConfig;
  defaultAgent?: string;
}

export interface SkillDef {
  id: string;
  name: string;
  description: string;
  content: string;
}
