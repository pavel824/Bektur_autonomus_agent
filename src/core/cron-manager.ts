import fs from "fs/promises";
import path from "path";
import type { CronJob, CronJobResult } from "./cron-parser.js";
import { parseCronExpression, shouldRunNow, getNextRunTime } from "./cron-parser.js";
import { Logger } from "../utils/logger.js";

export class CronManager {
  private jobs: Map<string, CronJob> = new Map();
  private results: CronJobResult[] = [];
  private timers: Map<string, NodeJS.Timeout> = new Map();
  private cronsDir: string;

  constructor(cronsDir: string = "default_workspace/crons") {
    this.cronsDir = cronsDir;
  }

  async initialize(): Promise<void> {
    try {
      await fs.mkdir(this.cronsDir, { recursive: true });
      await this.loadCronsFromDisk();
      Logger.success("Cron manager initialized");
    } catch (error) {
      Logger.error(`Failed to initialize cron manager: ${error}`);
      throw error;
    }
  }

  async loadCronsFromDisk(): Promise<void> {
    try {
      const entries = await fs.readdir(this.cronsDir, { withFileTypes: true });

      for (const entry of entries) {
        if (entry.isDirectory()) {
          const cronFile = path.join(this.cronsDir, entry.name, "CRON.md");
          try {
            const content = await fs.readFile(cronFile, "utf-8");
            const cronDef = this.parseCronFile(content, entry.name);
            if (cronDef) {
              this.jobs.set(cronDef.id, cronDef);
            }
          } catch (error) {
            Logger.debug(`Skipping cron ${entry.name}: ${error}`);
          }
        }
      }

      Logger.info(`Loaded ${this.jobs.size} cron jobs`);
    } catch (error) {
      Logger.warn(`Failed to load crons: ${error}`);
    }
  }

  private parseCronFile(content: string, jobName: string): CronJob | null {
    const parts = content.split("---");
    if (parts.length < 3) return null;

    const frontmatter = parts[1];
    const lines = frontmatter.split("\n");
    const metadata: Record<string, string> = {};

    for (const line of lines) {
      const [key, ...valueParts] = line.split(":");
      if (key && valueParts.length > 0) {
        metadata[key.trim()] = valueParts.join(":").trim();
      }
    }

    return {
      id: metadata.id || jobName,
      name: metadata.name || jobName,
      schedule: metadata.schedule || "0 * * * *",
      description: metadata.description || "",
      enabled: metadata.enabled !== "false",
      skillName: metadata.skill || undefined,
      command: metadata.command || undefined,
    };
  }

  addJob(job: CronJob): void {
    this.jobs.set(job.id, job);
    Logger.info(`Added cron job: ${job.name} (${job.schedule})`);
  }

  removeJob(jobId: string): boolean {
    if (this.timers.has(jobId)) {
      clearTimeout(this.timers.get(jobId)!);
      this.timers.delete(jobId);
    }
    return this.jobs.delete(jobId);
  }

  getJob(jobId: string): CronJob | undefined {
    return this.jobs.get(jobId);
  }

  getAllJobs(): CronJob[] {
    return Array.from(this.jobs.values());
  }

  listJobs(): string {
    const jobs = this.getAllJobs();
    if (jobs.length === 0) {
      return "No cron jobs configured";
    }

    let output = "Available Cron Jobs:\n";
    for (const job of jobs) {
      const status = job.enabled ? "✓" : "✗";
      output += `  ${status} [${job.id}] ${job.name}\n`;
      output += `     Schedule: ${job.schedule}\n`;
      output += `     Description: ${job.description}\n`;
      if (job.lastRun) {
        output += `     Last run: ${new Date(job.lastRun).toLocaleString()}\n`;
      }
      if (job.nextRun) {
        output += `     Next run: ${new Date(job.nextRun).toLocaleString()}\n`;
      }
    }
    return output;
  }

  async executeJob(jobId: string): Promise<CronJobResult> {
    const job = this.jobs.get(jobId);
    if (!job) {
      throw new Error(`Job not found: ${jobId}`);
    }

    const startTime = Date.now();

    try {
      let output = "";

      if (job.command) {
        // Execute bash command
        const { execSync } = await import("child_process");
        try {
          output = execSync(job.command, {
            encoding: "utf-8",
            timeout: 30000,
            maxBuffer: 5 * 1024 * 1024,
          });
        } catch (error) {
          output = `Command failed: ${error}`;
          throw error;
        }
      } else if (job.skillName) {
        output = `Skill execution: ${job.skillName} (not yet implemented)`;
      } else {
        output = "No command or skill specified";
      }

      const endTime = Date.now();
      const result: CronJobResult = {
        jobId,
        status: "success",
        startTime,
        endTime,
        duration: endTime - startTime,
        output,
      };

      job.lastRun = startTime;
      this.results.push(result);

      // Keep only last 100 results
      if (this.results.length > 100) {
        this.results = this.results.slice(-100);
      }

      Logger.success(`Cron job executed: ${job.name} (${result.duration}ms)`);
      return result;
    } catch (error) {
      const endTime = Date.now();
      const result: CronJobResult = {
        jobId,
        status: "failed",
        startTime,
        endTime,
        duration: endTime - startTime,
        output: "",
        error: String(error),
      };

      job.lastRun = startTime;
      this.results.push(result);

      Logger.error(`Cron job failed: ${job.name} - ${error}`);
      return result;
    }
  }

  scheduleJob(jobId: string, onExecute: () => Promise<void>): void {
    const job = this.jobs.get(jobId);
    if (!job || !job.enabled) {
      return;
    }

    // Calculate next run time
    const schedule = parseCronExpression(job.schedule);
    const nextRun = getNextRunTime(schedule);
    job.nextRun = nextRun.getTime();

    const now = Date.now();
    const delay = nextRun.getTime() - now;

    Logger.debug(
      `Scheduled job ${job.name} to run at ${nextRun.toLocaleString()} (in ${Math.round(delay / 1000)}s)`
    );

    // Set timeout for next execution
    const timer = setTimeout(async () => {
      try {
        await onExecute();
        // Reschedule for next occurrence
        this.scheduleJob(jobId, onExecute);
      } catch (error) {
        Logger.error(`Error executing scheduled job: ${error}`);
      }
    }, delay);

    this.timers.set(jobId, timer);
  }

  getResults(jobId?: string): CronJobResult[] {
    if (jobId) {
      return this.results.filter((r) => r.jobId === jobId);
    }
    return this.results;
  }

  getLastResult(jobId: string): CronJobResult | undefined {
    const results = this.getResults(jobId);
    return results[results.length - 1];
  }

  shutdown(): void {
    for (const timer of this.timers.values()) {
      clearTimeout(timer);
    }
    this.timers.clear();
    Logger.info("Cron manager shut down");
  }
}
