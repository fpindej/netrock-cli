<script lang="ts">
	import { onDestroy } from 'svelte';
	import type { FeatureId, ProjectPorts, Superuser } from '@netrock/core';
	import type { SuperuserErrors } from '#lib/state/config.svelte.ts';
	import Icon from '../shell/Icon.svelte';
	import FieldError from './FieldError.svelte';
	import PortField from './PortField.svelte';
	import PortsTable from './PortsTable.svelte';
	import { idleReveal } from './idleReveal.ts';
	import { FIELD } from './styles.ts';

	interface Props {
		open: boolean;
		port: string;
		portError: string | null;
		base: number;
		ports: ProjectPorts;
		features: Set<FeatureId>;
		superuser: Superuser;
		superuserErrors: SuperuserErrors;
		showPortError: boolean;
		showSuperuserErrors: boolean;
		authOn: boolean;
		ontoggle: (open: boolean) => void;
		onport: (value: string) => void;
		onsuperuser: (value: Partial<Superuser>) => void;
		onrevealport: () => void;
		onrevealsuperuser: () => void;
	}

	let {
		open,
		port,
		portError,
		base,
		ports,
		features,
		superuser,
		superuserErrors,
		showPortError,
		showSuperuserErrors,
		authOn,
		ontoggle,
		onport,
		onsuperuser,
		onrevealport,
		onrevealsuperuser
	}: Props = $props();

	const emailTiming = idleReveal(() => onrevealsuperuser());
	const passwordTiming = idleReveal(() => onrevealsuperuser());
	onDestroy(() => {
		emailTiming.destroy();
		passwordTiming.destroy();
	});

	let emailError = $derived(showSuperuserErrors ? superuserErrors.email : null);
	let passwordError = $derived(showSuperuserErrors ? superuserErrors.password : null);

	function noSubmit(event: KeyboardEvent) {
		if (event.key === 'Enter') event.preventDefault();
	}
</script>

<details
	id="advanced"
	class="advanced border-border-subtle rounded-card border"
	{open}
	ontoggle={(event) => ontoggle(event.currentTarget.open)}
>
	<summary
		class="text-text hover:bg-raised flex min-h-10 cursor-pointer list-none items-center gap-2 rounded-card px-3 text-sm font-semibold pointer-coarse:min-h-11"
	>
		<Icon name="chevron-right" class="chevron text-text-muted" />
		Advanced: ports and dev superuser
	</summary>
	<div class="flex flex-col gap-5 px-3 pt-2 pb-4">
		<PortField
			value={port}
			error={portError}
			showError={showPortError}
			{base}
			onchange={onport}
			onreveal={onrevealport}
		/>
		<PortsTable {ports} {features} />

		{#if authOn}
			<div class="flex min-w-0 flex-col gap-4">
				<div class="min-w-0">
					<label for="superuser-email" class="text-text block text-sm font-semibold"
						>Dev superuser email</label
					>
					<input
						id="superuser-email"
						type="email"
						autocomplete="off"
						spellcheck="false"
						autocapitalize="off"
						value={superuser.email}
						aria-invalid={emailError ? 'true' : undefined}
						aria-describedby="superuser-help{emailError ? ' superuser-email-error' : ''}"
						class="{FIELD} mt-1.5"
						oninput={(event) => {
							onsuperuser({ email: event.currentTarget.value });
							emailTiming.oninput();
						}}
						onblur={emailTiming.onblur}
						onkeydown={noSubmit}
					/>
					<FieldError id="superuser-email-error" message={emailError} />
				</div>
				<div class="min-w-0">
					<label for="superuser-password" class="text-text block text-sm font-semibold"
						>Dev superuser password</label
					>
					<input
						id="superuser-password"
						type="text"
						autocomplete="off"
						spellcheck="false"
						autocapitalize="off"
						value={superuser.password}
						aria-invalid={passwordError ? 'true' : undefined}
						aria-describedby="superuser-help{passwordError ? ' superuser-password-error' : ''}"
						class="{FIELD} mt-1.5"
						oninput={(event) => {
							onsuperuser({ password: event.currentTarget.value });
							passwordTiming.oninput();
						}}
						onblur={passwordTiming.onblur}
						onkeydown={noSubmit}
					/>
					<FieldError id="superuser-password-error" message={passwordError} />
				</div>
				<p id="superuser-help" class="text-text-muted text-caption">
					Written only to appsettings.Development.json for local development. Never included in the
					share link.
				</p>
			</div>
		{:else}
			<p class="text-text-muted text-caption">No superuser without Authentication.</p>
		{/if}
	</div>
</details>

<style>
	.advanced summary::-webkit-details-marker {
		display: none;
	}

	.advanced :global(.chevron) {
		transition: transform var(--duration-state) var(--ease-enter);
	}

	.advanced[open] :global(.chevron) {
		transform: rotate(90deg);
	}
</style>
