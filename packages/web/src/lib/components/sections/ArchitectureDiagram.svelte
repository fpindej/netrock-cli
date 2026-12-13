<script lang="ts">
	interface Box {
		x: number;
		y: number;
		w: number;
		h: number;
		lines: string[];
	}

	interface Edge {
		d: string;
		label: string;
		x: number;
		y: number;
		anchor?: 'start' | 'end';
	}

	/** Outer services and clients; the API box and Hangfire are drawn separately. */
	const boxes: Box[] = [
		{ x: 60, y: 8, w: 160, h: 46, lines: ['Browser'] },
		{ x: 420, y: 8, w: 160, h: 46, lines: ['Other clients'] },
		{ x: 60, y: 128, w: 160, h: 46, lines: ['SvelteKit frontend'] },
		{ x: 40, y: 440, w: 160, h: 52, lines: ['PostgreSQL'] },
		{ x: 240, y: 440, w: 160, h: 52, lines: ['SMTP'] },
		{ x: 440, y: 440, w: 160, h: 52, lines: ['S3 storage', '(RustFS locally)'] }
	];

	const edges: Edge[] = [
		{ d: 'M140 54V124', label: 'pages and /api/*', x: 150, y: 95 },
		{ d: 'M140 174V244', label: '/api/* proxy, cookies', x: 150, y: 215 },
		{ d: 'M500 54V244', label: 'HTTP', x: 510, y: 155 },
		{ d: 'M100 372V436', label: 'EF Core', x: 110, y: 410 },
		{ d: 'M270 356L183 437', label: 'job storage', x: 220, y: 392, anchor: 'end' },
		{ d: 'M320 356V436', label: 'email (retries)', x: 330, y: 404 },
		{ d: 'M520 372V436', label: 'files', x: 530, y: 410 }
	];

	/** Baseline of line `i` of `n`, centred in a box. */
	function lineY(box: Box, i: number, n: number): number {
		return box.y + box.h / 2 + (i - (n - 1) / 2) * 18 + 5;
	}
</script>

<figure class="min-w-0">
	<!-- A scroll region must be focusable so keyboard users can scroll it -->
	<!-- svelte-ignore a11y_no_noninteractive_tabindex -->
	<div
		class="overflow-x-auto rounded-card"
		tabindex="0"
		role="region"
		aria-label="Architecture diagram, scrolls horizontally"
	>
		<svg
			viewBox="30 0 580 500"
			class="block h-auto w-full max-w-[580px] min-w-[520px]"
			role="img"
			aria-labelledby="architecture-caption"
			focusable="false"
		>
			<defs>
				<marker
					id="arch-arrow"
					viewBox="0 0 10 10"
					refX="9"
					refY="5"
					markerWidth="7"
					markerHeight="7"
					orient="auto-start-reverse"
				>
					<path d="M0 0L10 5L0 10z" class="fill-text-muted" />
				</marker>
			</defs>

			<!-- .NET API with Hangfire inside -->
			<rect
				x="40"
				y="248"
				width="560"
				height="124"
				rx="10"
				class="fill-accent-tint stroke-accent"
				stroke-width="1.5"
			/>
			<text x="60" y="276" class="fill-text font-sans text-[15px] font-semibold">.NET API</text>
			<text x="60" y="296" class="fill-text-secondary font-sans text-[13px]">
				WebApi, Application, Infrastructure, Domain
			</text>
			<rect
				x="240"
				y="310"
				width="160"
				height="46"
				rx="6"
				class="fill-surface stroke-border-control"
				stroke-width="1"
			/>
			<text
				x="320"
				y="338"
				text-anchor="middle"
				class="fill-text font-sans text-[14px] font-semibold"
			>
				Hangfire
			</text>

			{#each boxes as box (box.lines[0])}
				<rect
					x={box.x}
					y={box.y}
					width={box.w}
					height={box.h}
					rx="8"
					class="fill-surface stroke-border-control"
					stroke-width="1"
				/>
				{#each box.lines as line, i (line)}
					<text
						x={box.x + box.w / 2}
						y={lineY(box, i, box.lines.length)}
						text-anchor="middle"
						class={i === 0
							? 'fill-text font-sans text-[14px] font-semibold'
							: 'fill-text-secondary font-sans text-[13px]'}>{line}</text
					>
				{/each}
			{/each}

			{#each edges as edge (edge.label)}
				<path
					d={edge.d}
					class="stroke-text-muted"
					stroke-width="1.5"
					fill="none"
					marker-end="url(#arch-arrow)"
				/>
				<text
					x={edge.x}
					y={edge.y}
					text-anchor={edge.anchor ?? 'start'}
					class="fill-text-secondary font-mono text-[13px]">{edge.label}</text
				>
			{/each}
		</svg>
	</div>
	<figcaption id="architecture-caption" class="mt-6">
		<ol
			class="text-small text-text-secondary flex list-decimal flex-col gap-2 pl-5 marker:font-mono marker:text-text-muted"
		>
			<li>
				Browsers talk only to SvelteKit. Its /api/* route proxies calls to the API and forwards the
				auth cookies.
			</li>
			<li>Other clients, such as mobile apps or other backends, call the API directly.</li>
			<li>
				Hangfire runs inside the API process and stores its jobs in the same PostgreSQL database.
			</li>
			<li>
				Files go to S3-compatible storage (RustFS locally). Email goes over SMTP through a retried
				job.
			</li>
		</ol>
	</figcaption>
</figure>
