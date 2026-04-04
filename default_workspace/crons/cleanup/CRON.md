---
id: cleanup-conversations
name: Clean Old Conversations
description: Archive conversations older than 7 days
schedule: "0 3 * * 0"
enabled: true
command: "find default_workspace/conversations -mtime +7 -exec rm {} \;"
---

# Cleanup Task

Runs every Sunday at 3 AM.

Automatically cleans up old conversation files to save disk space.
