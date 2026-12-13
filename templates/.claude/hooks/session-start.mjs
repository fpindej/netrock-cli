#!/usr/bin/env node
// SessionStart hook (startup): reports missing prerequisites with the fix.
// Silent when everything is in place. Checks run in parallel, 5s each.

// @feature frontend
import { readFileSync, existsSync } from 'fs';
// @end
// @feature !frontend
import { readFileSync } from 'fs';
// @end
import { execFile } from 'child_process';
import { join } from 'path';
import { hookRoot } from './lib/repo.mjs';

let input = {};
try {
  input = JSON.parse(readFileSync(0, 'utf8'));
} catch {
  // No input - fall back to $CLAUDE_PROJECT_DIR
}

const root = hookRoot(input.cwd);
if (!root) process.exit(0);
// @feature frontend
const frontendDir = join(root, 'src/frontend');
// @end

const ok = (cmd, args, cwd) =>
  new Promise((done) => {
    execFile(cmd, args, { cwd, timeout: 5000 }, (err) => done(!err));
  });

const checks = [
  [
    ok('dotnet', ['--version'], root),
    '.NET SDK missing or not matching global.json - install the SDK version it pins.',
  ],
  // @feature frontend
  [
    ok('pnpm', ['--version'], existsSync(frontendDir) ? frontendDir : root),
    'pnpm missing - run: corepack enable (version pinned by packageManager in src/frontend/package.json).',
  ],
  [
    Promise.resolve(!existsSync(frontendDir) || existsSync(join(frontendDir, 'node_modules'))),
    'src/frontend/node_modules missing - run: cd src/frontend && pnpm install',
  ],
  // @end
  [
    ok('dotnet', ['tool', 'run', 'dotnet-ef', '--version'], root),
    'dotnet-ef not restored (local manifest .config/dotnet-tools.json) - run: dotnet tool restore',
  ],
  [ok('docker', ['info'], root), 'Docker not running - start Docker (Aspire and init-verify need it).'],
];

const results = await Promise.all(checks.map(([check]) => check));
// @feature frontend
if (!results[0]) results[3] = true; // no SDK: the dotnet-ef fix would not help yet
// @end
// @feature !frontend
if (!results[0]) results[1] = true; // no SDK: the dotnet-ef fix would not help yet
// @end
const missing = checks.filter((_, i) => !results[i]).map(([, fix]) => `- ${fix}`);

if (missing.length > 0) {
  console.log(`Environment check (${root}):\n${missing.join('\n')}`);
}
