import { BaseTool } from "./base.js";
import { spawn, ChildProcess } from "child_process";
import fs from "fs";
import path from "path";
import { Logger } from "../utils/logger.js";
import os from "os";

interface MusicProcess {
  processId: number;
  pid: number;
  filePath: string;
  startTime: number;
  process: ChildProcess;
}

export class MusicTool extends BaseTool {
  name = "music";
  description = "Play music files in background (non-blocking)";
  parameters = {
    type: "object" as const,
    properties: {
      filePath: {
        type: "string",
        description: "Path to music file to play",
      },
      action: {
        type: "string",
        description: "Action: 'play', 'stop', 'list'",
        enum: ["play", "stop", "list"],
      },
      processId: {
        type: "number",
        description: "Process ID to stop (for action: stop)",
      },
    },
    required: ["filePath", "action"],
  };

  private musicProcesses: Map<number, MusicProcess> = new Map();
  private processIdCounter = 1;

  async execute(args: Record<string, any>): Promise<string> {
    const filePath = args.filePath as string;
    const action = args.action as string;

    switch (action) {
      case "play":
        return this.playMusic(filePath);
      case "stop":
        return this.stopMusic(args.processId as number);
      case "list":
        return this.listMusic();
      default:
        return "Unknown action. Use: play, stop, list";
    }
  }

  private playMusic(filePath: string): string {
    // Expand ~ to home directory
    let expandedPath = filePath;
    if (filePath.startsWith("~")) {
      expandedPath = filePath.replace("~", os.homedir());
    }

    // Validate file
    if (!fs.existsSync(expandedPath)) {
      return `Music file not found: ${expandedPath}`;
    }

    // Try different players in order of preference
    const players = [
      { cmd: "mpv", args: ["--no-video"] },
      { cmd: "ffplay", args: ["-nodisp", "-autoexit"] },
      { cmd: "vlc", args: ["--play-and-exit"] },
      { cmd: "mplayer", args: [] },
      { cmd: "paplay", args: [] },
      { cmd: "aplay", args: [] },
    ];

    let lastError = "";

    for (const player of players) {
      try {
        const child = spawn(player.cmd, [...player.args, expandedPath], {
          detached: true,
          stdio: "ignore",
        });

        // Handle spawn errors (player not found, permission denied, etc)
        child.on("error", (err: any) => {
          Logger.debug(`Player ${player.cmd} error: ${err.message}`);
        });

        if (child.pid) {
          const processId = this.processIdCounter++;

          this.musicProcesses.set(processId, {
            processId,
            pid: child.pid,
            filePath: expandedPath,
            startTime: Date.now(),
            process: child,
          });

          child.unref();

          const fileName = path.basename(expandedPath);
          return `🎵 Now playing: ${fileName}\n[Player: ${player.cmd}, Process ID: ${processId}]\n\nUse /music stop ${processId} to stop`;
        }
      } catch (error: any) {
        lastError = error.message;
        Logger.debug(`Failed to spawn ${player.cmd}: ${error.message}`);
        continue;
      }
    }

    return `❌ Could not find any music player installed.\nTried: ${players.map((p) => p.cmd).join(", ")}\nLast error: ${lastError}`;
  }

  private stopMusic(processId: number): string {
    const musicProcess = this.musicProcesses.get(processId);
    if (!musicProcess) {
      return `Music process ${processId} not found`;
    }

    try {
      // Kill the process group
      process.kill(-musicProcess.pid);
      this.musicProcesses.delete(processId);
      return `✓ Stopped playing: ${path.basename(musicProcess.filePath)}`;
    } catch (error) {
      return `Failed to stop music: ${error}`;
    }
  }

  private listMusic(): string {
    if (this.musicProcesses.size === 0) {
      return "No music currently playing";
    }

    let result = "🎵 Currently playing:\n";
    for (const [id, process] of this.musicProcesses) {
      const runtimeSec = Math.floor((Date.now() - process.startTime) / 1000);
      result += `  [${id}] ${path.basename(process.filePath)} (${runtimeSec}s)\n`;
    }
    return result;
  }
}
