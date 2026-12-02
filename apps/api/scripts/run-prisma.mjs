import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import { createRequire } from 'node:module';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import dotenv from 'dotenv';

const scriptDir = path.dirname(fileURLToPath(import.meta.url));
const apiRoot = path.resolve(scriptDir, '..');
const repoRoot = path.resolve(apiRoot, '../..');

for (const envPath of [path.join(repoRoot, '.env'), path.join(apiRoot, '.env')]) {
  if (fs.existsSync(envPath)) {
    dotenv.config({ path: envPath, override: false });
  }
}

const require = createRequire(import.meta.url);
const prismaPkgDir = path.dirname(require.resolve('prisma/package.json'));
const prismaCli = path.join(prismaPkgDir, 'build', 'index.js');

const rawArgs = process.argv.slice(2);
// Handle npm eating `--name` when forwarded through workspace run scripts
const normalizedArgs =
  rawArgs[0] === 'migrate' &&
  rawArgs[1] === 'dev' &&
  rawArgs[2] &&
  !rawArgs[2].startsWith('-')
    ? ['migrate', 'dev', '--name', rawArgs[2], ...rawArgs.slice(3)]
    : rawArgs;

const result = spawnSync(process.execPath, [prismaCli, ...normalizedArgs], {
  cwd: apiRoot,
  stdio: 'inherit',
  env: process.env,
});

if (result.error) {
  console.error(result.error);
  process.exit(1);
}

process.exit(result.status ?? 1);
