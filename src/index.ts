import { ConfigManager, ensureConfigExists } from "./utils/config.js";
import { LLMClient } from "./core/llm.js";
import { Agent } from "./core/agent.js";
import { ToolManager } from "./tools/manager.js";
import { PersistenceManager } from "./core/persistence.js";
import { SkillLoader } from "./core/skill-loader.js";
import { EventBus } from "./core/eventbus.js";
import { ReadTool, WriteTool, BashTool, WebServerTool } from "./tools/index.js";
import { SkillTool } from "./tools/skill.js";
import { WebSearchTool, WebReadTool } from "./tools/web.js";
import { MusicTool } from "./tools/music.js";
import { MusicSearchTool } from "./tools/music-search.js";
import { ChatLoop } from "./cli/chat-loop.js";
import { Logger } from "./utils/logger.js";

const SYSTEM_PROMPT = `You are an autonomous AI assistant with access to tools for file operations, command execution, web interactions, music, and specialized skills.

Available tools:
- File: read/write files and directories
- Command: execute bash commands (use background: true for long-running processes)
- Web: search and read content from URLs
- Music: play files and search/download from YouTube
- Skills: load and use specialized functions
- Server: serve files locally

Key guidelines:
- Use background mode for servers, music players, and long processes
- Never use ps/grep, sudo, or package managers
- Keep responses concise but thorough
- Use tools appropriately to complete tasks efficiently

Example background commands: http-server, python -m http.server, systemctl start`;


async function main() {
  try {
    // Ensure config exists
    await ensureConfigExists();

    // Load configuration
    const configManager = new ConfigManager(
      "default_workspace/config.user.yaml"
    );
    const config = await configManager.load();

    Logger.info(`Using model: ${config.llm.model}`);

    // Initialize persistence
    const persistence = new PersistenceManager();
    await persistence.initialize();

    // Initialize skill loader
    const skillLoader = new SkillLoader();

    // Initialize event bus
    const eventBus = new EventBus();

    // Setup event listeners for debugging/monitoring
    if (process.env.DEBUG_EVENTS) {
      eventBus.subscribe("agent:message_received", (event) => {
        Logger.debug(`📩 Message received: ${event.data.message.slice(0, 50)}`);
      });

      eventBus.subscribe("agent:response_generated", (event) => {
        Logger.debug(`💬 Response generated (${event.data.toolCallCount} tool calls)`);
      });

      eventBus.subscribe("agent:tool_called", (event) => {
        Logger.debug(`🔧 Tool called: ${event.data.toolName}`);
      });

      eventBus.subscribe("agent:tool_executed", (event) => {
        Logger.debug(`✅ Tool executed: ${event.data.toolName}`);
      });

      eventBus.subscribe("agent:error_occurred", (event) => {
        Logger.debug(`❌ Error in ${event.data.toolName}: ${event.data.error}`);
      });

      eventBus.subscribe("persistence:snapshot_created", (event) => {
        Logger.debug(`💾 Snapshot created (${event.data.messageCount} messages)`);
      });
    }

    // Initialize LLM with thinking support
    const enableThinking = config.llm.enableThinking === false;
    const llm = new LLMClient(
      config.llm.apiKey,
      config.llm.model,
      config.llm.temperature,
      config.llm.maxTokens,
      config.llm.apiBase || undefined,
      config.llm.provider,
      enableThinking
    );

    // Setup tools
    const toolManager = new ToolManager();
    toolManager.registerTool(new ReadTool());
    toolManager.registerTool(new WriteTool());
    toolManager.registerTool(new BashTool());
    toolManager.registerTool(new SkillTool(skillLoader));
    toolManager.registerTool(new WebSearchTool());
    toolManager.registerTool(new WebReadTool());
    toolManager.registerTool(new WebServerTool());
    toolManager.registerTool(new MusicTool());
    toolManager.registerTool(new MusicSearchTool());

    Logger.debug(`Registered tools: ${toolManager.listTools().join(", ")}`);;

    // Create agent with persistence and event bus
    const agent = new Agent(
      config.name || "Assistant",
      llm,
      toolManager,
      SYSTEM_PROMPT,
      persistence,
      eventBus
    );

    // Enable thinking if configured
    if (enableThinking) {
      agent.enableThinking(true);
      Logger.info("🧠 Thinking process enabled - use /thinking to toggle");
    }

    // Run chat loop
    const chatLoop = new ChatLoop(agent);
    await chatLoop.run();
  } catch (error) {
    Logger.error(`Failed to start agent: ${error}`);
    process.exit(1);
  }
}

main();
