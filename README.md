# README

## OpenClaw-TS: Autonomous AI Agent

A TypeScript/JavaScript implementation of an autonomous AI agent based on the "Build Your Own OpenClaw" course.

### Quick Start

1. **Install dependencies**:
```bash
npm install
```

2. **Configure your LLM**:
```bash
cp default_workspace/config.example.yaml default_workspace/config.user.yaml
# Edit config.user.yaml to add your OpenAI API key
```

3. **Run the agent**:
```bash
npm run dev
```

### Architecture

- **ChatLoop**: Main interaction loop with user input/output
- **Agent**: Orchestrates LLM calls and tool execution
- **LLMClient**: Abstraction for LLM API (OpenAI)
- **ToolManager**: Manages available tools and execution
- **PersistenceManager**: Saves/loads conversations and snapshots
- **HistoryCompactor**: Compacts long conversations with summaries
- **SkillLoader**: Dynamically loads skills from SKILL.md files

### Available Tools

**Core Tools:**
- `read` - Read file/directory contents
- `write` - Write content to files
- `bash` - Execute bash commands

**Specialized Tools:**
- `skill` - Load and use available skills
- `web_search` - Search the web for information
- `web_read` - Read content from URLs
- `web_serve` - Serve files via local HTTP server and open in browser

### Available Commands

**Chat Commands:**
- `/help` - Show available commands
- `/clear` - Clear conversation history
- `/history` - Show conversation history
- `/thinking on` - Enable AI thinking visualization 🧠
- `/thinking off` - Disable AI thinking visualization
- `/quit` - Exit the chat

**Snapshot Commands:**
- `/snapshot save` - Save current conversation snapshot
- `/snapshot list` - List all snapshots
- `/snapshot load <index>` - Load snapshot by index

### 🧠 Thinking Process Visualization

See how the AI reasons! Enable thinking visualization to watch the AI's internal reasoning process:

```bash
# In chat, type:
/thinking on
```

When enabled, you'll see:
- 🤔 **Reasoning** - High-level problem analysis
- 🔍 **Analysis** - Detailed exploration of the problem
- ✨ **Decision** - Key decisions made by the AI
- 📋 **Planning** - Task planning and steps
- 🔧 **Correction** - Error recovery and adjustments

**Configure globally in `config.user.yaml`:**
```yaml
llm:
  enableThinking: true  # Enable by default
```

Or enable from environment:
```bash
SHOW_THINKING=1 npm run dev
```

### Skills System

Skills are loaded from `default_workspace/skills/` directory. Each skill is a directory with a `SKILL.md` file:

```
skills/
├── git-helper/
│   └── SKILL.md
├── python-tips/
│   └── SKILL.md
└── typescript-guide/
    └── SKILL.md
```

**SKILL.md Format:**
```markdown
---
id: my-skill
name: My Skill
description: What this skill does
---

# Content
Your skill content here...
```

### Persistence

- **Conversations**: Auto-saved after each turn to `default_workspace/conversations/`
- **Snapshots**: Manual snapshots to `default_workspace/snapshots/`
- **Compaction**: Auto-compacts messages when exceeding 50 messages

### Development

```bash
# Build TypeScript
npm run build

# Run tests
npm run test

# Lint code
npm run lint

# Format code
npm run format
```

### Phases (Roadmap)

- [x] Phase 1: Chat Loop + Tools + Skills
- [x] Phase 2: Persistence + Snapshots + Compaction
- [x] Phase 3: Slash Commands + Web Tools
- [ ] Phase 4: Event-Driven Architecture
- [ ] Phase 5: Multi-Agent Routing
- [ ] Phase 6: Memory System
- [ ] Phase 7: Cron Jobs

### References

- Based on: https://github.com/openclaw/build-your-own-openclaw
- LLM Library: https://openai.com/docs/api/
