/**
 * Animation adapter: the only module that imports animejs, loaded on first use
 * and never under reduced motion. Components call these functions only.
 */

type Anime = typeof import('animejs');

declare global {
	interface Window {
		/** Set by the inline script in app.html; removes `html.motion` if JS stalls. */
		__motionFailsafe?: ReturnType<typeof setTimeout>;
	}
}

const REVEAL_MS = 300;
const REVEAL_STAGGER_MS = 40;
const TWEEN_MS = 240;

let anime: Promise<Anime> | null = null;

function loadAnime(): Promise<Anime> {
	anime ??= import('animejs');
	return anime;
}

/** True when the user asked for reduced motion (false during SSR). */
export function prefersReducedMotion(): boolean {
	return (
		typeof matchMedia !== 'undefined' && matchMedia('(prefers-reduced-motion: reduce)').matches
	);
}

/**
 * Tweens a number, calling `onUpdate` with integers. Under reduced motion calls
 * `onUpdate(to)` once.
 *
 * @returns cancel
 */
export function tweenNumber(
	from: number,
	to: number,
	onUpdate: (value: number) => void,
	ms: number = TWEEN_MS
): () => void {
	if (from === to || prefersReducedMotion()) {
		onUpdate(to);
		return () => {};
	}
	let cancelled = false;
	let cancelAnimation = () => {};
	loadAnime()
		.then(({ animate }) => {
			if (cancelled) return;
			const target = { value: from };
			const animation = animate(target, {
				value: to,
				duration: ms,
				ease: 'outCubic',
				onUpdate: () => onUpdate(Math.round(target.value)),
				onComplete: () => onUpdate(to)
			});
			cancelAnimation = () => animation.cancel();
		})
		.catch(() => onUpdate(to));
	return () => {
		cancelled = true;
		cancelAnimation();
	};
}

function stopFailsafe(): void {
	clearTimeout(window.__motionFailsafe);
}

function showAll(): void {
	document.documentElement.classList.remove('motion');
}

/** False once the failsafe or reduced motion removed `html.motion`: reveals are already visible. */
function revealsHidden(): boolean {
	return document.documentElement.classList.contains('motion');
}

/** Reveal targets of every section, so a jump past several sections is caught by any of them. */
const waiting = new Set<HTMLElement>();
let observer: IntersectionObserver | null = null;

function onIntersect(entries: IntersectionObserverEntry[]): void {
	// A jump (anchor link, End key) skips sections without them ever intersecting;
	// show those at once so scrolling back up finds them in place
	for (const el of waiting) {
		if (el.getBoundingClientRect().bottom > 0) continue;
		waiting.delete(el);
		observer?.unobserve(el);
		el.style.opacity = '1';
		el.style.transform = 'none';
	}
	const visible = entries.filter((e) => e.isIntersecting).map((e) => e.target as HTMLElement);
	if (visible.length === 0) return;
	for (const el of visible) {
		waiting.delete(el);
		observer?.unobserve(el);
	}
	// Never fade out content that is already showing
	if (!revealsHidden()) return;
	loadAnime()
		.then(({ animate, stagger, cubicBezier }) => {
			animate(visible, {
				opacity: [0, 1],
				translateY: [12, 0],
				duration: REVEAL_MS,
				delay: stagger(REVEAL_STAGGER_MS),
				ease: cubicBezier(0.2, 0.7, 0.2, 1)
			});
		})
		.catch(showAll);
}

/**
 * Reveals `[data-reveal]` descendants of `root` when 15% visible, staggered
 * 40ms, once. No-op under reduced motion (and removes `html.motion`).
 *
 * @returns cleanup
 */
export function revealOnScroll(root: HTMLElement): () => void {
	stopFailsafe();
	// After the failsafe fired (slow JS) the reveals are visible already; leave them be
	if (prefersReducedMotion() || !revealsHidden() || typeof IntersectionObserver === 'undefined') {
		showAll();
		return () => {};
	}
	observer ??= new IntersectionObserver(onIntersect, { threshold: 0.15 });
	const elements = [...root.querySelectorAll<HTMLElement>('[data-reveal]')];
	for (const el of elements) {
		waiting.add(el);
		observer.observe(el);
	}
	return () => {
		for (const el of elements) {
			waiting.delete(el);
			observer?.unobserve(el);
		}
	};
}
