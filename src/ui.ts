import chalk from "chalk";
import ora, { type Ora } from "ora";

let spinner: Ora | null = null;

export function dimText(text: string): void {
  process.stdout.write(chalk.dim(text));
}

export function streamText(text: string): void {
  if (spinner) {
    spinner.stop();
    spinner = null;
  }
  process.stdout.write(text);
}

export function statusMessage(text: string): void {
  if (spinner) spinner.stop();
  spinner = ora({ text: chalk.yellow(text), color: "yellow" }).start();
}

export function successMessage(text: string): void {
  if (spinner) spinner.stop();
  console.log(chalk.green(`\n✓ ${text}`));
}

export function errorMessage(text: string): void {
  if (spinner) spinner.stop();
  console.error(chalk.red(`\n✗ ${text}`));
}

export function newline(): void {
  if (spinner) spinner.stop();
  console.log();
}
