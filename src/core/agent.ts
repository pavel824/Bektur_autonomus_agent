import type { Message } from "../types/index.js";
import { LLMClient } from "./llm.js";
import { SessionState } from "./session.js";
import { ToolManager } from "../tools/manager.js";
import { PersistenceManager } from "./persistence.js";
import { HistoryCompactor } from "./compactor.js";
import { EventBus, type Event } from "./eventbus.js";
import { Logger } from "../utils/logger.js";

export class Agent {
  private llm: LLMClient;
  private state: SessionState;
  private tools: ToolManager;
  private name: string;
  private persistence: PersistenceManager;
  private compactor: HistoryCompactor;
  private eventBus: EventBus;

  constructor(
    name: string,
    llm: LLMClient,
    tools: ToolManager,
    systemPrompt?: string,
    persistence?: PersistenceManager,
    eventBus?: EventBus
  ) {
    this.name = name;
    this.llm = llm;
    this.state = new SessionState();
    this.tools = tools;
    this.persistence = persistence || new PersistenceManager();
    this.compactor = new HistoryCompactor();
    this.eventBus = eventBus || new EventBus();

    if (systemPrompt) {
      this.state.addMessage({
        role: "system",
        content: systemPrompt,
      });
    }
  }

  async chat(userMessage: string): Promise<string> {
    // Emit event: message received
    await this.eventBus.emit({
      type: "agent:message_received",
      timestamp: Date.now(),
      source: this.name,
      data: { message: userMessage },
    });

    // Add user message to state
    this.state.addMessage({
      role: "user",
      content: userMessage,
    });

    // Get available tools
    const toolSchemas = this.tools.getToolSchemas();

    // Main chat loop with tool calling
    while (true) {
      const messages = this.state.buildMessages();

      // Call LLM
      const { content, toolCalls } = await this.llm.chat(
        messages,
        toolSchemas.length > 0 ? toolSchemas : undefined
      );

      // Add assistant response
      this.state.addMessage({
        role: "assistant",
        content,
        tool_calls: toolCalls,
      });

      // Emit event: response generated
      await this.eventBus.emit({
        type: "agent:response_generated",
        timestamp: Date.now(),
        source: this.name,
        data: { response: content, toolCallCount: toolCalls.length },
      });

      // If no tool calls, we're done
      if (toolCalls.length === 0) {
        // Save conversation after each turn
        await this.saveConversation();
        return content;
      }

      // Execute tool calls
      for (const toolCall of toolCalls) {
        try {
          // Emit event: tool called
          await this.eventBus.emit({
            type: "agent:tool_called",
            timestamp: Date.now(),
            source: this.name,
            data: { toolName: toolCall.function.name },
          });

          const result = await this.tools.executeTool(
            toolCall.function.name,
            JSON.parse(toolCall.function.arguments)
          );

          // Emit event: tool executed
          await this.eventBus.emit({
            type: "agent:tool_executed",
            timestamp: Date.now(),
            source: this.name,
            data: { toolName: toolCall.function.name, success: true },
          });

          // Add tool result to state
          this.state.addMessage({
            role: "user",
            content: `Tool Result: ${result}`,
          });
        } catch (error) {
          // Emit event: error occurred
          await this.eventBus.emit({
            type: "agent:error_occurred",
            timestamp: Date.now(),
            source: this.name,
            data: { toolName: toolCall.function.name, error: String(error) },
          });

          Logger.error(`Tool execution failed: ${error}`);
          this.state.addMessage({
            role: "user",
            content: `Tool Error: ${error}`,
          });
        }
      }
    }
  }

  private async saveConversation(): Promise<void> {
    try {
      const messages = this.state.getMessages();
      
      // Auto-compact if messages exceed threshold
      if (messages.length > 50) {
        const compacted = await this.compactor.compact(messages, {
          maxMessages: 100,
          summaryThreshold: 20,
          preserveRecent: 10,
        });
        
        if (compacted.length < messages.length) {
          this.state.setMessages(compacted);
          Logger.info(`Auto-compacted to ${compacted.length} messages`);
        }
      }

      await this.persistence.saveConversation(this.name, this.state.getMessages());
    } catch (error) {
      Logger.error(`Failed to save conversation: ${error}`);
    }
  }

  async createSnapshot(): Promise<void> {
    try {
      const messages = this.state.getMessages();
      const snapshot = await this.persistence.createSnapshot(this.name, messages, {
        messageCount: messages.length,
        savedAt: new Date().toISOString(),
      });

      // Emit event: snapshot created
      await this.eventBus.emit({
        type: "persistence:snapshot_created",
        timestamp: Date.now(),
        source: this.name,
        data: { snapshotId: snapshot.timestamp, messageCount: messages.length },
      });
    } catch (error) {
      Logger.error(`Failed to create snapshot: ${error}`);
    }
  }

  async loadSnapshot(filepath: string): Promise<void> {
    try {
      const messages = await this.persistence.loadSnapshot(filepath);
      this.state.setMessages(messages);
      Logger.success("Snapshot loaded");
    } catch (error) {
      Logger.error(`Failed to load snapshot: ${error}`);
    }
  }

  async listSnapshots(): Promise<any[]> {
    return await this.persistence.listSnapshots(this.name);
  }

  getEventBus(): EventBus {
    return this.eventBus;
  }

  getName(): string {
    return this.name;
  }

  getState(): SessionState {
    return this.state;
  }

  clearHistory(): void {
    this.state.clear();
  }
}
