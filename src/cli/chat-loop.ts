import readline from "readline";
import chalk from "chalk";
import { Logger } from "../utils/logger.js";
import { Agent } from "../core/agent.js";

export class ChatLoop {
  private agent: Agent;
  private rl: readline.Interface;
  private isRunning = false;

  constructor(agent: Agent) {
    this.agent = agent;
    this.rl = readline.createInterface({
      input: process.stdin,
      output: process.stdout,
    });
  }

  private getUserInput(): Promise<string> {
    return new Promise((resolve) => {
      this.rl.question(chalk.cyan("You: "), (input) => {
        resolve(input);
      });
    });
  }

  private displayAgentResponse(response: string): void {
    console.log(chalk.green(`\n${this.agent.getName()}:`), response);
  }

  private handleCommand(input: string): boolean {
    if (input.startsWith("/")) {
      const [command, ...args] = input.slice(1).split(" ");

      switch (command) {
        case "quit":
        case "exit":
        case "q":
          return true;
        case "clear":
          this.agent.clearHistory();
          Logger.success("Conversation cleared");
          return false;
        case "history":
          const state = this.agent.getState();
          console.log("\n" + chalk.blue("=== Conversation History ==="));
          console.log(state.getHistory());
          console.log(chalk.blue("============================\n"));
          return false;
        case "snapshot":
          this.handleSnapshotCommand(args);
          return false;
        case "thinking":
          this.handleThinkingCommand(args);
          return false;
        case "help":
          this.displayHelp();
          return false;
        default:
          Logger.warn(`Unknown command: /${command}`);
          return false;
      }
    }
    return false;
  }

  private handleThinkingCommand(args: string[]): void {
    if (args.length === 0) {
      const enabled = this.agent.isThinkingEnabled();
      Logger.info(`Thinking process is currently ${enabled ? "ENABLED" : "DISABLED"}`);
      return;
    }

    const subcommand = args[0]?.toLowerCase();

    if (subcommand === "on" || subcommand === "enable") {
      this.agent.enableThinking(true);
      Logger.success("✅ Thinking process ENABLED - AI will show its reasoning");
      Logger.info(
        "The agent will display: 💭 reasoning, 🔍 analysis, ✨ decisions, 📋 planning"
      );
    } else if (subcommand === "off" || subcommand === "disable") {
      this.agent.enableThinking(false);
      Logger.success("❌ Thinking process DISABLED - normal mode");
    } else {
      Logger.warn(
        "Usage: /thinking [on|off|enable|disable] - Toggle AI thinking visualization"
      );
    }
  }

  private async handleSnapshotCommand(args: string[]): Promise<void> {
    if (args.length === 0) {
      Logger.warn("Usage: /snapshot [save|list|load <index>]");
      return;
    }

    const subcommand = args[0];

    if (subcommand === "save") {
      await this.agent.createSnapshot();
      Logger.success("Snapshot saved");
    } else if (subcommand === "list") {
      const snapshots = await this.agent.listSnapshots();
      if (snapshots.length === 0) {
        Logger.info("No snapshots found");
      } else {
        console.log(chalk.blue("\n=== Snapshots ==="));
        snapshots.forEach((snap, i) => {
          console.log(
            `${i}. ${new Date(snap.timestamp).toLocaleString()} (${snap.messageCount} messages)`
          );
        });
        console.log(chalk.blue("=================\n"));
      }
    } else if (subcommand === "load") {
      const index = parseInt(args[1], 10);
      const snapshots = await this.agent.listSnapshots();
      if (index >= 0 && index < snapshots.length) {
        await this.agent.loadSnapshot(snapshots[index].filepath);
        Logger.success(`Snapshot ${index} loaded`);
      } else {
        Logger.error("Invalid snapshot index");
      }
    }
  }

  private displayHelp(): void {
    console.log(
      chalk.blue(`
━━ Available Commands ━━
/help              - Show this help message
/clear             - Clear conversation history
/history           - Show conversation history
/snapshot save     - Save current conversation snapshot
/snapshot list     - List all snapshots
/snapshot load <i> - Load snapshot by index
/thinking on       - Enable AI thinking visualization 🧠
/thinking off      - Disable AI thinking visualization
/quit              - Exit the chat
━━━━━━━━━━━━━━━━━━━━━━━`)
    );
  }

  async run(): Promise<void> {
    Logger.section(`Welcome to ${this.agent.getName()}`);
    console.log(chalk.cyan("Type /help for commands. Type /quit to exit.\n"));

    this.isRunning = true;

    while (this.isRunning) {
      try {
        const userInput = await this.getUserInput();

        if (!userInput.trim()) {
          continue;
        }

        // Check for commands
        if (this.handleCommand(userInput)) {
          break;
        }

        // Skip if it was a command
        if (userInput.startsWith("/")) {
          continue;
        }

        try {
          const response = await this.agent.chat(userInput);
          this.displayAgentResponse(response);
        } catch (error) {
          Logger.error(`Error: ${error}`);
        }
      } catch (error) {
        if (error instanceof Error && error.message.includes("readline")) {
          break;
        }
        Logger.error(`Unexpected error: ${error}`);
      }
    }

    Logger.section("Goodbye!");
    this.rl.close();
    this.isRunning = false;
  }
}
