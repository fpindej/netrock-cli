import { registerManifest } from '../features/manifest.js';

/** Registers the claude feature manifest with CLAUDE.md, FILEMAP.md, agents, rules, hooks, and the ship-pr workflow. */
export function registerClaudeManifest(): void {
	registerManifest({
		featureId: 'claude',
		files: [
			{ path: 'CLAUDE.md', templated: true },
			{ path: 'FILEMAP.md', templated: true },
			{ path: '.claude/README.md', templated: true },
			{ path: '.mcp.json', templated: true },
			{ path: 'docs/sessions/README.md', templated: false },

			// Settings (hook wiring + permissions)
			{ path: '.claude/settings.json', templated: true },

			// Hooks
			{ path: '.claude/hooks/session-start.mjs', templated: true },
			{ path: '.claude/hooks/validate-bash.mjs', templated: false },
			{ path: '.claude/hooks/validate-bash.test.mjs', templated: false },
			{ path: '.claude/hooks/auto-format.mjs', templated: true },
			{ path: '.claude/hooks/stop-quality-gate.mjs', templated: false },
			{ path: '.claude/hooks/lib/repo.mjs', templated: false },

			// Path-scoped rules
			{ path: '.claude/rules/backend.md', templated: true },
			{ path: '.claude/rules/frontend.md', templated: true },
			{ path: '.claude/rules/infra.md', templated: true },

			// Agents
			{ path: '.claude/agents/engineer.md', templated: true },
			{ path: '.claude/agents/backend-reviewer.md', templated: true },
			{ path: '.claude/agents/frontend-reviewer.md', templated: true },
			{ path: '.claude/agents/devops-reviewer.md', templated: true },
			{ path: '.claude/agents/security-reviewer.md', templated: true },
			{ path: '.claude/agents/ux-designer.md', templated: true },
			{ path: '.claude/agents/tech-writer.md', templated: false },

			// Workflows
			{ path: '.claude/workflows/ship-pr.js', templated: true }
		]
	});
}
