import { chmodSync, mkdirSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import type { GeneratedProject } from './types.js';

/**
 * Writes a generated project to disk. Shell scripts (`*.sh`) are made
 * executable so `./setup.sh` works straight away.
 *
 * @param project - The generated project
 * @param outputDir - The directory to write into (created when missing)
 */
export function writeProject(project: GeneratedProject, outputDir: string): void {
	for (const file of project.files) {
		const fullPath = join(outputDir, file.path);
		mkdirSync(dirname(fullPath), { recursive: true });
		writeFileSync(fullPath, file.content, 'utf-8');
		if (file.path.endsWith('.sh')) chmodSync(fullPath, 0o755);
	}
	for (const file of project.binaryFiles) {
		const fullPath = join(outputDir, file.path);
		mkdirSync(dirname(fullPath), { recursive: true });
		writeFileSync(fullPath, file.data);
	}
}
