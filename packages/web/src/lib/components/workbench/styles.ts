/** Shared class lists for workbench controls (tokens only, sized by pointer type). */

/** Text input: 40px on fine pointers, 44px on coarse. */
export const FIELD =
	'bg-raised border-border-control text-text placeholder:text-text-muted block w-full min-w-0 rounded-control border px-3 font-mono text-sm min-h-10 pointer-coarse:min-h-11 aria-invalid:border-danger transition-colors duration-(--duration-hover)';

/** Secondary button: transparent with a control border. */
export const SECONDARY =
	'border-border-control text-text hover:bg-raised inline-flex min-h-8 items-center justify-center gap-2 rounded-control border px-3 text-sm transition-colors duration-(--duration-hover) pointer-coarse:min-h-11';

/** Text button: accent text, underline on hover and focus. */
export const TEXT_BUTTON =
	'text-accent-text inline-flex min-h-8 items-center gap-1.5 rounded-control px-1 text-sm underline-offset-2 hover:underline focus-visible:underline pointer-coarse:min-h-11';
