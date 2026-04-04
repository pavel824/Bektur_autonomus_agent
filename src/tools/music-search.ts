import { BaseTool } from "./base.js";
import { execSync } from "child_process";
import path from "path";
import fs from "fs";
import os from "os";
import { Logger } from "../utils/logger.js";

export class MusicSearchTool extends BaseTool {
  name = "music_search";
  description = "Search and download music from YouTube";
  parameters = {
    type: "object" as const,
    properties: {
      query: {
        type: "string",
        description: "Song or artist name to search for (e.g., 'Matador song', 'Pink Floyd Comfortably Numb')",
      },
      action: {
        type: "string",
        description: "Action: 'search' (find and download) or 'list' (show downloads)",
        enum: ["search", "list"],
      },
      limit: {
        type: "number",
        description: "Max results to return (default: 5)",
      },
    },
    required: ["query", "action"],
  };

  private musicDir: string;
  private downloadLog: Map<string, string> = new Map();

  constructor() {
    super();
    // Use user's Music folder or create one
    this.musicDir = path.join(os.homedir(), "Music");
    if (!fs.existsSync(this.musicDir)) {
      fs.mkdirSync(this.musicDir, { recursive: true });
    }
  }

  async execute(args: Record<string, any>): Promise<string> {
    const query = args.query as string;
    const action = args.action as string;
    const limit = (args.limit as number) || 5;

    if (action === "search") {
      return this.searchAndDownload(query, limit);
    } else if (action === "list") {
      return this.listDownloads();
    }

    return "Unknown action";
  }

  private searchAndDownload(query: string, limit: number): string {
    try {
      Logger.debug(`Searching for music: ${query}`);

      // Search on YouTube and get top result
      const searchQuery = `ytsearch${limit}:${query}`;

      // Use yt-dlp to search and download
      const ytDlpCmd = `yt-dlp --extract-audio --audio-format mp3 --audio-quality 192 -o "${this.musicDir}/%(title)s.%(ext)s" --no-playlist "${searchQuery}" 2>&1`;

      try {
        const output = execSync(ytDlpCmd, {
          encoding: "utf-8",
          maxBuffer: 10 * 1024 * 1024,
          timeout: 60000, // 60 second timeout
        });

        // Extract downloaded filename from output
        const lines = output.split("\n");
        let downloadedFile = "";

        for (const line of lines) {
          if (line.includes("has already been downloaded")) {
            // File already exists
            const match = line.match(/(.+?)\.mp3/);
            if (match) {
              downloadedFile = match[0] + ".mp3";
            }
          } else if (line.includes("Destination:")) {
            // Recently downloaded
            const match = line.match(/Destination: (.+?)$/);
            if (match) {
              downloadedFile = path.basename(match[1]);
            }
          }
        }

        // If no specific file found, list recent files
        if (!downloadedFile) {
          const files = fs
            .readdirSync(this.musicDir)
            .filter((f) => f.endsWith(".mp3"))
            .sort((a, b) => {
              const statA = fs.statSync(path.join(this.musicDir, a));
              const statB = fs.statSync(path.join(this.musicDir, b));
              return statB.mtime.getTime() - statA.mtime.getTime();
            });

          if (files.length > 0) {
            downloadedFile = files[0];
          }
        }

        if (downloadedFile) {
          const fullPath = path.join(this.musicDir, downloadedFile);
          this.downloadLog.set(downloadedFile, query);

          return `✅ Found and downloaded: ${downloadedFile}\n📁 Saved to: ${fullPath}\n\nUse music tool to play it!`;
        } else {
          return `⚠️ Search completed but couldn't determine downloaded file.\nSearched for: "${query}"\n\nTry: /music list`;
        }
      } catch (error: any) {
        const stderr = error.stderr ? error.stderr.toString() : String(error);

        // Check if it's just a timeout or connection issue
        if (stderr.includes("HTTP Error 429") || stderr.includes("too many requests")) {
          return `⚠️ YouTube is blocking requests. Try again later or search with different terms.`;
        }

        if (stderr.includes("No results") || stderr.includes("nothing matches")) {
          return `❌ No results found for: "${query}"\n\nTry:\n- Different song name\n- Add artist name (e.g., "Song Name Artist Name")\n- Use quotes for exact search`;
        }

        return `❌ Download failed: ${stderr.substring(0, 200)}`;
      }
    } catch (error) {
      return `❌ Search error: ${error}`;
    }
  }

  private listDownloads(): string {
    try {
      const files = fs
        .readdirSync(this.musicDir)
        .filter((f) => f.endsWith(".mp3"))
        .sort((a, b) => {
          const statA = fs.statSync(path.join(this.musicDir, a));
          const statB = fs.statSync(path.join(this.musicDir, b));
          return statB.mtime.getTime() - statA.mtime.getTime();
        });

      if (files.length === 0) {
        return `No music files found in ${this.musicDir}`;
      }

      let result = `📁 Music files in ${this.musicDir}:\n\n`;
      files.slice(0, 20).forEach((file, index) => {
        const stats = fs.statSync(path.join(this.musicDir, file));
        const sizeMB = (stats.size / 1024 / 1024).toFixed(1);
        result += `${index + 1}. ${file} (${sizeMB}MB)\n`;
      });

      if (files.length > 20) {
        result += `\n... and ${files.length - 20} more files`;
      }

      return result;
    } catch (error) {
      return `Error listing files: ${error}`;
    }
  }
}
