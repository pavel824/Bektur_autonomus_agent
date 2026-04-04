---
id: backup-data
name: Backup Important Data
description: Create backup of snapshots and memories
schedule: "0 2 * * *"
enabled: true
command: "tar -czf default_workspace/backups/backup-$(date +%Y%m%d).tar.gz default_workspace/snapshots default_workspace/memories"
---

# Backup Task

Runs daily at 2 AM.

Creates compressed backup of important data including snapshots and memories.
