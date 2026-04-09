import readline from "readline";
import chalk from "chalk";
import { Logger } from "../utils/logger.js";
import { Agent } from "../core/agent.js";
import { BashTool } from "../tools/index.js";
import { ChatHandlers } from "./chat-functions.js";

export class ChatLoop {
  private agent: Agent;
  private rl: readline.Interface;
  private handlers: ChatHandlers;

  constructor(agent: Agent) {
    this.agent = agent;
    this.rl = readline.createInterface({
      input: process.stdin,
      output: process.stdout,
    });

    const bashTool = agent.getToolManager().getTool("bash") as BashTool | null;
    this.handlers = new ChatHandlers(agent, bashTool);
  }

  async run(): Promise<void> {
    console.log(chalk.cyanBright("__________________________________________"));

    Logger.success(chalk.cyanBright(`Welcome to ${this.agent.getName()}`));
    Logger.info(chalk.cyanBright("Type /help for commands. Type /quit to exit."));
    
    console.log(chalk.cyanBright("__________________________________________"));
    console.log('\n')

    console.log('\n');

    const thinkingStatus = this.agent.isThinkingEnabled();

    const prompt = () => {
      const thinkingStatus = this.agent.isThinkingEnabled();
      this.rl.question(chalk.cyan(`You: `), async (input) => {
        if (!input.trim()) {
          prompt();
          return;
        }

        if (input.startsWith("/")) {
          const shouldExit = await this.handleCommand(input);
          if (shouldExit) {
            Logger.info("Goodbye!");
            this.rl.close();
            return;
          }
          prompt();
          return;
        }

        try {
          const response = await this.agent.chat(input);
          Logger.info(`\n${this.agent.getName()}: ${response}`);
        } catch (error) {
          Logger.error(`Error: ${error}`);
        }

        prompt();
      });
    };

    prompt();
  }

  private async handleCommand(input: string): Promise<boolean> {
    if (!input.startsWith("/")) return false;

    const [command, ...args] = input.slice(1).split(" ");

    switch (command) {
      case "quit":
      case "exit":
      case "q":
        return true;
      case "clear":
        this.agent.clearHistory();
        Logger.success("Conversation cleared");
        break;
      case "history":
        const state = this.agent.getState();
        console.log("\n" + chalk.blue("=== Conversation History ==="));
        console.log(state.getHistory());
        console.log(chalk.blue("============================\n"));
        break;
      case "snapshot":
        await this.handlers.handleSnapshot(args);
        break;
      case "thinking":
        this.handlers.handleThinking(args);
        break;
      case "ps":
        this.handlers.handleProcess(args);
        break;
      case "music":
        await this.handlers.handleMusic(args);
        break;
      case "help":
        this.handlers.displayHelp();
        break;
      default:
        Logger.warn(`Unknown command: /${command}`);
    }

    return false;
  }
}
