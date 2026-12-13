#!/usr/bin/env tsx
/**
 * Matrix verifier: generates projects for many feature combinations and checks
 * that each one builds and passes its tests, exactly like the generated CI would.
 *
 * Per combination:
 *   - generate (unique base port per combination, starting at 14100)
 *   - YAML check of the generated .github files (ruby or python3 with PyYAML; skipped if neither)
 *   - dotnet build + dotnet test (Release)
 *   - with the frontend: pnpm install --frozen-lockfile, then lint, check, test and build
 *
 * Usage:
 *   pnpm --filter @netrock/core build
 *   pnpm tsx scripts/audit.ts [--list] [--only <name,...>] [--jobs <n>] [--keep] [--out <dir>]
 *
 * Passing projects are deleted unless --keep is given; failing ones stay for inspection.
 * Step logs and summary.json are written to the output directory.
 */
import { resolve, join, relative, isAbsolute } from 'node:path';
import {
	existsSync,
	mkdirSync,
	readFileSync,
	readdirSync,
	realpathSync,
	rmSync,
	writeFileSync,
	copyFileSync,
	createWriteStream
} from 'node:fs';
import { spawn, spawnSync } from 'node:child_process';
import { tmpdir } from 'node:os';
import { parseArgs } from 'node:util';
import {
	generateProject,
	registerAllManifests,
	resolveFeatures,
	getCascadeRemovals,
	featureDefinitions,
	presets
} from '@netrock/core';
import { createFsSource, writeProject } from '@netrock/core/node';
import type { FeatureId } from '@netrock/core';

const PROJECT_NAME = 'AuditApp';
const FIRST_PORT = 14100;
const PORT_STRIDE = 20;
const REPO_ROOT = resolve(import.meta.dirname!, '..');
const TEMPLATES_DIR = join(REPO_ROOT, 'templates');

const DOTNET_ENV = {
	DOTNET_NOLOGO: '1',
	DOTNET_CLI_TELEMETRY_OPTOUT: '1',
	MSBUILDDISABLENODEREUSE: '1',
	DOTNET_CLI_USE_MSBUILD_SERVER: '0'
};
const PNPM_ENV = { CI: 'true', COREPACK_ENABLE_DOWNLOAD_PROMPT: '0' };

// ---------------------------------------------------------------------------
// Combinations
// ---------------------------------------------------------------------------

interface Combo {
	name: string;
	features: FeatureId[];
	options?: Record<string, string[]>;
}

interface ResolvedCombo {
	name: string;
	features: FeatureId[];
	options: Map<FeatureId, Set<string>>;
	port: number;
	frontend: boolean;
}

const optional = featureDefinitions.filter((f) => !f.required).map((f) => f.id);
const allOptions: Record<string, string[]> = {};
for (const def of featureDefinitions) {
	if (def.options) allOptions[def.id] = def.options.map((o) => o.id);
}

function buildCombos(): Combo[] {
	const combos: Combo[] = [];

	// Every preset, with and without the frontend
	for (const preset of presets) {
		const options = preset.featureOptions as Record<string, string[]> | undefined;
		combos.push({ name: `preset-${preset.id}`, features: preset.features, options });
		combos.push({
			name: `preset-${preset.id}-frontend`,
			features: [...preset.features, 'frontend'],
			options
		});
	}

	// Each optional feature on top of core (dependencies resolve automatically)
	for (const id of optional) {
		combos.push({ name: `single-${id}`, features: ['core', id] });
	}

	// Leave-one-out: everything (every option, frontend on) minus one feature and its dependents
	const everything = new Set<FeatureId>(featureDefinitions.map((f) => f.id));
	combos.push({ name: 'all', features: [...everything], options: allOptions });
	for (const id of optional) {
		const removed = new Set([id, ...getCascadeRemovals(id, everything)]);
		combos.push({
			name: `all-minus-${id}`,
			features: [...everything].filter((f) => !removed.has(f)),
			options: allOptions
		});
	}

	// OAuth with a single provider (a default one and an opt-in one)
	combos.push({
		name: 'oauth-google-only',
		features: ['core', 'auth', 'oauth'],
		options: { oauth: ['google'] }
	});
	combos.push({
		name: 'oauth-discord-only-frontend',
		features: ['core', 'auth', 'oauth', 'frontend'],
		options: { oauth: ['discord'] }
	});

	// Hand-picked combinations that caught gating bugs before
	const curated: [string, FeatureId[]][] = [
		['auth-frontend', ['core', 'auth', 'frontend']],
		['auth-2fa-frontend', ['core', 'auth', '2fa', 'frontend']],
		['auth-captcha-frontend', ['core', 'auth', 'captcha', 'frontend']],
		['auth-avatars-frontend', ['core', 'auth', 'avatars', 'frontend']],
		['auth-admin-frontend', ['core', 'auth', 'admin', 'frontend']],
		['auth-admin-2fa-oauth', ['core', 'auth', 'admin', '2fa', 'oauth']],
		['auth-jobs', ['core', 'auth', 'jobs']],
		['auth-audit', ['core', 'auth', 'audit']],
		['jobs-frontend', ['core', 'jobs', 'frontend']],
		['jobs-audit', ['core', 'jobs', 'audit']],
		['audit-frontend', ['core', 'audit', 'frontend']],
		['file-storage-frontend', ['core', 'file-storage', 'frontend']],
		['email-frontend', ['core', 'email', 'frontend']],
		['auth-2fa-jobs', ['core', 'auth', '2fa', 'jobs']],
		['auth-oauth-jobs', ['core', 'auth', 'oauth', 'jobs']],
		['auth-captcha-audit', ['core', 'auth', 'captcha', 'audit']],
		['claude-only', ['core', 'claude']],
		// From the previous audit list (duplicates collapse when resolved)
		['standard-no-claude', ['core', 'auth', 'jobs', 'audit', 'admin']],
		['standard-no-claude-frontend', ['core', 'auth', 'jobs', 'audit', 'admin', 'frontend']],
		['auth-2fa-oauth', ['core', 'auth', '2fa', 'oauth']],
		['auth-oauth-frontend', ['core', 'auth', 'oauth', 'frontend']],
		['auth-avatars', ['core', 'auth', 'file-storage', 'avatars']],
		['auth-captcha', ['core', 'auth', 'captcha']],
		['jobs-only', ['core', 'jobs']],
		['file-storage-only', ['core', 'file-storage']],
		['audit-only', ['core', 'audit']],
		[
			'full-no-claude',
			[
				'core',
				'auth',
				'2fa',
				'oauth',
				'captcha',
				'jobs',
				'file-storage',
				'avatars',
				'audit',
				'admin'
			]
		],
		[
			'full-no-claude-frontend',
			[
				'core',
				'auth',
				'2fa',
				'oauth',
				'captcha',
				'jobs',
				'file-storage',
				'avatars',
				'audit',
				'admin',
				'frontend'
			]
		]
	];
	for (const [name, features] of curated) combos.push({ name, features });

	return combos;
}

/** Resolves dependencies, drops combinations that resolve to an already listed set, assigns ports. */
function resolveCombos(combos: Combo[]): ResolvedCombo[] {
	const seen = new Map<string, string>();
	const result: ResolvedCombo[] = [];
	for (const combo of combos) {
		const features = [...resolveFeatures(new Set(combo.features))].sort();
		const options = new Map<FeatureId, Set<string>>();
		for (const [id, opts] of Object.entries(combo.options ?? {})) {
			if (features.includes(id as FeatureId)) options.set(id as FeatureId, new Set(opts));
		}
		const key = JSON.stringify([features, [...options].map(([k, v]) => [k, [...v].sort()])]);
		if (seen.has(key)) continue;
		seen.set(key, combo.name);
		result.push({
			name: combo.name,
			features,
			options,
			port: FIRST_PORT + result.length * PORT_STRIDE,
			frontend: features.includes('frontend')
		});
	}
	return result;
}

// ---------------------------------------------------------------------------
// Running commands
// ---------------------------------------------------------------------------

type Status = 'pass' | 'fail' | 'skip';

interface StepResult {
	status: Status;
	durationMs: number;
	command?: string;
	log?: string;
	detail?: string;
}

interface ComboResult {
	name: string;
	features: FeatureId[];
	options: Record<string, string[]>;
	port: number;
	dir: string;
	ok: boolean;
	warnings: string[];
	steps: Record<string, StepResult>;
}

function runCommand(
	command: string,
	args: string[],
	cwd: string,
	logPath: string,
	env: Record<string, string>,
	timeoutMs: number
): Promise<{ ok: boolean; output: string }> {
	return new Promise((done) => {
		const log = createWriteStream(logPath);
		log.write(`$ ${command} ${args.join(' ')}\n(cwd: ${cwd})\n\n`);
		let output = '';
		const child = spawn(command, args, {
			cwd,
			env: { ...process.env, ...env },
			stdio: ['ignore', 'pipe', 'pipe']
		});
		const collect = (chunk: Buffer) => {
			const text = chunk.toString('utf-8');
			output += text;
			if (output.length > 2_000_000) output = output.slice(-1_000_000);
			log.write(text);
		};
		child.stdout.on('data', collect);
		child.stderr.on('data', collect);
		const timer = setTimeout(() => {
			output += `\n[audit] timed out after ${Math.round(timeoutMs / 1000)}s\n`;
			child.kill('SIGKILL');
		}, timeoutMs);
		child.on('error', (err) => {
			output += `\n[audit] ${err.message}\n`;
		});
		child.on('close', (code) => {
			clearTimeout(timer);
			log.end(`\n[exit ${code ?? 'signal'}]\n`);
			done({ ok: code === 0, output });
		});
	});
}

function errorLines(output: string, pattern: RegExp, max = 10): string {
	return output
		.split('\n')
		.filter((l) => pattern.test(l))
		.slice(0, max)
		.map((l) => l.trim())
		.join('\n');
}

// ---------------------------------------------------------------------------
// YAML validation
// ---------------------------------------------------------------------------

type YamlChecker = { command: string; args: (file: string) => string[] } | null;

function findYamlChecker(): YamlChecker {
	const ruby = spawnSync('ruby', ['-ryaml', '-e', '1'], { stdio: 'ignore' });
	if (ruby.status === 0) {
		return { command: 'ruby', args: (file) => ['-ryaml', '-e', 'YAML.load_file(ARGV[0])', file] };
	}
	const python = spawnSync('python3', ['-c', 'import yaml'], { stdio: 'ignore' });
	if (python.status === 0) {
		return {
			command: 'python3',
			args: (file) => ['-c', 'import sys, yaml; yaml.safe_load(open(sys.argv[1]))', file]
		};
	}
	return null;
}

function listYamlFiles(dir: string): string[] {
	if (!existsSync(dir)) return [];
	return readdirSync(dir, { withFileTypes: true, recursive: true })
		.filter((e) => e.isFile() && /\.ya?ml$/.test(e.name))
		.map((e) => join(e.parentPath, e.name));
}

// ---------------------------------------------------------------------------
// One combination
// ---------------------------------------------------------------------------

interface Context {
	outBase: string;
	logDir: string;
	keep: boolean;
	yaml: YamlChecker;
	source: ReturnType<typeof createFsSource>;
}

async function auditCombo(combo: ResolvedCombo, ctx: Context, label: string): Promise<ComboResult> {
	const dir = join(ctx.outBase, combo.name);
	const result: ComboResult = {
		name: combo.name,
		features: combo.features,
		options: Object.fromEntries([...combo.options].map(([k, v]) => [k, [...v]])),
		port: combo.port,
		dir,
		ok: false,
		warnings: [],
		steps: {}
	};
	const say = (text: string) => console.log(`${label} ${combo.name}: ${text}`);

	async function step(
		name: string,
		command: string,
		args: string[],
		cwd: string,
		env: Record<string, string>,
		timeoutMs: number,
		errorPattern: RegExp
	): Promise<{ ok: boolean; output: string }> {
		const started = Date.now();
		const logPath = join(ctx.logDir, `${combo.name}.${name}.log`);
		const run = await runCommand(command, args, cwd, logPath, env, timeoutMs);
		result.steps[name] = {
			status: run.ok ? 'pass' : 'fail',
			durationMs: Date.now() - started,
			command: `${command} ${args.join(' ')}`,
			log: logPath,
			detail: run.ok ? undefined : errorLines(run.output, errorPattern) || run.output.slice(-2000)
		};
		say(`${name} ${run.ok ? 'PASS' : 'FAIL'} (${Math.round((Date.now() - started) / 1000)}s)`);
		return run;
	}

	function skip(name: string, reason: string): void {
		result.steps[name] = { status: 'skip', durationMs: 0, detail: reason };
	}

	// 1. Generate
	const genStart = Date.now();
	try {
		rmSync(dir, { recursive: true, force: true });
		const project = generateProject(
			{
				projectName: PROJECT_NAME,
				features: new Set(combo.features),
				featureOptions: combo.options,
				basePort: combo.port
			},
			ctx.source
		);
		writeProject(project, dir);
		result.steps.generate = {
			status: 'pass',
			durationMs: Date.now() - genStart,
			detail: `${project.summary.totalFiles} files`
		};
	} catch (err: unknown) {
		result.steps.generate = {
			status: 'fail',
			durationMs: Date.now() - genStart,
			detail: err instanceof Error ? err.message : String(err)
		};
		say('generate FAIL');
		return result;
	}

	// 2. YAML of the generated GitHub files
	const yamlFiles = listYamlFiles(join(dir, '.github'));
	if (!ctx.yaml) {
		skip('yaml', 'no YAML parser found (ruby, or python3 with PyYAML)');
	} else if (yamlFiles.length === 0) {
		skip('yaml', 'no .github YAML files');
	} else {
		const started = Date.now();
		const failures: string[] = [];
		for (const file of yamlFiles) {
			const check = spawnSync(ctx.yaml.command, ctx.yaml.args(file), { encoding: 'utf-8' });
			if (check.status !== 0) {
				failures.push(`${relative(dir, file)}: ${(check.stderr || '').trim().split('\n')[0]}`);
			}
		}
		result.steps.yaml = {
			status: failures.length === 0 ? 'pass' : 'fail',
			durationMs: Date.now() - started,
			detail: failures.length === 0 ? `${yamlFiles.length} files` : failures.join('\n')
		};
	}

	// 3. Backend
	const slnx = `src/backend/${PROJECT_NAME}.slnx`;
	const build = await step(
		'dotnet-build',
		'dotnet',
		['build', slnx, '-c', 'Release', '--nologo'],
		dir,
		DOTNET_ENV,
		20 * 60_000,
		/error /
	);
	if (build.ok) {
		if (build.output.includes('CS9113')) {
			result.warnings.push('CS9113: unused constructor parameter (broken feature gating)');
		}
		await step(
			'dotnet-test',
			'dotnet',
			['test', slnx, '-c', 'Release', '--no-build', '--nologo'],
			dir,
			DOTNET_ENV,
			20 * 60_000,
			/Failed |error /
		);
	} else {
		skip('dotnet-test', 'build failed');
	}

	// 4. Frontend: the same commands the generated CI runs
	const frontendSteps: [string, string[]][] = [
		['frontend-lint', ['run', 'lint']],
		['frontend-check', ['run', 'check']],
		['frontend-test', ['test']],
		['frontend-build', ['run', 'build']]
	];
	if (combo.frontend) {
		const fe = join(dir, 'src', 'frontend');
		if (!existsSync(join(fe, 'pnpm-lock.yaml'))) {
			result.steps['frontend-install'] = {
				status: 'fail',
				durationMs: 0,
				detail: 'src/frontend/pnpm-lock.yaml is missing: --frozen-lockfile cannot run'
			};
		} else {
			const install = await step(
				'frontend-install',
				'pnpm',
				['install', '--frozen-lockfile'],
				fe,
				PNPM_ENV,
				15 * 60_000,
				/ERR|error/i
			);
			if (install.ok) {
				if (existsSync(join(fe, '.env.test'))) {
					copyFileSync(join(fe, '.env.test'), join(fe, '.env'));
				}
				for (const [name, args] of frontendSteps) {
					await step(name, 'pnpm', args, fe, PNPM_ENV, 15 * 60_000, /error|fail/i);
				}
			}
		}
		for (const [name] of frontendSteps) {
			if (!result.steps[name]) skip(name, 'install failed');
		}
	}

	result.ok = Object.values(result.steps).every((s) => s.status !== 'fail');
	if (result.ok && !ctx.keep) rmSync(dir, { recursive: true, force: true });
	say(result.ok ? (result.warnings.length > 0 ? 'WARN' : 'PASS') : 'FAIL');
	return result;
}

// ---------------------------------------------------------------------------
// Aspire CLI bundle
// ---------------------------------------------------------------------------

/** Provisions the Aspire CLI bundle once, so parallel AppHost builds do not race to download it. */
function provisionAspire(outBase: string): void {
	const props = readFileSync(join(TEMPLATES_DIR, 'src/backend/Directory.Packages.props'), 'utf-8');
	const version = /Include="Aspire\.Hosting\.AppHost" Version="([^"]+)"/.exec(props)?.[1];
	if (!version) {
		console.log('Aspire version not found in Directory.Packages.props; skipping provisioning');
		return;
	}
	console.log(`Provisioning the Aspire CLI bundle ${version}...`);
	const run = spawnSync('dotnet', ['dnx', '--yes', `aspire.cli@${version}`, '--', 'setup'], {
		cwd: outBase,
		env: { ...process.env, ...DOTNET_ENV },
		encoding: 'utf-8',
		timeout: 10 * 60_000
	});
	if (run.status !== 0) {
		console.log('  Aspire provisioning failed; AppHost builds will try on their own:');
		console.log(`  ${(run.stderr || run.stdout || '').trim().split('\n').slice(-5).join('\n  ')}`);
	}
}

// ---------------------------------------------------------------------------
// Main
// ---------------------------------------------------------------------------

async function main(): Promise<void> {
	const { values } = parseArgs({
		options: {
			only: { type: 'string' },
			list: { type: 'boolean', default: false },
			jobs: { type: 'string', default: '2' },
			keep: { type: 'boolean', default: false },
			out: { type: 'string', default: join(tmpdir(), 'netrock-audit') },
			help: { type: 'boolean', short: 'h', default: false }
		}
	});

	if (values.help) {
		console.log(
			'Usage: pnpm tsx scripts/audit.ts [--list] [--only <name,...>] [--jobs <n>] [--keep] [--out <dir>]'
		);
		return;
	}

	let combos = resolveCombos(buildCombos());

	if (values.only) {
		const wanted = values.only
			.split(',')
			.map((n) => n.trim())
			.filter(Boolean);
		const known = new Set(combos.map((c) => c.name));
		const unknown = wanted.filter((n) => !known.has(n));
		if (unknown.length > 0) {
			console.error(`Unknown combination(s): ${unknown.join(', ')}. Run with --list.`);
			process.exit(2);
		}
		combos = combos.filter((c) => wanted.includes(c.name));
	}

	if (values.list) {
		for (const c of combos) {
			const opts = [...c.options].map(([k, v]) => ` ${k}:${[...v].join(',')}`).join('');
			console.log(`${c.name.padEnd(32)} port ${c.port}  ${c.features.join(',')}${opts}`);
		}
		console.log(`\n${combos.length} combination(s)`);
		return;
	}

	const jobs = Number(values.jobs);
	if (!Number.isInteger(jobs) || jobs < 1) {
		console.error('--jobs must be a positive whole number');
		process.exit(2);
	}

	// Outside the pnpm workspace, so the frontend install uses its own lockfile
	const requestedOut = resolve(values.out);
	const rel = relative(REPO_ROOT, requestedOut);
	if (rel === '' || (!rel.startsWith('..') && !isAbsolute(rel))) {
		console.error('--out must be outside the netrock-cli repository (pnpm workspace)');
		process.exit(2);
	}
	mkdirSync(requestedOut, { recursive: true });
	// Canonical path: macOS /tmp -> /private/tmp confuses MSBuild static web assets
	const outBase = realpathSync(requestedOut);
	const logDir = join(outBase, 'logs');
	mkdirSync(logDir, { recursive: true });

	registerAllManifests();
	const ctx: Context = {
		outBase,
		logDir,
		keep: values.keep,
		yaml: findYamlChecker(),
		source: createFsSource(TEMPLATES_DIR)
	};
	if (!ctx.yaml)
		console.log('No YAML parser found (ruby, or python3 with PyYAML): YAML checks skipped');

	provisionAspire(outBase);

	console.log(`Auditing ${combos.length} combination(s) with ${jobs} job(s) in ${outBase}\n`);
	const started = Date.now();
	const results: ComboResult[] = new Array(combos.length);
	let next = 0;
	async function worker(): Promise<void> {
		while (next < combos.length) {
			const index = next++;
			const combo = combos[index];
			if (!combo) return;
			results[index] = await auditCombo(combo, ctx, `[${index + 1}/${combos.length}]`);
		}
	}
	await Promise.all(Array.from({ length: Math.min(jobs, combos.length) }, () => worker()));

	// Summary
	const failed = results.filter((r) => !r.ok);
	const warned = results.filter((r) => r.ok && r.warnings.length > 0);
	const summaryPath = join(outBase, 'summary.json');
	writeFileSync(
		summaryPath,
		JSON.stringify(
			{
				startedAt: new Date(started).toISOString(),
				durationMs: Date.now() - started,
				passed: results.length - failed.length,
				failed: failed.length,
				results
			},
			null,
			'\t'
		) + '\n'
	);

	console.log(`\n${'='.repeat(60)}\nAUDIT SUMMARY\n${'='.repeat(60)}`);
	for (const r of results) {
		const status = !r.ok ? 'FAIL' : r.warnings.length > 0 ? 'WARN' : 'PASS';
		const steps = Object.entries(r.steps)
			.map(([name, s]) => `${name}:${s.status}`)
			.join(' ');
		console.log(`${status}  ${r.name.padEnd(32)} ${steps}`);
		for (const w of r.warnings) console.log(`      warning: ${w}`);
		for (const [name, s] of Object.entries(r.steps)) {
			if (s.status !== 'fail') continue;
			console.log(`      ${name} failed${s.log ? ` (log: ${s.log})` : ''}`);
			if (s.detail) console.log(s.detail.replace(/^/gm, '        '));
		}
	}
	console.log(
		`\n${results.length - failed.length}/${results.length} passed` +
			(warned.length > 0 ? `, ${warned.length} with warnings` : '') +
			` in ${Math.round((Date.now() - started) / 60_000)} min`
	);
	console.log(`Summary: ${summaryPath}`);
	process.exit(failed.length > 0 ? 1 : 0);
}

main().catch((err: unknown) => {
	console.error(err);
	process.exit(1);
});
