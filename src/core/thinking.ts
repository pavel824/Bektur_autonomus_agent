import { Logger } from "../utils/logger.js";
import chalk from "chalk";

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
  private thinkingStartTime: number = 0;

  constructor(enabled: boolean = false) {
    this.enabled = enabled;
  }

  startSession(sessionId: string): ThinkingSession {
    this.thinkingStartTime = Date.now();
    const session: ThinkingSession = {
      sessionId,
      startTime: Date.now(),
      blocks: [],
      enabled: this.enabled,
    };
    this.sessions.set(sessionId, session);
    
    if (this.enabled) {
      this.displaySessionStart();
    }
    
    return session;
  }

  endSession(sessionId: string): ThinkingSession | undefined {
    const session = this.sessions.get(sessionId);
    if (session) {
      session.endTime = Date.now();
      if (this.enabled) {
        this.displaySessionEnd(session);
      }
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
      duration: Date.now() - this.thinkingStartTime,
      depth,
    };

    session.blocks.push(block);
    this.displayThought(block);
    return block;
  }

  private displaySessionStart(): void {
    console.log("");
    console.log(chalk.dim("┌" + "─".repeat(60) + "┐"));
    console.log(chalk.dim("│") + chalk.bold.cyan(" 🧠 THINKING PROCESS") + chalk.dim(" ".repeat(38) + "│"));
    console.log(chalk.dim("└" + "─".repeat(60) + "┘"));
    console.log("");
  }

  private displaySessionEnd(session: ThinkingSession): void {
    const duration = session.endTime! - session.startTime;
    const reasoningCount = session.blocks.filter((b) => b.type === "reasoning").length;
    const analysisCount = session.blocks.filter((b) => b.type === "analysis").length;
    const decisionCount = session.blocks.filter((b) => b.type === "decision").length;
    const planningCount = session.blocks.filter((b) => b.type === "planning").length;
    const correctionCount = session.blocks.filter((b) => b.type === "correction").length;

    console.log("");
    console.log(chalk.dim("┌" + "─".repeat(60) + "┐"));
    console.log(chalk.dim("│") + chalk.bold.green(" ✅ THINKING COMPLETE") + chalk.dim(" ".repeat(36) + "│"));
    console.log(chalk.dim("├" + "─".repeat(60) + "┤"));
    
    const stats = [];
    if (reasoningCount > 0) stats.push(chalk.cyan(`🤔 ${reasoningCount} reasoning`));
    if (analysisCount > 0) stats.push(chalk.blue(`🔍 ${analysisCount} analysis`));
    if (decisionCount > 0) stats.push(chalk.yellow(`✨ ${decisionCount} decisions`));
    if (planningCount > 0) stats.push(chalk.magenta(`📋 ${planningCount} planning`));
    if (correctionCount > 0) stats.push(chalk.red(`🔧 ${correctionCount} corrections`));
    
    if (stats.length > 0) {
      console.log(chalk.dim("│") + " " + stats.join(chalk.dim(" | ")) + " ".repeat(Math.max(0, 58 - stats.join(" | ").length)) + chalk.dim("│"));
    }
    
    const timeStr = `⏱ ${duration}ms`;
    console.log(chalk.dim("│") + " " + chalk.gray(timeStr) + " ".repeat(Math.max(0, 58 - timeStr.length)) + chalk.dim("│"));
    console.log(chalk.dim("└" + "─".repeat(60) + "┘"));
    console.log("");
  }

  private displayThought(block: ThinkingBlock): void {
    const icons: Record<ThinkingBlock["type"], string> = {
      reasoning: "🤔",
      analysis: "🔍",
      decision: "✨",
      planning: "📋",
      correction: "🔧",
    };

    const colors: Record<ThinkingBlock["type"], typeof chalk> = {
      reasoning: chalk.cyan,
      analysis: chalk.blue,
      decision: chalk.yellow,
      planning: chalk.magenta,
      correction: chalk.red,
    };

    const indent = "  ".repeat((block.depth || 1) - 1);
    const icon = icons[block.type];
    const color = colors[block.type];
    const typeLabel = color(`[${block.type.toUpperCase()}]`);
    
    const timeStr = block.duration ? chalk.gray(`+${block.duration}ms`) : "";
    
    // Format content with proper indentation
    const lines = block.content.split("\n");
    const prefix = `${indent}${icon} ${typeLabel} ${timeStr}`;
    
    console.log(chalk.dim("│") + " " + prefix);
    lines.forEach((line) => {
      console.log(chalk.dim("│") + "   " + indent + chalk.gray(line));
    });
    console.log("");
  }

  recordChain(sessionId: string, thoughts: Array<{ type: ThinkingBlock["type"]; content: string }>): void {
    const session = this.sessions.get(sessionId);
    if (!session || !session.enabled) return;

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
