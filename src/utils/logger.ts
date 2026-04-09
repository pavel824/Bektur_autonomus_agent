import chalk from "chalk";

export class Logger {
  static info(message: string) {
    console.log(chalk.cyan("ℹ"), message);
  }

  static success(message: string) {
    console.log(chalk.green("✓"), message);
  }

  static error(message: string) {
    console.log(chalk.red("✗"), message);
  }

  static warn(message: string) {
    console.log(chalk.yellow("⚠"), message);
  }

  static debug(message: string) {
    if (process.env.DEBUG) {
      console.log(chalk.gray("→"), message);
    }
  }

  static section(title: string) {
    console.log("\n" + chalk.bold.cyan(`━━ ${title} ━━`));
  }

  static thinking(message: string, indent: number = 0) {
    const prefix = "  ".repeat(indent);
    console.log(chalk.gray(`${prefix}│ ${message}`));
  }

  static thinkingBlock(type: string, content: string, depth: number = 1) {
    const icons: Record<string, string> = {
      reasoning: "🤔",
      analysis: "🔍",
      decision: "✨",
      planning: "📋",
      correction: "🔧",
    };

    const icon = icons[type] || "💭";
    const indent = "  ".repeat(depth - 1);
    const typeLabel = chalk.magenta.bold(`[${type.toUpperCase()}]`);
    
    console.log(chalk.gray(`${indent}┌─ ${icon} ${typeLabel}`));
    
    // Split content into lines and display each
    const lines = content.split("\n");
    lines.forEach((line, i) => {
      const isLast = i === lines.length - 1;
      const connector = isLast ? "└─" : "│ ";
      console.log(chalk.gray(`${indent}  ${connector} ${line}`));
    });
  }

  static thinkingHeader(title: string) {
    console.log(chalk.magenta.bold("\n🧠 ━━ Thinking Process ━━"));
  }

  static thinkingFooter(summary: string) {
    console.log(chalk.magenta.bold(`🧠 ━━ ${summary} ━━\n`));
  }
}
