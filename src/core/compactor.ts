import type { Message } from "../types/index.js";
import { Logger } from "../utils/logger.js";

export interface CompactionOptions {
  maxMessages?: number;
  summaryThreshold?: number;
  preserveRecent?: number;
}

export class HistoryCompactor {
  private readonly DEFAULT_MAX_MESSAGES = 100;
  private readonly DEFAULT_SUMMARY_THRESHOLD = 50;
  private readonly DEFAULT_PRESERVE_RECENT = 10;

  async compact(
    messages: Message[],
    options: CompactionOptions = {}
  ): Promise<Message[]> {
    const maxMessages = options.maxMessages || this.DEFAULT_MAX_MESSAGES;
    const summaryThreshold = options.summaryThreshold || this.DEFAULT_SUMMARY_THRESHOLD;
    const preserveRecent = options.preserveRecent || this.DEFAULT_PRESERVE_RECENT;

    if (messages.length <= maxMessages) {
      return messages;
    }

    Logger.info(
      `Compacting ${messages.length} messages down to ${maxMessages}...`
    );

    // Keep system prompt if present
    const systemMessages = messages.filter((m) => m.role === "system");
    const otherMessages = messages.filter((m) => m.role !== "system");

    // Always preserve the most recent messages
    const recentMessages = otherMessages.slice(
      -preserveRecent
    );
    const compactableMessages = otherMessages.slice(
      0,
      otherMessages.length - preserveRecent
    );

    // Create summary of early conversation
    const messagesToCompact = compactableMessages.slice(
      0,
      compactableMessages.length - summaryThreshold
    );

    if (messagesToCompact.length === 0) {
      return [...systemMessages, ...otherMessages];
    }

    const summary = this.summarizeMessages(messagesToCompact);
    const summaryMessage: Message = {
      role: "user",
      content: `[CONVERSATION SUMMARY]\n${summary}\n[END SUMMARY]`,
    };

    const remainingMessages = [
      ...systemMessages,
      summaryMessage,
      ...compactableMessages.slice(-summaryThreshold),
      ...recentMessages,
    ];

    Logger.success(
      `Compaction complete: ${messagesToCompact.length} messages → summary`
    );
    return remainingMessages;
  }

  private summarizeMessages(messages: Message[]): string {
    const userMessages = messages.filter((m) => m.role === "user");
    const assistantMessages = messages.filter((m) => m.role === "assistant");

    const keyTopics = new Set<string>();
    const allText = messages.map((m) => m.content).join(" ");

    // Extract important concepts (simplified)
    const sentences = allText.split(/[.!?]+/).filter((s) => s.trim().length > 0);
    const topSentences = sentences
      .slice(0, Math.min(3, sentences.length))
      .map((s) => s.trim());

    return `
User interactions: ${userMessages.length}
Assistant responses: ${assistantMessages.length}
Key points:
${topSentences.map((s) => `- ${s}`).join("\n")}
    `.trim();
  }

  getMessageTokenEstimate(message: Message): number {
    // Rough estimation: ~4 chars per token
    return Math.ceil(message.content.length / 4);
  }

  getTotalTokens(messages: Message[]): number {
    return messages.reduce((sum, msg) => sum + this.getMessageTokenEstimate(msg), 0);
  }

  getAverageMessageSize(messages: Message[]): number {
    if (messages.length === 0) return 0;
    return this.getTotalTokens(messages) / messages.length;
  }

  async compactByTokenLimit(
    messages: Message[],
    tokenLimit: number = 50000
  ): Promise<Message[]> {
    let totalTokens = this.getTotalTokens(messages);

    if (totalTokens <= tokenLimit) {
      return messages;
    }

    Logger.info(
      `Token limit exceeded: ${totalTokens}/${tokenLimit}. Compacting...`
    );

    const systemMessages = messages.filter((m) => m.role === "system");
    const otherMessages = messages.filter((m) => m.role !== "system");

    // Binary search for the right number of messages to keep
    let left = 1;
    let right = otherMessages.length;
    let result = otherMessages;

    while (left <= right) {
      const mid = Math.floor((left + right) / 2);
      const testMessages = [
        ...systemMessages,
        ...otherMessages.slice(-mid),
      ];
      const testTokens = this.getTotalTokens(testMessages);

      if (testTokens <= tokenLimit) {
        result = testMessages;
        left = mid + 1;
      } else {
        right = mid - 1;
      }
    }

    Logger.success(
      `Compaction complete: ${totalTokens} → ${this.getTotalTokens(result)} tokens`
    );
    return result;
  }
}
