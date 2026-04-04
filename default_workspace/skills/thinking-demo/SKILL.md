---
id: thinking-demo
name: Thinking Process Demo
description: Demonstrates AI thinking process visualization
---

# Thinking Process Examples

This skill demonstrates how to use the thinking process visualization system.

## Examples

### Simple Problem-Solving
Ask: "List all TypeScript files in src directory with their line counts"

Expected thinking:
- 🤔 Reasoning: Understanding the request
- 🔍 Analysis: Need bash command to find and count
- ✨ Decision: Execute bash tool
- 📋 Planning: Format the ls -la output

### Multi-step Task
Ask: "Create a new TypeScript file called test.ts with a simple hello world function"

Expected thinking:
- 🤔 Reasoning: Need to create file
- 🔍 Analysis: Use write tool
- 📋 Planning: Generate code content
- ✨ Decision: Execute write tool
- 🔍 Analysis: Verify file was created

### Problem with Error Recovery
Ask: "Read file that doesn't exist"

Expected thinking:
- 🤔 Reasoning: User wants file
- 📋 Planning: Prepare read tool
- 🔧 Correction: Handle file not found error
- ✨ Decision: Suggest alternative

## How to Enable Thinking

1. In chat: `/thinking on`
2. Or in config: `enableThinking: true`
3. Or: `SHOW_THINKING=1 npm run dev`

## Observing Different Thinking Types

- **🤔 Reasoning**: High-level understanding (depth 1)
- **🔍 Analysis**: Medium-level details (depth 2)  
- **🔧 Correction**: Error handling (depth 3)
- **✨ Decision**: Action choices
- **📋 Planning**: Execution steps
