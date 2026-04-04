import { BaseTool } from "./base.js";
import type { SkillLoader } from "../core/skill-loader.js";

export class SkillTool extends BaseTool {
  name = "skill";
  description = "Load and use available skills";
  parameters = {
    type: "object" as const,
    properties: {
      skill_name: {
        type: "string",
        description: "Name of the skill to load",
      },
    },
    required: ["skill_name"],
  };

  constructor(private skillLoader: SkillLoader) {
    super();
  }

  async execute(args: Record<string, any>): Promise<string> {
    const { skill_name } = args;

    if (!skill_name) {
      const skills = await this.skillLoader.discoverSkills();
      if (skills.length === 0) {
        return "No skills available";
      }
      return (
        "Available skills:\n" +
        skills
          .map((s) => `- ${s.name}: ${s.description}`)
          .join("\n")
      );
    }

    try {
      const skill = await this.skillLoader.loadSkill(skill_name);
      return skill.content;
    } catch (error) {
      throw new Error(`Failed to load skill: ${error}`);
    }
  }
}
