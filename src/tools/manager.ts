import { BaseTool } from "./base.js";
import { Logger } from "../utils/logger.js";

export class ToolManager {
  private tools: Map<string, BaseTool> = new Map();

  registerTool(tool: BaseTool): void {
    this.tools.set(tool.name, tool);
    Logger.debug(`Registered tool: ${tool.name}`);
  }

  async executeTool(
    name: string,
    args: Record<string, any>
  ): Promise<string> {
    const tool = this.tools.get(name);

    if (!tool) {
      throw new Error(`Tool not found: ${name}`);
    }

    Logger.debug(`Executing tool: ${name} with args: ${JSON.stringify(args)}`);
    return await tool.execute(args);
  }

  getToolSchemas() {
    return Array.from(this.tools.values()).map((tool) =>
      tool.getToolSchema()
    );
  }

  getTool(name: string): BaseTool | undefined {
    return this.tools.get(name);
  }

  listTools(): string[] {
    return Array.from(this.tools.keys());
  }
}
