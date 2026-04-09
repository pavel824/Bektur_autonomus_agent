import chalk from "chalk";
import { Logger } from "../utils/logger.js";
import { Agent } from "../core/agent.js";
import { BashTool } from "../tools/index.js";

export class ChatHandlers {
    constructor(private agent: Agent, private bashTool: BashTool | null) { }

    async handleMusic(args: string[]): Promise<void> {
        if (args.length === 0) {
            try {
                const result = await this.agent.getToolManager().executeTool("music", {
                    filePath: "",
                    action: "list",
                });
                console.log(result);
            } catch (error) {
                Logger.error(`Failed to list music: ${error}`);
            }
        } else if (args[0]?.toLowerCase() === "stop") {
            const processId = parseInt(args[1], 10);
            if (isNaN(processId)) {
                Logger.warn("Usage: /music stop <process_id>");
                return;
            }
            try {
                const result = await this.agent.getToolManager().executeTool("music", {
                    filePath: "",
                    action: "stop",
                    processId,
                });
                console.log(result);
            } catch (error) {
                Logger.error(`Failed to stop music: ${error}`);
            }
        } else {
            Logger.warn("Usage: /music [list|stop <id>]");
        }
    }

    handleProcess(args: string[]): void {
        if (!this.bashTool) {
            Logger.warn("Bash tool not available");
            return;
        }

        const subcommand = args[0]?.toLowerCase();

        if (subcommand === "list" || !subcommand) {
            const processes = this.bashTool.getBackgroundProcesses();
            if (processes.length === 0) {
                Logger.info("No background processes running");
            } else {
                console.log(chalk.blue("\n=== Background Processes ==="));
                processes.forEach((p) => {
                    console.log(`  [${p.processId}] PID: ${p.pid} | Runtime: ${p.runtime}`);
                    console.log(`      ${p.command}`);
                });
                console.log(chalk.blue("============================\n"));
            }
        } else if (subcommand === "kill") {
            const processId = parseInt(args[1], 10);
            if (isNaN(processId)) {
                Logger.warn("Usage: /ps kill <process_id>");
                return;
            }
            const result = this.bashTool.killBackgroundProcess(processId);
            Logger.info(result);
        } else {
            Logger.warn("Usage: /ps [list|kill <id>]");
        }
    }

    handleThinking(args: string[]): void {
        if (args.length === 0) {
            const enabled = this.agent.isThinkingEnabled();
            Logger.info(`Thinking process is currently ${enabled ? "ENABLED" : "DISABLED"}`);
            return;
        }

        const subcommand = args[0]?.toLowerCase();

        if (subcommand === "on" || subcommand === "enable") {
            this.agent.enableThinking(true);
            Logger.success("✅ Thinking process ENABLED");
        } else if (subcommand === "off" || subcommand === "disable") {
            this.agent.enableThinking(false);
            Logger.success("❌ Thinking process DISABLED");
        } else {
            Logger.warn("Usage: /thinking [on|off]");
        }
    }

    async handleSnapshot(args: string[]): Promise<void> {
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
                    console.log(`${i}. ${new Date(snap.timestamp).toLocaleString()} (${snap.messageCount} messages)`);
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

    displayHelp(): void {
        console.log(chalk.blue(`
━━ Available Commands ━━
/help              - Show this help message
/clear             - Clear conversation history
/history           - Show conversation history
/snapshot save     - Save current conversation snapshot
/snapshot list     - List all snapshots
/snapshot load <i> - Load snapshot by index
/thinking on       - Enable AI thinking visualization 🧠
/thinking off      - Disable AI thinking visualization
/ps                - List running background processes
/ps kill <id>      - Kill a background process by ID
/music             - List currently playing music
/music stop <id>   - Stop playing music by ID
/quit              - Exit the chat
━━━━━━━━━━━━━━━━━━━━━━━`));
    }
}