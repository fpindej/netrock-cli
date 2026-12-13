import { registerManifest } from '../features/manifest.js';

/** Registers the claude-skills feature manifest with Claude Code skills. */
export function registerClaudeSkillsManifest(): void {
	registerManifest({
		featureId: 'claude-skills',
		files: [
			{ path: '.claude/settings.local.json.example', templated: false },

			// Convention skill (preloaded by the security reviewer, not user-invocable)
			{ path: '.claude/skills/security-conventions/SKILL.md', templated: true },

			// Workflow skills
			{ path: '.claude/skills/verify/SKILL.md', templated: true },
			{ path: '.claude/skills/create-issue/SKILL.md', templated: false },
			{ path: '.claude/skills/create-pr/SKILL.md', templated: false },
			{ path: '.claude/skills/create-release/SKILL.md', templated: true },
			{ path: '.claude/skills/review-pr/SKILL.md', templated: true },
			{ path: '.claude/skills/review-dependabot/SKILL.md', templated: true },

			// Scaffolding skills
			{ path: '.claude/skills/new-endpoint/SKILL.md', templated: true },
			{ path: '.claude/skills/new-entity/SKILL.md', templated: true },
			{ path: '.claude/skills/new-page/SKILL.md', templated: true },
			{ path: '.claude/skills/polish-ui/SKILL.md', templated: true },
			{ path: '.claude/skills/add-aspire-dep/SKILL.md', templated: true },
			{ path: '.claude/skills/add-background-job/SKILL.md', templated: true },
			{ path: '.claude/skills/add-ci-area/SKILL.md', templated: true },
			{ path: '.claude/skills/add-email-template/SKILL.md', templated: true },
			{ path: '.claude/skills/add-env-var/SKILL.md', templated: true },
			{ path: '.claude/skills/add-permission/SKILL.md', templated: true },
			{ path: '.claude/skills/add-rate-limit/SKILL.md', templated: true },
			{ path: '.claude/skills/manage-file-storage/SKILL.md', templated: true },
			{ path: '.claude/skills/gen-types/SKILL.md', templated: true },
			{ path: '.claude/skills/gen-types/scripts/generate.sh', templated: true }
		]
	});
}
