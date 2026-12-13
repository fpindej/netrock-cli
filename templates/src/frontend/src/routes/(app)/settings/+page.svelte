<!-- @feature auth -->
<script lang="ts">
	import { PageHeader } from '$lib/components/common';
	// @feature oauth
	import {
		ChangePasswordForm,
		SetPasswordForm,
		// @feature audit
		DeleteAccountDialog,
		// @end
		// @feature !audit
		// @feature 2fa
		DeleteAccountDialog,
		// @end
		// @feature !2fa
		DeleteAccountDialog
		// @end
		// @end
		// @feature audit
		// @feature 2fa
		ActivityLog,
		// @end
		// @feature !2fa
		ActivityLog
		// @end
		// @end
		// @feature 2fa
		TwoFactorCard
		// @end
	} from '$lib/components/settings';
	// @end
	// @feature !oauth
	// @feature audit
	// @feature 2fa
	import {
		ChangePasswordForm,
		DeleteAccountDialog,
		ActivityLog,
		TwoFactorCard
	} from '$lib/components/settings';
	// @end
	// @feature !2fa
	import { ChangePasswordForm, DeleteAccountDialog, ActivityLog } from '$lib/components/settings';
	// @end
	// @end
	// @feature !audit
	// @feature 2fa
	import { ChangePasswordForm, DeleteAccountDialog, TwoFactorCard } from '$lib/components/settings';
	// @end
	// @feature !2fa
	import { ChangePasswordForm, DeleteAccountDialog } from '$lib/components/settings';
	// @end
	// @end
	// @end
	// @feature oauth
	import { ConnectedAccountsCard } from '$lib/components/oauth';
	// @end
	import * as Card from '$lib/components/ui/card';
	import { Button } from '$lib/components/ui/button';
	import * as m from '$lib/paraglide/messages';
	// @feature 2fa
	import type { PageData } from './$types';

	let { data }: { data: PageData } = $props();
	// @end
	// @feature !2fa
	// @feature oauth
	import type { PageData } from './$types';

	let { data }: { data: PageData } = $props();
	// @end
	// @end

	// @feature 2fa
	let twoFactorEnabled = $state(data.user.twoFactorEnabled ?? false);
	// @end
	// @feature oauth
	let hasPassword = $state(data.user.hasPassword !== false);
	let linkedProviders = $state(data.user.linkedProviders ?? []);
	// @end
	let deleteDialogOpen = $state(false);
</script>

<svelte:head>
	<title>{m.meta_titleTemplate({ title: m.meta_settings_title() })}</title>
	<meta name="description" content={m.meta_settings_description()} />
</svelte:head>

<div class="space-y-6">
	<PageHeader title={m.settings_title()} description={m.settings_description()} />
	<div class="space-y-8">
		<!-- @feature oauth -->
		{#if hasPassword}
			<ChangePasswordForm />
		{:else}
			<SetPasswordForm onPasswordSet={() => (hasPassword = true)} />
		{/if}
		<!-- @end -->
		<!-- @feature !oauth -->
		<ChangePasswordForm />
		<!-- @end -->
		<!-- @feature 2fa -->

		<TwoFactorCard bind:twoFactorEnabled />
		<!-- @end -->
		<!-- @feature oauth -->

		<ConnectedAccountsCard bind:linkedProviders {hasPassword} />
		<!-- @end -->
		<!-- @feature audit -->

		<ActivityLog />
		<!-- @end -->

		<div class="space-y-4">
			<h4 class="text-sm font-medium text-destructive">{m.common_dangerZone()}</h4>
			<Card.Root class="border-destructive/50">
				<Card.Header>
					<Card.Title class="text-destructive">{m.settings_deleteAccount_title()}</Card.Title>
					<Card.Description>
						{m.settings_deleteAccount_dangerDescription()}
					</Card.Description>
				</Card.Header>
				<Card.Content>
					<div class="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
						<div>
							<p class="text-sm font-medium">{m.settings_deleteAccount_title()}</p>
							<p class="text-sm text-muted-foreground">
								{m.settings_deleteAccount_description()}
							</p>
						</div>
						<Button
							variant="destructive"
							class="w-full sm:w-auto"
							onclick={() => (deleteDialogOpen = true)}
						>
							{m.settings_deleteAccount_title()}
						</Button>
					</div>
				</Card.Content>
			</Card.Root>
		</div>
	</div>
</div>

<DeleteAccountDialog bind:open={deleteDialogOpen} />
<!-- @end -->
