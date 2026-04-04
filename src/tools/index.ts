import fs from "fs/promises";
import path from "path";
import os from "os";
import { execSync, spawn } from "child_process";
import { BaseTool } from "./base.js";
import { Logger } from "../utils/logger.js";

export class ReadTool extends BaseTool {
  name = "read";
  description = "Read file or directory contents";
  parameters = {
    type: "object" as const,
    properties: {
      path: {
        type: "string",
        description: "Path to file or directory",
      },
    },
    required: ["path"],
  };

  async execute(args: Record<string, any>): Promise<string> {
    let { path: filePath } = args;

    if (!filePath) {
      throw new Error("Path is required");
    }

    // Expand ~ to home directory
    if (filePath.startsWith("~")) {
      filePath = filePath.replace("~", os.homedir());
    }

    try {
      const stats = await fs.stat(filePath);

      if (stats.isDirectory()) {
        const files = await fs.readdir(filePath);
        return JSON.stringify(files, null, 2);
      } else {
        const content = await fs.readFile(filePath, "utf-8");
        return content;
      }
    } catch (error) {
      throw new Error(`Failed to read ${filePath}: ${error}`);
    }
  }
}

export class WriteTool extends BaseTool {
  name = "write";
  description = "Write content to a file";
  parameters = {
    type: "object" as const,
    properties: {
      path: {
        type: "string",
        description: "Path to file",
      },
      content: {
        type: "string",
        description: "Content to write",
      },
    },
    required: ["path", "content"],
  };

  async execute(args: Record<string, any>): Promise<string> {
    let { path: filePath, content } = args;

    if (!filePath || content === undefined) {
      throw new Error("Path and content are required");
    }

    // Expand ~ to home directory
    if (filePath.startsWith("~")) {
      filePath = filePath.replace("~", os.homedir());
    }

    try {
      const dir = path.dirname(filePath);
      await fs.mkdir(dir, { recursive: true });
      await fs.writeFile(filePath, content, "utf-8");
      return `File written successfully to ${filePath}`;
    } catch (error) {
      throw new Error(`Failed to write to ${filePath}: ${error}`);
    }
  }
}

export class BashTool extends BaseTool {
  name = "bash";
  description = "Execute bash command (synchronously or in background)";
  parameters = {
    type: "object" as const,
    properties: {
      command: {
        type: "string",
        description: "Bash command to execute",
      },
      background: {
        type: "boolean",
        description: "Run in background without waiting for completion (useful for services, music players, etc)",
      },
      timeout: {
        type: "number",
        description: "Timeout in seconds for command execution (default: 30 for sync, unlimited for background)",
      },
    },
    required: ["command"],
  };

  private backgroundProcesses: Map<number, { command: string; pid: number; startTime: number }> =
    new Map();
  private processIdCounter = 1;

  async execute(args: Record<string, any>): Promise<string> {
    const { command, background, timeout } = args;

    if (!command) {
      throw new Error("Command is required");
    }

    // If background mode requested, run asynchronously
    if (background === true) {
      return this.executeBackground(command);
    }

    // Otherwise, run synchronously with timeout
    return this.executeSync(command, timeout || 30);
  }

  private executeSync(command: string, timeoutSeconds: number): string {
    try {
      const output = execSync(command, {
        encoding: "utf-8",
        maxBuffer: 10 * 1024 * 1024,
        timeout: timeoutSeconds * 1000,
        stdio: ["pipe", "pipe", "pipe"],
      });
      
      return output || "Command executed successfully";
    } catch (error: any) {
      if (error.killed) {
        throw new Error(`Command timed out after ${timeoutSeconds} seconds`);
      }
      // Return stderr if available, otherwise the error message
      const stderr = error.stderr ? error.stderr.toString() : String(error);
      throw new Error(`Command failed: ${stderr}`);
    }
  }

  private executeBackground(command: string): string {
    try {
      // Run command in background shell
      const child = spawn("bash", ["-c", command], {
        detached: true,
        stdio: "ignore",
      });

      const pid = child.pid || 0;
      const processId = this.processIdCounter++;

      // Store process info
      this.backgroundProcesses.set(processId, {
        command,
        pid,
        startTime: Date.now(),
      });

      // Unref so parent doesn't wait
      child.unref();

      return `Command started in background (Process ID: ${processId}, PID: ${pid})\nCommand: ${command}\n\nNote: Process is running independently and output is not captured.`;
    } catch (error) {
      throw new Error(`Failed to start background command: ${error}`);
    }
  }

  getBackgroundProcesses(): Array<{ processId: number; pid: number; command: string; runtime: string }> {
    const processes = [];
    for (const [processId, info] of this.backgroundProcesses) {
      const runtimeMs = Date.now() - info.startTime;
      const runtimeSec = Math.floor(runtimeMs / 1000);
      processes.push({
        processId,
        pid: info.pid,
        command: info.command,
        runtime: `${runtimeSec}s`,
      });
    }
    return processes;
  }

  killBackgroundProcess(processId: number): string {
    const info = this.backgroundProcesses.get(processId);
    if (!info) {
      return `Process ${processId} not found`;
    }

    try {
      execSync(`kill -9 ${info.pid}`);
      this.backgroundProcesses.delete(processId);
      return `Process ${processId} (PID: ${info.pid}) killed`;
    } catch (error) {
      return `Failed to kill process: ${error}`;
    }
  }
}

export { WebServerTool } from "./web-server.js";
