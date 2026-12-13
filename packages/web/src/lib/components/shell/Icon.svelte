<script lang="ts" module>
	export type IconName =
		| 'check'
		| 'lock'
		| 'link'
		| 'chevron-down'
		| 'chevron-right'
		| 'copy'
		| 'download'
		| 'external'
		| 'github'
		| 'menu'
		| 'close'
		| 'info'
		| 'warning'
		| 'folder'
		| 'file'
		| 'plus'
		| 'minus'
		| 'undo'
		| 'search';

	/** Stroke paths on a 24 grid; `github` is a filled mark. */
	const PATHS: Record<IconName, string> = {
		check: 'M5 12.5l4.5 4.5L19 7.5',
		lock: 'M6 11h12v9H6zM8.5 11V8a3.5 3.5 0 0 1 7 0v3',
		link: 'M10 14a4 4 0 0 0 5.66 0l3-3a4 4 0 0 0-5.66-5.66l-1 1M14 10a4 4 0 0 0-5.66 0l-3 3a4 4 0 0 0 5.66 5.66l1-1',
		'chevron-down': 'M6 9l6 6 6-6',
		'chevron-right': 'M9 6l6 6-6 6',
		copy: 'M9 9h10v10H9zM5 15V5h10',
		download: 'M12 4v11M7 10.5l5 5 5-5M5 19.5h14',
		external: 'M14 5h5v5M19 5l-8 8M17 14v5H5V7h5',
		github: '',
		menu: 'M4 7h16M4 12h16M4 17h16',
		close: 'M6 6l12 12M18 6L6 18',
		info: 'M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18zM12 11v5M12 8h.01',
		warning: 'M12 4l9 16H3zM12 10v4M12 17h.01',
		folder: 'M3.5 6.5h6l2 2h9v10h-17z',
		file: 'M6 3.5h8l4 4v13H6zM14 3.5v4h4',
		plus: 'M12 5v14M5 12h14',
		minus: 'M5 12h14',
		undo: 'M9 14L4 9l5-5M4 9h10.5a5.5 5.5 0 0 1 0 11H11',
		search: 'M11 18a7 7 0 1 0 0-14 7 7 0 0 0 0 14zM20 20l-4-4'
	};

	const GITHUB =
		'M12 2C6.48 2 2 6.58 2 12.23c0 4.52 2.87 8.35 6.84 9.71.5.1.68-.22.68-.49l-.01-1.71c-2.78.62-3.37-1.37-3.37-1.37-.46-1.19-1.11-1.5-1.11-1.5-.91-.64.07-.63.07-.63 1 .07 1.53 1.06 1.53 1.06.89 1.57 2.34 1.12 2.91.85.09-.66.35-1.12.63-1.37-2.22-.26-4.56-1.14-4.56-5.07 0-1.12.39-2.04 1.03-2.76-.1-.26-.45-1.3.1-2.71 0 0 .84-.28 2.75 1.05a9.38 9.38 0 0 1 5 0c1.91-1.33 2.75-1.05 2.75-1.05.55 1.41.2 2.45.1 2.71.64.72 1.03 1.64 1.03 2.76 0 3.94-2.34 4.81-4.57 5.06.36.32.68.94.68 1.9l-.01 2.82c0 .27.18.6.69.49A10.2 10.2 0 0 0 22 12.23C22 6.58 17.52 2 12 2z';
</script>

<script lang="ts">
	interface Props {
		name: IconName;
		size?: 16 | 20;
		/** Accessible name; without it the icon is decorative. */
		label?: string;
		class?: string;
	}

	let { name, size = 16, label, class: className = '' }: Props = $props();
</script>

<svg
	class="shrink-0 {className}"
	width={size}
	height={size}
	viewBox="0 0 24 24"
	fill={name === 'github' ? 'currentColor' : 'none'}
	stroke={name === 'github' ? 'none' : 'currentColor'}
	stroke-width="1.75"
	stroke-linecap="round"
	stroke-linejoin="round"
	role={label ? 'img' : undefined}
	aria-label={label}
	aria-hidden={label ? undefined : 'true'}
	focusable="false"
>
	<path d={name === 'github' ? GITHUB : PATHS[name]} />
</svg>
