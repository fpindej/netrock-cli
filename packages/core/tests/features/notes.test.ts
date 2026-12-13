import { describe, it, expect } from 'vitest';
import { computeNotes } from '../../src/features/notes.js';
import { resolveFeatures } from '../../src/graph/resolver.js';
import type { FeatureId } from '../../src/features/types.js';

const notesFor = (ids: FeatureId[]) => computeNotes(resolveFeatures(new Set(ids)));
const ids = (ids: FeatureId[]) => notesFor(ids).map((n) => n.id);

describe('computeNotes', () => {
	it('warns about public endpoints without auth', () => {
		const [note] = notesFor(['core']);
		expect(note?.id).toBe('no-auth');
		expect(`${note?.title} ${note?.text}`).toBe('No authentication. Every API endpoint is public.');
		expect(note?.action).toEqual({ label: 'Add Authentication', addFeature: 'auth' });
	});

	it('mentions the frontend shell when the frontend is on without auth', () => {
		const [note] = notesFor(['core', 'frontend']);
		expect(note?.text).toBe(
			'Every API endpoint is public. The frontend ships as a dashboard shell without sign-in, profile or settings pages.'
		);
	});

	it('notes missing jobs when auth is on', () => {
		expect(ids(['auth'])).toEqual(['no-jobs']);
		expect(ids(['auth', 'jobs'])).toEqual([]);
	});

	it('notes audit without auth and audit without admin', () => {
		expect(ids(['audit'])).toEqual(['no-auth', 'audit-no-auth']);
		expect(ids(['auth', 'jobs', 'audit'])).toEqual(['audit-no-admin']);
		expect(ids(['auth', 'jobs', 'admin'])).toEqual([]);
	});

	it('suggests avatars when file storage is on alone', () => {
		expect(ids(['auth', 'jobs', 'file-storage'])).toEqual(['storage-no-avatars']);
		expect(ids(['auth', 'jobs', 'avatars'])).toEqual([]);
	});

	it('every note reads as a paragraph and has an action', () => {
		const all = notesFor(['audit', 'file-storage', 'frontend']);
		for (const note of all) {
			expect(note.title.endsWith('.')).toBe(true);
			expect(note.action).toBeDefined();
		}
	});
});
