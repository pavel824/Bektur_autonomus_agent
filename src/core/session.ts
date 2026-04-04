import type { Message, ToolCall } from "../types/index.js";
import { Logger } from "../utils/logger.js";

export class SessionState {
  private messages: Message[] = [];
  private conversationHistory: string[] = [];

  addMessage(message: Message): void {
    this.messages.push(message);
    this.conversationHistory.push(
      `[${message.role.toUpperCase()}] ${message.content}`
    );
  }

  setMessages(messages: Message[]): void {
    this.messages = messages;
    this.conversationHistory = messages.map(
      (m) => `[${m.role.toUpperCase()}] ${m.content}`
    );
  }

  getMessages(): Message[] {
    return this.messages;
  }

  buildMessages(): Message[] {
    return this.messages;
  }

  getHistory(): string {
    return this.conversationHistory.join("\n");
  }

  clear(): void {
    this.messages = [];
    this.conversationHistory = [];
    Logger.success("Conversation history cleared");
  }

  getLastMessage(): Message | undefined {
    return this.messages[this.messages.length - 1];
  }

  getMessageCount(): number {
    return this.messages.length;
  }
}
