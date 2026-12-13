import type { FeatureId } from './types.js';

/** An informational note about the current feature selection. */
export interface FeatureNote {
	/** Stable identifier, usable as a key. */
	id: 'no-auth' | 'no-jobs' | 'audit-no-auth' | 'audit-no-admin' | 'storage-no-avatars';

	/** First sentence of the note, ending with a period. */
	title: string;

	/** The rest of the note; may be empty. `${title} ${text}` reads as one paragraph. */
	text: string;

	/** Optional one-click fix that turns on a feature. */
	action?: { label: string; addFeature: FeatureId };
}

/**
 * Explains gaps in a resolved feature set: what is missing and what it means
 * for the generated project.
 *
 * @param features - The resolved feature set (including `frontend` when it is on)
 * @returns Notes in display order; empty when nothing needs explaining
 */
export function computeNotes(features: Set<FeatureId>): FeatureNote[] {
	const notes: FeatureNote[] = [];

	if (!features.has('auth')) {
		notes.push({
			id: 'no-auth',
			title: 'No authentication.',
			text: features.has('frontend')
				? 'Every API endpoint is public. The frontend ships as a dashboard shell without sign-in, profile or settings pages.'
				: 'Every API endpoint is public.',
			action: { label: 'Add Authentication', addFeature: 'auth' }
		});
	}

	if (features.has('auth') && !features.has('jobs')) {
		notes.push({
			id: 'no-jobs',
			title: 'No background jobs.',
			text: 'Expired tokens are never cleaned up and emails are sent once, without retries.',
			action: { label: 'Add Background jobs', addFeature: 'jobs' }
		});
	}

	if (features.has('audit') && !features.has('auth')) {
		notes.push({
			id: 'audit-no-auth',
			title: 'Audit trail without Authentication.',
			text: 'Built-in events (sign-in, password change) need Authentication; you can still log your own events with AuditService.',
			action: { label: 'Add Authentication', addFeature: 'auth' }
		});
	}

	if (features.has('audit') && features.has('auth') && !features.has('admin')) {
		notes.push({
			id: 'audit-no-admin',
			title:
				"Users see their own activity, but there is no admin screen to browse everyone's audit events.",
			text: '',
			action: { label: 'Add Admin panel', addFeature: 'admin' }
		});
	}

	if (features.has('file-storage') && !features.has('avatars')) {
		notes.push({
			id: 'storage-no-avatars',
			title: 'File storage is ready for your own uploads.',
			text: 'Avatar uploads use it too.',
			action: { label: 'Add Avatar uploads', addFeature: 'avatars' }
		});
	}

	return notes;
}
