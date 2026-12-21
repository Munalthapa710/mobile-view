import chalk from 'chalk';
import type { Framework } from './detectFramework';

export function printHeader(): void {
  console.log();
  console.log(chalk.bold.cyan('╔════════════════════════════════════╗'));
  console.log(chalk.bold.cyan('║        Web Phone Preview           ║'));
  console.log(chalk.bold.cyan('╚════════════════════════════════════╝'));
  console.log();
}

export function printInfo(framework: Framework, localUrl: string, phoneUrl: string): void {
  if (framework) {
    console.log(`${chalk.bold('Framework:')}  ${chalk.green(framework)}`);
  }
  console.log(`${chalk.bold('Local URL:')}  ${chalk.blue(localUrl)}`);
  console.log(`${chalk.bold('Phone URL:')}  ${chalk.green(phoneUrl)}`);
  console.log();
}

export function printQrLabel(): void {
  console.log(chalk.bold('Scan this QR code with your phone:'));
  console.log();
}

export function printTips(framework: Framework): void {
  console.log();
  console.log(chalk.bold('Tips:'));
  console.log(`  ${chalk.yellow('•')} Make sure phone and laptop are on the same Wi-Fi network.`);

  const suggestion = getFrameworkSuggestion(framework);
  if (suggestion) {
    console.log(`  ${chalk.yellow('•')} To enable LAN access: ${chalk.cyan(suggestion)}`);
  } else {
    console.log(`  ${chalk.yellow('•')} Make sure your dev server is bound to 0.0.0.0`);
  }

  console.log(`  ${chalk.yellow('•')} ${chalk.bold('iPhone Safari:')} Safari supports camera QR scanning natively.`);
  console.log(`  ${chalk.yellow('•')} ${chalk.bold('Android Chrome:')} Use the camera app or Google Lens to scan.`);
  console.log();
}

export function printWarning(message: string): void {
  console.warn(`${chalk.yellow('⚠')} ${message}`);
}

export function printSuccess(message: string): void {
  console.log(`${chalk.green('✔')} ${message}`);
}

export function printJson(data: Record<string, unknown>): void {
  console.log(JSON.stringify(data, null, 2));
}

export function viteCommand(host = '0.0.0.0'): string {
  const npm = process.platform === 'win32' ? 'npm.cmd' : 'npm';
  return `${npm} run dev -- --host ${host}`;
}

export function getFrameworkSuggestion(framework: Framework): string | null {
  if (framework === 'vite') return viteCommand();
  if (framework === 'next') return 'next dev -H 0.0.0.0';
  if (framework === 'cra') return process.platform === 'win32'
    ? 'PowerShell: $env:HOST="0.0.0.0"; npm start'
    : 'HOST=0.0.0.0 npm start';
  return null;
}
