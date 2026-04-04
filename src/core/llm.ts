import OpenAI from "openai";
import type { Message, ToolCall } from "../types/index.js";
import { Logger } from "../utils/logger.js";

export class LLMClient {
  private client: OpenAI;
  private model: string;
  private temperature: number;
  private maxTokens: number;

  constructor(
    apiKey: string,
    model: string = "gpt-4",
    temperature: number = 0.7,
    maxTokens: number = 2048,
    apiBase?: string,
    provider?: string
  ) {
    this.model = model;
    this.temperature = temperature;
    this.maxTokens = maxTokens;

    // Default to OpenRouter if not specified
    const baseURL = apiBase || (provider === "openrouter" 
      ? "https://openrouter.ai/api/v1"
      : "https://api.openai.com/v1");

    Logger.debug(`LLM Provider: ${provider || "openai"}`);
    Logger.debug(`Base URL: ${baseURL}`);

    this.client = new OpenAI({
      apiKey,
      baseURL,
    });
  }

  async chat(
    messages: Message[],
    tools?: any[]
  ): Promise<{ content: string; toolCalls: ToolCall[] }> {
    try {
      const response = await this.client.chat.completions.create({
        model: this.model,
        messages: messages.map((m) => ({
          role: m.role,
          content: m.content,
        })),
        temperature: this.temperature,
        max_tokens: this.maxTokens,
        tools: tools,
        tool_choice: tools ? "auto" : undefined,
      });

      const content =
        response.choices[0]?.message?.content || "No response";
      const toolCalls: ToolCall[] = [];

      // Extract tool calls from response if present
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

      return { content, toolCalls };
    } catch (error) {
      Logger.error(`LLM call failed: ${error}`);
      throw error;
    }
  }
}
