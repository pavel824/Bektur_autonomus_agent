# 🧠 AI Thinking Process Visualization Guide

## Overview

The thinking visualization feature allows you to see how the AI reasons through problems step-by-step. This is useful for:

- **Understanding AI decisions**: See why the agent chose specific tools or approaches
- **Debugging issues**: Understand what went wrong and how the agent tried to recover
- **Learning**: Watch how complex problems are broken down
- **Transparency**: Gain insight into AI reasoning

## Quick Start

### Enable Thinking During Chat

Simply type in the chat:

```
/thinking on
```

You'll immediately see the thinking process displayed with emojis and hierarchical structure:

```
🧠 Thinking Process:
  🤔 [REASONING] Understanding the problem: User wants to list files in a directory
     🔍 [ANALYSIS] Need to use the read tool or bash command
        ✨ [DECISION] Using bash command to list files
```

### Disable Thinking

```
/thinking off
```

### Check Current Status

```
/thinking
```

## Configuration

### Enable by Default

Edit `default_workspace/config.user.yaml`:

```yaml
llm:
  provider: openrouter
  model: anthropic/claude-opus-4-1  # Claude model with thinking support
  apiKey: sk-or-v1-...
  enableThinking: true  # Enable by default
```

### Environment Variable

```bash
SHOW_THINKING=1 npm run dev
```

## Thinking Block Types

When enabled, you'll see different types of thinking blocks:

### 🤔 Reasoning
High-level problem analysis and understanding:
```
🤔 [REASONING] The user is asking me to search for information about TypeScript
```

### 🔍 Analysis
Detailed exploration of the problem or situation:
```
🔍 [ANALYSIS] I need to consider which tools are available: read, write, bash, skill, web_search, web_read
```

### ✨ Decision
Key decision points in the reasoning chain:
```
✨ [DECISION] Executing 2 tools: web_search, web_read
```

### 📋 Planning
How the AI plans to execute tasks:
```
📋 [PLANNING] Preparing to execute: web_search
```

### 🔧 Correction
Error recovery and adjustments:
```
🔧 [CORRECTION] Tool error: File not found. Will try alternative approach.
```

## Model Compatibility

### Best Models for Thinking

#### Claude 3.7+ (Recommended)
- **Provider**: OpenRouter or Anthropic
- **Models**: 
  - `anthropic/claude-opus-4-1`
  - `anthropic/claude-sonnet-4`
- **Feature**: Extended thinking with up to 8000 tokens
- **Cost**: Normal API costs
- **Quality**: Excellent reasoning chains

#### GPT-4 with Reasoning
- **Provider**: OpenAI
- **Model**: `gpt-4-o`
- **Feature**: Advanced reasoning capabilities
- **Cost**: Higher API costs
- **Quality**: Very good reasoning chains

#### Other Models
- **Qwen 3.6+**: Works but may not have as deep reasoning
- **Llama 2**: Basic support, limited reasoning depth
- **Groq**: Works with some models

### Models WITHOUT Thinking Support
- Free models on OpenRouter
- Basic instruction models
- Older model versions

When using unsupported models, the thinking feature will gracefully fall back to showing tool execution logs.

## Examples

### Example 1: Simple Task with Thinking

**User Input:**
```
List all .ts files in src directory
```

**Thinking Output:**
```
🧠 Thinking Process:
  🤔 [REASONING] User wants to find TypeScript files in the src directory
     🔍 [ANALYSIS] I can use either:
            - read tool to list directory
            - bash command with find/ls
        ✨ [DECISION] Using bash command for better filtering
           📋 [PLANNING] Preparing to execute: bash
              ✅ Thinking: 2 reasonings, 1 decisions (234ms)
```

**Agent Response:**
```
I found these TypeScript files in the src directory:
- src/core/agent.ts
- src/core/llm.ts
- src/tools/base.ts
... (list continues)
```

### Example 2: Complex Task with Tool Execution

**User Input:**
```
Search for TypeScript best practices and create a summary
```

**Thinking Output:**
```
🧠 Thinking Process:
  🤔 [REASONING] This is a multi-step task: search the web, then summarize
     🔍 [ANALYSIS] Will need:
            1. web_search tool to find information
            2. Analyze results
            3. Generate summary
        ✨ [DECISION] Executing 1 tools: web_search
           📋 [PLANNING] Preparing to execute: web_search
              🔍 [ANALYSIS] Tool result received: Found 5 relevant articles...
                 ✨ [DECISION] Now generating summary based on results
```

### Example 3: Error Recovery

**Thinking Output (with error):**
```
🧠 Thinking Process:
  🤔 [REASONING] User wants to read a file
     📋 [PLANNING] Preparing to execute: read
        🔍 [ANALYSIS] Tool result received: Error - File not found
           🔧 [CORRECTION] File doesn't exist at that path. Should suggest alternatives
```

## Advanced Usage

### View Thinking History

The thinking engine stores all blocks in memory during a session. To access thinking data programmatically:

```typescript
import { thinkingEngine } from "./src/core/thinking.js";

// Get current session
const session = thinkingEngine.getSession(sessionId);
console.log(session?.blocks); // Array of thinking blocks

// Get summary
const summary = thinkingEngine.getSummary(sessionId);
console.log(summary); // "Thinking: 5 reasonings, 2 decisions (456ms)"

// Get full transcript
const transcript = thinkingEngine.getFullTranscript(sessionId);
console.log(transcript); // All thinking blocks as text
```

### Customize Thinking Display

You can customize how thinking is displayed by modifying `src/core/thinking.ts`:

```typescript
// Change thinking display colors/icons
const icons: Record<ThinkingBlock["type"], string> = {
  reasoning: "🧠",     // Changed from 🤔
  analysis: "📊",      // Changed from 🔍
  decision: "🎯",      // Changed from ✨
  planning: "🗺️",      // Changed from 📋
  correction: "⚡",    // Changed from 🔧
};
```

## Troubleshooting

### Thinking not showing up

1. **Check if enabled**: Type `/thinking` to verify status
2. **Wrong model**: Some free models don't support thinking. Try Claude or GPT-4
3. **Provider issue**: Ensure provider supports extended thinking (use Claude or OpenAI)
4. **Check logs**: Run with `DEBUG_EVENTS=1 npm run dev` to see detailed logs

### Too much output

1. Disable thinking: `/thinking off`
2. Reduce thinking depth by configuring in `config.user.yaml`:
   ```yaml
   llm:
     enableThinking: false
   ```

### Performance issues

Extended thinking uses more tokens and takes longer:
- **Normal response**: ~2-5 seconds
- **With thinking**: ~5-15 seconds (depending on complexity)

If performance is critical for your use case, disable thinking for specific tasks.

## API Reference

### ThinkingEngine Class

```typescript
// Start a new thinking session
thinkingEngine.startSession(sessionId: string): ThinkingSession

// Add a thought to the session
thinkingEngine.addThought(
  sessionId: string,
  type: "reasoning" | "analysis" | "decision" | "planning" | "correction",
  content: string,
  depth?: number  // 1 (high-level) to 3 (deep)
): ThinkingBlock | null

// End the session
thinkingEngine.endSession(sessionId: string): ThinkingSession | undefined

// Get summary
thinkingEngine.getSummary(sessionId: string): string

// Get full transcript
thinkingEngine.getFullTranscript(sessionId: string): string

// Enable/disable globally
thinkingEngine.setEnabled(enabled: boolean): void
thinkingEngine.isEnabled(): boolean

// Get session data
thinkingEngine.getSession(sessionId: string): ThinkingSession | undefined
```

## Best Practices

1. **Use for complex tasks**: Thinking is most valuable for multi-step problems
2. **Toggle as needed**: Turn off for simple tasks to save time and tokens
3. **Monitor token usage**: Thinking blocks consume additional tokens
4. **Use good models**: Claude and GPT-4 provide much better thinking than free models
5. **Review for errors**: Watch thinking output to catch agent mistakes early

## Related Features

- **Event System**: See `/core/eventbus.ts` for detailed event tracking
- **Debug Events**: Run with `DEBUG_EVENTS=1` to see all system events
- **Persistence**: Conversations are saved after each turn, including thinking data
- **Tool Execution**: Thinking integrates with tool calling to show decision rationale

---

**Questions?** Check the main README.md or see example skills in `default_workspace/skills/`
