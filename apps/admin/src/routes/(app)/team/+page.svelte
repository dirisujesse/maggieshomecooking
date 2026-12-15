<script lang="ts">
	import PageHead from "#lib/components/PageHead.svelte";
	import SortTh from "#lib/components/SortTh.svelte";
	import { sortRows } from "#lib/sort.ts";
	import { longDay } from "#lib/dates.ts";
	import { ROLE_HELP, ROLE_LABEL, ROLES, type Role } from "#lib/roles.ts";

	let { data, form } = $props();

	type User = (typeof data.users)[number];
	let sort = $state("");
	let inviteRole = $state<Role>("creator");
	const pending = (u: User) => Boolean(u.invitedAt && !u.lastSignInAt);
	const status = (u: User) => (u.blocked ? "Blocked" : pending(u) ? "Invited" : u.lastSignInAt ? "Active" : "Not yet");
	const shown = $derived(
		sortRows(data.users, sort, {
			person: (u) => u.email,
			role: (u) => ROLES.indexOf(u.role),
			status,
			totp: (u) => (u.totpEnabled ? 0 : 1),
			signin: (u) => u.lastSignInAt,
		}),
	);
</script>

<PageHead
	title="Team"
	sub="Only people invited here can sign in, whatever their address. Choose what each person can use."
/>

{#if form?.message}<p class="notice" role="status">{form.message}</p>{/if}
{#if form?.error}<p class="error-text" role="alert">{form.error}</p>{/if}

<section class="panel panel--pad invite">
	<h2 class="panel-title">Invite someone</h2>
	<form method="POST" action="?/invite" class="invite__form">
		<label class="label grow">
			Email
			<input class="input" type="email" name="email" required autocomplete="off" placeholder="name@example.com" value={form?.email ?? ""} />
		</label>
		<label class="label">
			Role
			<select class="select" name="role" bind:value={inviteRole}>
				{#each ROLES as r (r)}<option value={r}>{ROLE_LABEL[r]}</option>{/each}
			</select>
		</label>
		<button class="btn btn--primary btn--md" type="submit">Send invite</button>
	</form>
	<p class="hint">{ROLE_LABEL[inviteRole]}s can use: {ROLE_HELP[inviteRole]}</p>
</section>

<div class="panel">
	<div class="table-wrap">
		<table class="ad-t">
			<thead>
				<tr>
					<SortTh key="person" {sort} onsort={(s) => (sort = s)}>Person</SortTh>
					<SortTh key="role" {sort} onsort={(s) => (sort = s)} descFirst>Role</SortTh>
					<SortTh key="status" {sort} onsort={(s) => (sort = s)}>Status</SortTh>
					<SortTh key="totp" {sort} onsort={(s) => (sort = s)}>Authenticator app</SortTh>
					<SortTh key="signin" {sort} onsort={(s) => (sort = s)} descFirst>Last signed in</SortTh>
					<th><span class="visually-hidden">Actions</span></th>
				</tr>
			</thead>
			<tbody>
				{#each shown as user (user.email)}
					<tr>
						<td>
							{user.email}
							{#if user.email === data.me}<span class="muted"> (you)</span>{/if}
							{#if user.invitedBy}<br /><small class="muted">Invited by {user.invitedBy}</small>{/if}
						</td>
						<td>
							{#if user.isSuper}
								<span class="chip chip--pepper">Studio admin</span>
							{:else if user.email === data.me || !user.createdAt}
								{ROLE_LABEL[user.role]}
							{:else}
								<form method="POST" action="?/role">
									<input type="hidden" name="email" value={user.email} />
									<select
										class="select select--sm"
										name="role"
										aria-label="Role for {user.email}"
										value={user.role}
										onchange={(e) => e.currentTarget.form?.requestSubmit()}
									>
										{#each ROLES as r (r)}<option value={r}>{ROLE_LABEL[r]}</option>{/each}
									</select>
									<noscript><button class="btn btn--sm" type="submit">Save</button></noscript>
								</form>
							{/if}
						</td>
						<td>
							{#if user.blocked}<span class="chip chip--tomato">Blocked</span>
							{:else if pending(user)}<span class="chip">Invited · not signed in yet</span>
							{:else if user.lastSignInAt}<span class="chip chip--green">Active</span>
							{:else}<span class="muted">Not signed in yet</span>{/if}
						</td>
						<td>{#if user.totpEnabled}<span class="chip chip--green">On</span>{:else}<span class="muted">Off</span>{/if}</td>
						<td>{user.lastSignInAt ? longDay(new Date(user.lastSignInAt), false) : "Not yet"}</td>
						<td class="right">
							{#if user.email !== data.me && user.createdAt}
								<div class="team-actions">
									{#if pending(user) && !user.blocked}
										<form method="POST" action="?/resend">
											<input type="hidden" name="email" value={user.email} />
											<button class="btn btn--sm" type="submit">Resend invite</button>
										</form>
										<form method="POST" action="?/cancel">
											<input type="hidden" name="email" value={user.email} />
											<button class="btn btn--sm btn--danger" type="submit">Cancel invite</button>
										</form>
									{:else}
										{#if user.totpEnabled}
											<form method="POST" action="?/resetTotp">
												<input type="hidden" name="email" value={user.email} />
												<button class="btn btn--sm" type="submit" title="For a lost phone">Reset authenticator</button>
											</form>
										{/if}
										{#if !user.blocked}
											<form method="POST" action="?/signOut">
												<input type="hidden" name="email" value={user.email} />
												<button class="btn btn--sm" type="submit">Sign out</button>
											</form>
										{/if}
										{#if user.blocked}
											<form method="POST" action="?/unblock">
												<input type="hidden" name="email" value={user.email} />
												<button class="btn btn--sm" type="submit">Unblock</button>
											</form>
										{:else if !user.isSuper}
											<form method="POST" action="?/block">
												<input type="hidden" name="email" value={user.email} />
												<button class="btn btn--sm btn--danger" type="submit">Block</button>
											</form>
										{/if}
									{/if}
								</div>
							{/if}
						</td>
					</tr>
				{/each}
			</tbody>
		</table>
	</div>
</div>

<style>
	.invite {
		display: flex;
		flex-direction: column;
		gap: 10px;
		margin-bottom: 20px;
	}
	.invite__form {
		display: flex;
		flex-wrap: wrap;
		align-items: flex-end;
		gap: 12px;
	}
	.invite__form .grow {
		flex: 1 1 260px;
	}
</style>
