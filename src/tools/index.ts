import fs from "fs/promises";
import path from "path";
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
    const { path: filePath } = args;

    if (!filePath) {
      throw new Error("Path is required");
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
    const { path: filePath, content } = args;

    if (!filePath || content === undefined) {
      throw new Error("Path and content are required");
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
  description = "Execute bash command";
  parameters = {
    type: "object" as const,
    properties: {
      command: {
        type: "string",
        description: "Bash command to execute",
      },
    },
    required: ["command"],
  };

  async execute(args: Record<string, any>): Promise<string> {
    const { command } = args;

    if (!command) {
      throw new Error("Command is required");
    }

    try {
      const { execSync } = await import("child_process");
      const output = execSync(command, {
        encoding: "utf-8",
        maxBuffer: 10 * 1024 * 1024,
      });
      return output;
    } catch (error) {
      throw new Error(`Command execution failed: ${error}`);
    }
  }
}

export { WebServerTool } from "./web-server.js";
