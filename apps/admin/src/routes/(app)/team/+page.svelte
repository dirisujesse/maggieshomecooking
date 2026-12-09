<script lang="ts">
	import PageHead from "#lib/components/PageHead.svelte";
	import SortTh from "#lib/components/SortTh.svelte";
	import { sortRows } from "#lib/sort.ts";
	import { longDay } from "#lib/dates.ts";

	let { data, form } = $props();

	let sort = $state("");
	const role = (u: (typeof data.users)[number]) => (u.blocked ? "Blocked" : u.isSuper ? "Studio admin" : "Team");
	const shown = $derived(
		sortRows(data.users, sort, {
			person: (u) => u.email,
			role,
			totp: (u) => (u.totpEnabled ? 0 : 1),
			signin: (u) => u.lastSignInAt,
		}),
	);
</script>

<PageHead
	title="Team"
	sub={data.domain ? `Anyone with an @${data.domain} email can sign in. Block people here.` : "Only studio admins can sign in."}
/>

{#if form?.message}<p class="notice" role="status">{form.message}</p>{/if}
{#if form?.error}<p class="error-text" role="alert">{form.error}</p>{/if}

<div class="panel">
	<div class="table-wrap">
		<table class="ad-t">
			<thead>
				<tr>
					<SortTh key="person" {sort} onsort={(s) => (sort = s)}>Person</SortTh>
					<SortTh key="role" {sort} onsort={(s) => (sort = s)}>Role</SortTh>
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
						</td>
						<td>
							{#if user.blocked}<span class="chip chip--tomato">Blocked</span>
							{:else if user.isSuper}<span class="chip chip--pepper">Studio admin</span>
							{:else}<span class="chip">Team</span>{/if}
						</td>
						<td>{#if user.totpEnabled}<span class="chip chip--green">On</span>{:else}<span class="muted">Off</span>{/if}</td>
						<td>{user.lastSignInAt ? longDay(new Date(user.lastSignInAt), false) : "Not yet"}</td>
						<td class="right">
							{#if user.email !== data.me && user.createdAt}
								<div class="team-actions">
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
								</div>
							{/if}
						</td>
					</tr>
				{/each}
			</tbody>
		</table>
	</div>
</div>
