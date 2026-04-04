import fs from "fs/promises";
import path from "path";
import type { Message } from "../types/index.js";
import { Logger } from "../utils/logger.js";

export interface ConversationSnapshot {
  timestamp: number;
  messageCount: number;
  preview: string;
  filepath: string;
}

export class PersistenceManager {
  private storageDir: string;
  private conversationsDir: string;
  private snapshotsDir: string;

  constructor(storageDir: string = "default_workspace/conversations") {
    this.storageDir = storageDir;
    this.conversationsDir = path.join(storageDir, "conversations");
    this.snapshotsDir = path.join(storageDir, "snapshots");
  }

  async initialize(): Promise<void> {
    try {
      await fs.mkdir(this.conversationsDir, { recursive: true });
      await fs.mkdir(this.snapshotsDir, { recursive: true });
      Logger.success("Persistence directories initialized");
    } catch (error) {
      Logger.error(`Failed to initialize persistence: ${error}`);
      throw error;
    }
  }

  async saveConversation(
    agentName: string,
    messages: Message[]
  ): Promise<string> {
    try {
      const timestamp = Date.now();
      const filename = `${agentName}-${timestamp}.json`;
      const filepath = path.join(this.conversationsDir, filename);

      const data = {
        agentName,
        timestamp,
        messageCount: messages.length,
        messages,
      };

      await fs.writeFile(filepath, JSON.stringify(data, null, 2), "utf-8");
      Logger.debug(`Conversation saved to ${filepath}`);
      return filepath;
    } catch (error) {
      Logger.error(`Failed to save conversation: ${error}`);
      throw error;
    }
  }

  async loadConversation(filepath: string): Promise<Message[]> {
    try {
      const content = await fs.readFile(filepath, "utf-8");
      const data = JSON.parse(content);
      Logger.success(`Loaded ${data.messageCount} messages from ${filepath}`);
      return data.messages;
    } catch (error) {
      Logger.error(`Failed to load conversation: ${error}`);
      throw error;
    }
  }

  async createSnapshot(
    agentName: string,
    messages: Message[],
    metadata: Record<string, any> = {}
  ): Promise<ConversationSnapshot> {
    try {
      const timestamp = Date.now();
      const filename = `${agentName}-snapshot-${timestamp}.json`;
      const filepath = path.join(this.snapshotsDir, filename);

      const preview =
        messages.length > 0 ? messages[messages.length - 1].content.slice(0, 100) : "Empty";

      const snapshot: ConversationSnapshot = {
        timestamp,
        messageCount: messages.length,
        preview,
        filepath,
      };

      const snapshotData = {
        snapshot,
        messages,
        metadata,
        createdAt: new Date().toISOString(),
      };

      await fs.writeFile(
        filepath,
        JSON.stringify(snapshotData, null, 2),
        "utf-8"
      );
      Logger.success(
        `Snapshot created: ${agentName} with ${messages.length} messages`
      );
      return snapshot;
    } catch (error) {
      Logger.error(`Failed to create snapshot: ${error}`);
      throw error;
    }
  }

  async listSnapshots(agentName: string): Promise<ConversationSnapshot[]> {
    try {
      const files = await fs.readdir(this.snapshotsDir);
      const snapshots: ConversationSnapshot[] = [];

      for (const file of files) {
        if (file.startsWith(agentName) && file.endsWith(".json")) {
          const filepath = path.join(this.snapshotsDir, file);
          const content = await fs.readFile(filepath, "utf-8");
          const data = JSON.parse(content);
          snapshots.push(data.snapshot);
        }
      }

      return snapshots.sort((a, b) => b.timestamp - a.timestamp);
    } catch (error) {
      Logger.error(`Failed to list snapshots: ${error}`);
      return [];
    }
  }

  async loadSnapshot(filepath: string): Promise<Message[]> {
    try {
      const content = await fs.readFile(filepath, "utf-8");
      const data = JSON.parse(content);
      Logger.success(`Loaded snapshot with ${data.messages.length} messages`);
      return data.messages;
    } catch (error) {
      Logger.error(`Failed to load snapshot: ${error}`);
      throw error;
    }
  }

  async getRecentConversations(
    agentName: string,
    limit: number = 10
  ): Promise<string[]> {
    try {
      const files = await fs.readdir(this.conversationsDir);
      const agentFiles = files
        .filter((f) => f.startsWith(agentName) && f.endsWith(".json"))
        .map((f) => path.join(this.conversationsDir, f))
        .sort()
        .reverse()
        .slice(0, limit);

      return agentFiles;
    } catch (error) {
      Logger.error(`Failed to get recent conversations: ${error}`);
      return [];
    }
  }
}
