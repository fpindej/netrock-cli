import { describe, it, expect } from 'vitest';
import { getLayer, countByLayer, layers } from '../../src/engine/layers.js';
import { deriveNames } from '../../src/engine/naming.js';

const names = deriveNames('AcmeShop');

describe('getLayer', () => {
	it.each([
		['src/backend/AcmeShop.WebApi/Program.cs', 'webapi'],
		['src/backend/AcmeShop.Application/Identity/Constants/AppPermissions.cs', 'application'],
		['src/backend/AcmeShop.Infrastructure/Persistence/AcmeShopDbContext.cs', 'infrastructure'],
		['src/backend/AcmeShop.Domain/Entities/BaseEntity.cs', 'domain'],
		['src/backend/AcmeShop.Shared/Result.cs', 'domain'],
		['src/backend/AcmeShop.AppHost/Program.cs', 'aspire'],
		['src/backend/AcmeShop.ServiceDefaults/Extensions.cs', 'aspire'],
		['src/backend/HealthProbe/Program.cs', 'aspire'],
		['src/backend/tests/AcmeShop.Unit.Tests/SomeTests.cs', 'tests'],
		['src/frontend/src/app.html', 'frontend'],
		['src/frontend/CLAUDE.md', 'frontend'],
		['.claude/agents/engineer.md', 'claude'],
		['CLAUDE.md', 'claude'],
		['FILEMAP.md', 'claude'],
		['.mcp.json', 'claude'],
		['README.md', 'repo'],
		['src/backend/AcmeShop.slnx', 'repo'],
		['src/backend/Directory.Build.props', 'repo'],
		['docs/security.md', 'repo']
	] as const)('%s -> %s', (path, layer) => {
		expect(getLayer(path, names)).toBe(layer);
	});

	it('does not match another project prefix', () => {
		expect(getLayer('src/backend/Other.WebApi/Program.cs', names)).toBe('repo');
	});
});

describe('countByLayer', () => {
	it('counts every layer, including empty ones, in display order', () => {
		const counts = countByLayer(['README.md', 'CLAUDE.md', 'src/frontend/a.ts'], names);
		expect(Object.keys(counts)).toEqual(layers.map((l) => l.id));
		expect(counts).toMatchObject({ repo: 1, claude: 1, frontend: 1, webapi: 0 });
	});
});
