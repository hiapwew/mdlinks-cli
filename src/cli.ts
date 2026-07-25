import { parseArgs } from 'node:util';
import { collectMarkdownFiles, checkFiles } from './checker.ts';

const USAGE = `Usage: mdlinks [options] <file-or-directory...>

Check relative links in Markdown files and report missing targets.

Options:
  -i, --ignore <prefix>  Skip link targets starting with this prefix (repeatable)
  -h, --help             Show this help
  -v, --version          Print version`;

async function run(paths: string[], ignorePrefixes: string[]): Promise<number> {
  const files: string[] = [];
  for (const input of paths) {
    try {
      const found = await collectMarkdownFiles(input);
      files.push(...found);
    } catch (error) {
      const message = error instanceof Error ? error.message : String(error);
      console.error(`mdlinks: cannot read ${input}: ${message}`);
      return 2;
    }
  }
  const result = await checkFiles(files, { ignorePrefixes });
  for (const issue of result.issues) {
    console.error(`${issue.file}:${issue.line}: ${issue.target} (${issue.reason})`);
  }
  console.log(`Checked ${result.checked} links in ${result.files} files; ${result.issues.length} missing, ${result.skipped} skipped.`);
  return result.issues.length > 0 ? 1 : 0;
}

async function main(argv: string[]): Promise<number> {
  const parsed = parseArgs({
    args: argv,
    allowPositionals: true,
    options: {
      ignore: { type: 'string', short: 'i', multiple: true },
      help: { type: 'boolean', short: 'h' },
      version: { type: 'boolean', short: 'v' },
    },
  });
  const { values, positionals } = parsed;
  if (values.help) {
    console.log(USAGE);
    return 0;
  }
  if (values.version) {
    console.log('0.1.0');
    return 0;
  }
  if (positionals.length === 0) {
    console.error(USAGE);
    return 2;
  }
  return run(positionals, values.ignore ?? []);
}

try {
  process.exitCode = await main(process.argv.slice(2));
} catch (error) {
  const message = error instanceof Error ? error.message : String(error);
  console.error(`mdlinks: ${message}`);
  process.exitCode = 2;
}
