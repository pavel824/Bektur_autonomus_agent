import fs from "fs/promises";
import path from "path";
import yaml from "js-yaml";
import { Logger } from "./logger.js";
import type { AgentConfig } from "../types/index.js";

export class ConfigManager {
  private configPath: string;
  private config: AgentConfig | null = null;

  constructor(configPath: string = "default_workspace/config.user.yaml") {
    this.configPath = configPath;
  }

  async load(): Promise<AgentConfig> {
    try {
      const content = await fs.readFile(this.configPath, "utf-8");
      this.config = yaml.load(content) as AgentConfig;
      Logger.success(`Config loaded from ${this.configPath}`);
      return this.config;
    } catch (error) {
      Logger.error(`Failed to load config: ${error}`);
      throw error;
    }
  }

  getConfig(): AgentConfig {
    if (!this.config) {
      throw new Error("Config not loaded. Call load() first.");
    }
    return this.config;
  }

  getLLMConfig() {
    return this.getConfig().llm;
  }
}

export async function ensureConfigExists(
  examplePath: string = "default_workspace/config.example.yaml",
  userPath: string = "default_workspace/config.user.yaml"
): Promise<void> {
  try {
    await fs.access(userPath);
  } catch {
    Logger.warn(
      `Config not found at ${userPath}. Creating from example...`
    );
    const exampleContent = await fs.readFile(examplePath, "utf-8");
    await fs.mkdir(path.dirname(userPath), { recursive: true });
    await fs.writeFile(userPath, exampleContent);
    Logger.info(`Created ${userPath}. Please add your API key.`);
  }
}
