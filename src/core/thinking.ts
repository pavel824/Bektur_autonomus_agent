import { Logger } from "../utils/logger.js";

export interface ThinkingBlock {
  id: string;
  timestamp: number;
  type: "reasoning" | "analysis" | "decision" | "planning" | "correction";
  content: string;
  duration?: number;
  depth?: number; // 1 = high-level, 2 = medium, 3 = deep
}

export interface ThinkingSession {
  sessionId: string;
  startTime: number;
  endTime?: number;
  blocks: ThinkingBlock[];
  enabled: boolean;
}

export class ThinkingEngine {
  private sessions: Map<string, ThinkingSession> = new Map();
  private enabled: boolean = false;
  private blockIdCounter: number = 0;

  constructor(enabled: boolean = false) {
    this.enabled = enabled;
  }

  startSession(sessionId: string): ThinkingSession {
    const session: ThinkingSession = {
      sessionId,
      startTime: Date.now(),
      blocks: [],
      enabled: this.enabled,
    };
    this.sessions.set(sessionId, session);
    return session;
  }

  endSession(sessionId: string): ThinkingSession | undefined {
    const session = this.sessions.get(sessionId);
    if (session) {
      session.endTime = Date.now();
    }
    return session;
  }

  addThought(
    sessionId: string,
    type: ThinkingBlock["type"],
    content: string,
    depth: number = 2
  ): ThinkingBlock | null {
    const session = this.sessions.get(sessionId);
    if (!session || !session.enabled) return null;

    const block: ThinkingBlock = {
      id: `thought-${this.blockIdCounter++}`,
      timestamp: Date.now(),
      type,
      content,
      depth,
    };

    session.blocks.push(block);
    this.displayThought(block);
    return block;
  }

  private displayThought(block: ThinkingBlock): void {
    const icons: Record<ThinkingBlock["type"], string> = {
      reasoning: "🤔",
      analysis: "🔍",
      decision: "✨",
      planning: "📋",
      correction: "🔧",
    };

    const indent = "  ".repeat((block.depth || 1) - 1);
    const icon = icons[block.type];
    const prefix = `${indent}${icon} [${block.type.toUpperCase()}]`;

    Logger.info(`${prefix} ${block.content}`);
  }

  recordChain(sessionId: string, thoughts: Array<{ type: ThinkingBlock["type"]; content: string }>): void {
    const session = this.sessions.get(sessionId);
    if (!session || !session.enabled) return;

    Logger.info("🧠 Thinking Process:");
    thoughts.forEach((thought, index) => {
      this.addThought(sessionId, thought.type, thought.content, (index % 3) + 1);
    });
  }

  getSummary(sessionId: string): string {
    const session = this.sessions.get(sessionId);
    if (!session || session.blocks.length === 0) return "";

    const duration = (session.endTime || Date.now()) - session.startTime;
    const reasoningCount = session.blocks.filter((b) => b.type === "reasoning").length;
    const decisionCount = session.blocks.filter((b) => b.type === "decision").length;

    return `Thinking: ${reasoningCount} reasonings, ${decisionCount} decisions (${duration}ms)`;
  }

  getFullTranscript(sessionId: string): string {
    const session = this.sessions.get(sessionId);
    if (!session) return "";

    return session.blocks
      .map((b) => `[${b.type.toUpperCase()}] ${b.content}`)
      .join("\n");
  }

  clearSession(sessionId: string): void {
    this.sessions.delete(sessionId);
  }

  setEnabled(enabled: boolean): void {
    this.enabled = enabled;
  }

  isEnabled(): boolean {
    return this.enabled;
  }

  getSession(sessionId: string): ThinkingSession | undefined {
    return this.sessions.get(sessionId);
  }

  getAllSessions(): ThinkingSession[] {
    return Array.from(this.sessions.values());
  }
}

// Global instance
export const thinkingEngine = new ThinkingEngine(process.env.SHOW_THINKING === "1");
