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
}
