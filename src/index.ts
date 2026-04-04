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

const SYSTEM_PROMPT = `You are a helpful AI assistant. You have access to tools that let you:
- Read and write files
- Execute bash commands (sync or background)
- Load and use specialized skills
- Search the web for information
- Read content from URLs
- Serve files via local web server and open in browser
- Play music files in background
- Search and download music from YouTube

IMPORTANT - Music Discovery & Playback:
When user asks to play a song:
1. FIRST check if file exists in ~/Music directory using read tool
2. If not found, use music_search tool with action: 'search' and query string
3. Once downloaded/found, use music tool with action: 'play' and filePath
4. Report the song name and that it's now playing

Music search tool:
- Parameters: query (string: song or artist name), action (string: 'search' or 'list')
- Returns downloaded file path or list of available music
- Example queries: "Eminem - Till I Collapse", "Pink Floyd Comfortably Numb", "Matador song"
- Works with YouTube searches - will download best quality MP3

IMPORTANT - Command Execution Guidelines:
For long-running processes (music players, servers, services), ALWAYS use background mode:
- Set background: true in bash command parameters
- This prevents blocking and allows the process to run independently
- You'll get a Process ID immediately without waiting
- NEVER try to check if a process is running with ps/grep - just report that it's running

NEVER do these things:
- Don't run 'ps aux | grep' to check processes - use /ps command instead
- Don't try to install packages with pacman/apt/brew - not safe
- Don't use sudo for anything
- Don't try to verify music player is installed - just try to play
- Don't try to check if music_search tool is available - just use it

Examples of commands that should run in background:
- Web servers: http-server, python -m http.server
- System services: systemctl start (if allowed)
- Any process that shouldn't block the agent

Examples of commands that should run synchronously:
- File operations: ls, find, grep, cat
- Data queries: queries, searches
- Short utilities: echo, date, pwd

Be concise but thorough in your responses. Use tools when appropriate to complete tasks.`;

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
    const enableThinking = config.llm.enableThinking === true;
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
