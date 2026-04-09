import OpenAI from "openai";
import type { Message, ToolCall } from "../types/index.js";
import { Logger } from "../utils/logger.js";
import { thinkingEngine } from "./thinking.js";

export interface LLMResponse {
  content: string;
  toolCalls: ToolCall[];
  thinking?: string;
}

export class LLMClient {
  private client: OpenAI;
  private model: string;
  private temperature: number;
  private maxTokens: number;
  private provider: string;
  private enableThinking: boolean;

  constructor(
    apiKey: string,
    model: string = "gpt-4",
    temperature: number = 0.2,
    maxTokens: number = 10000,
    apiBase?: string,
    provider?: string,
    enableThinking: boolean = true
  ) {
    this.model = model;
    this.temperature = temperature;
    this.maxTokens = maxTokens;
    this.provider = provider || "openai";
    this.enableThinking = enableThinking;

    const baseURL = apiBase || (provider === "openrouter" 
      ? "https://openrouter.ai/api/v1"
      : "https://api.openai.com/v1");

    Logger.debug(`LLM Provider: ${provider || "openai"}`);
    Logger.debug(`Base URL: ${baseURL}`);
    Logger.debug(`Thinking enabled: ${enableThinking}`);

    this.client = new OpenAI({
      apiKey,
      baseURL,
    });
  }

  async chat(
    messages: Message[],
    tools?: any[]
  ): Promise<LLMResponse> {
    try {
      const requestBody: any = {
        model: this.model,
        messages: messages.map((m) => ({
          role: m.role,
          content: m.content,
        })),
        temperature: this.temperature,
        max_tokens: this.maxTokens,
        tools: tools,
        tool_choice: tools ? "auto" : undefined,
      };

      if (this.enableThinking && this.model.includes("claude")) {
        requestBody.thinking = {
          type: "enabled",
          budget_tokens: Math.min(this.maxTokens * 0.3, 8000),
        };
      }

      if (this.enableThinking && this.model.includes("qwen")) {
        requestBody.extra_body = {
          enable_thinking: true,
        };
      }

      const response = await this.client.chat.completions.create(requestBody);

      let thinking: string | undefined;
      let content = response.choices[0]?.message?.content || "No response";

      // Extract thinking block (Claude)
      if (response.choices[0]?.message && "thinking" in response.choices[0].message) {
        const claudeThinking = (response.choices[0].message as any).thinking;
        if (claudeThinking && typeof claudeThinking === "string" && claudeThinking.length > 0) {
          thinking = claudeThinking;
          Logger.info(`💭 Thinking output received (${claudeThinking.length} chars)`);
          this.displayThinking(claudeThinking);
        }
      }

      // Extract reasoning (Qwen)
      if (this.enableThinking && this.model.includes("qwen") && !thinking) {
        if (content && content.includes("<think>")) {
          const thinkMatch = content.match(/<think>([\s\S]*?)<\/think>/);
          if (thinkMatch && thinkMatch[1]) {
            const extractedThinking = thinkMatch[1].trim();
            if (extractedThinking.length > 0) {
              thinking = extractedThinking;
              content = content.replace(/<think>[\s\S]*?<\/think>/, "").trim();
              Logger.info(`💭 Qwen reasoning extracted (${extractedThinking.length} chars)`);
              this.displayThinking(extractedThinking);
            }
          }
        }
        
        if (!thinking && response.choices[0]?.message) {
          const msg = response.choices[0].message as any;
          if (msg.reasoning && typeof msg.reasoning === "string" && msg.reasoning.length > 0) {
            thinking = msg.reasoning;
            Logger.info(`💭 Qwen reasoning received (${msg.reasoning.length} chars)`);
            this.displayThinking(msg.reasoning);
          }
        }
      }

      // Handle content blocks (Claude)
      if (Array.isArray(response.choices[0]?.message?.content)) {
        const blocks = response.choices[0].message.content;
        content = blocks
          .map((block: any) => "text" in block ? block.text : JSON.stringify(block))
          .join("\n");
      }

      const toolCalls: ToolCall[] = [];
      if (response.choices[0]?.message?.tool_calls) {
        for (const tc of response.choices[0].message.tool_calls) {
          if (tc.type === "function") {
            toolCalls.push({
              id: tc.id,
              type: "function",
              function: {
                name: tc.function.name,
                arguments: tc.function.arguments,
              },
            });
          }
        }
      }

      return { content, toolCalls, thinking };
    } catch (error) {
      Logger.error(`LLM call failed: ${error}`);
      throw error;
    }
  }

  private displayThinking(thinking: string | undefined): void {
    if (!thinking) return;
    
    Logger.thinking("AI Thinking Process:");
    const paragraphs = thinking.split("\n\n").filter((p) => p.trim());
    
    paragraphs.forEach((para, index) => {
      const lines = para.split("\n");
      lines.forEach((line, lineIndex) => {
        const isFirst = index === 0 && lineIndex === 0;
        const prefix = isFirst ? "  💭 " : "     ";
        Logger.thinking(`${prefix}${line.trim()}`);
      });
      if (index < paragraphs.length - 1) {
        Logger.thinking("");
      }
    });
  }

  setThinkingEnabled(enabled: boolean): void {
    this.enableThinking = enabled;
  }

  isThinkingEnabled(): boolean {
    return this.enableThinking;
  }
}
