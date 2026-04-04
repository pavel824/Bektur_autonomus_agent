import fs from "fs/promises";
import path from "path";
import yaml from "js-yaml";
import type { SkillDef } from "../types/index.js";
import { Logger } from "../utils/logger.js";

export interface SkillMetadata {
  id: string;
  name: string;
  description: string;
  filepath: string;
}

export class SkillLoader {
  private skillsDir: string;
  private skillCache: Map<string, SkillDef> = new Map();

  constructor(skillsDir: string = "default_workspace/skills") {
    this.skillsDir = skillsDir;
  }

  async discoverSkills(): Promise<SkillMetadata[]> {
    try {
      const skills: SkillMetadata[] = [];
      const entries = await fs.readdir(this.skillsDir, { withFileTypes: true });

      for (const entry of entries) {
        if (entry.isDirectory()) {
          const skillFile = path.join(
            this.skillsDir,
            entry.name,
            "SKILL.md"
          );
          try {
            const content = await fs.readFile(skillFile, "utf-8");
            const metadata = this.parseSkillMetadata(content, entry.name);
            if (metadata) {
              skills.push(metadata);
            }
          } catch (error) {
            Logger.debug(`Skipping skill ${entry.name}: ${error}`);
          }
        }
      }

      Logger.success(`Discovered ${skills.length} skills`);
      return skills;
    } catch (error) {
      Logger.warn(`Failed to discover skills: ${error}`);
      return [];
    }
  }

  async loadSkill(skillName: string): Promise<SkillDef> {
    // Check cache first
    if (this.skillCache.has(skillName)) {
      return this.skillCache.get(skillName)!;
    }

    const skillFile = path.join(this.skillsDir, skillName, "SKILL.md");

    try {
      const content = await fs.readFile(skillFile, "utf-8");
      const skillDef = this.parseSkillFile(content, skillName);
      this.skillCache.set(skillName, skillDef);
      Logger.success(`Loaded skill: ${skillName}`);
      return skillDef;
    } catch (error) {
      throw new Error(`Failed to load skill ${skillName}: ${error}`);
    }
  }

  private parseSkillFile(content: string, skillName: string): SkillDef {
    const parts = content.split("---");
    
    if (parts.length < 3) {
      throw new Error("Invalid SKILL.md format: missing frontmatter");
    }

    const frontmatter = parts[1];
    const body = parts.slice(2).join("---");

    let metadata: Record<string, any> = {};
    try {
      metadata = (yaml.load(frontmatter) as Record<string, any>) || {};
    } catch (error) {
      Logger.warn(`Failed to parse YAML frontmatter: ${error}`);
    }

    return {
      id: metadata.id || skillName,
      name: metadata.name || skillName,
      description: metadata.description || "",
      content: body.trim(),
    };
  }

  private parseSkillMetadata(
    content: string,
    skillName: string
  ): SkillMetadata | null {
    const skillFile = path.join(this.skillsDir, skillName, "SKILL.md");
    const parts = content.split("---");

    if (parts.length < 3) {
      return null;
    }

    const frontmatter = parts[1];
    let metadata: Record<string, any> = {};

    try {
      metadata = (yaml.load(frontmatter) as Record<string, any>) || {};
    } catch {
      return null;
    }

    return {
      id: metadata.id || skillName,
      name: metadata.name || skillName,
      description: metadata.description || "",
      filepath: skillFile,
    };
  }

  clearCache(): void {
    this.skillCache.clear();
    Logger.debug("Skill cache cleared");
  }

  getCachedSkills(): string[] {
    return Array.from(this.skillCache.keys());
  }
}
