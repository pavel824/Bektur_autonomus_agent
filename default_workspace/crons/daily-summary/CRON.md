---
id: daily-summary
name: Daily Summary
description: Generate daily activity summary
schedule: "0 9 * * *"
enabled: true
command: "echo 'Daily Summary' && ls -la default_workspace/conversations | wc -l"
---

# Daily Summary Task

Runs every day at 9 AM.

Generates a summary of the previous day's conversations and activity.
