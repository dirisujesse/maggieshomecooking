<script lang="ts">
	import { formatDate, relativeTime } from "@maggies/core";
	import type { NewsletterIssue } from "@maggies/core/db";
	import { goto, refreshAll } from "$app/navigation";
	import { page } from "$app/state";
	import Icon from "#lib/components/Icon.svelte";
	import PageHead from "#lib/components/PageHead.svelte";
	import SortTh from "#lib/components/SortTh.svelte";
	import { act } from "#lib/act.ts";
	import { notify } from "#lib/toast.svelte.ts";

	let { data } = $props();

	// Sign-ups list: search, filter, sort and pages live in the address, so the list survives a reload.
	let search = $state(page.url.searchParams.get("q") ?? "");
	const lastPage = $derived(Math.max(1, Math.ceil(data.listTotal / data.filters.perPage)));
	const filtered = $derived(Boolean(data.filters.q || data.filters.status));

	function listHref(changes: Record<string, string>) {
		const next = new URLSearchParams(page.url.search);
		for (const [key, value] of Object.entries(changes)) {
			if (value && !(key === "sort" && value === "-date")) next.set(key, value);
			else next.delete(key);
		}
		const s = next.toString();
		return s ? `/newsletter?${s}` : "/newsletter";
	}
	const sortHref = (sort: string) => listHref({ sort, page: "" });
	const updateList = (changes: Record<string, string>) =>
		goto(listHref(changes), { replace: true, reset: false });

	$effect(() => {
		const value = search;
		if (value === data.filters.q) return;
		const t = setTimeout(() => updateList({ q: value, page: "" }), 300);
		return () => clearTimeout(t);
	});

	let draft = $state({ subject: "", body: "", linkUrl: "", linkLabel: "" });
	let busy = $state(false);
	let sending = $state<NewsletterIssue | null>(null);

	const progress = $derived(sending ? Math.min(100, Math.round(((sending.sentCount + sending.failedCount) / Math.max(1, data.total)) * 100)) : 0);

	async function test() {
		busy = true;
		await act("test", draft, { reload: false });
		busy = false;
	}

	/** Sends batch after batch until the issue is done. Leaving the page pauses it; "Resume" picks it up. */
	async function run(issue: NewsletterIssue) {
		sending = issue;
		while (sending && sending.status !== "sent") {
			const result: { issue: NewsletterIssue } | null = await act<{ issue: NewsletterIssue }>("sendBatch", { id: sending.id }, { reload: false, quiet: true });
			if (!result) break;
			sending = result.issue;
		}
		const finished = sending;
		sending = null;
		await refreshAll();
		if (finished?.status === "sent") {
			notify(
				`Sent to ${finished.sentCount} subscriber${finished.sentCount === 1 ? "" : "s"}${finished.failedCount ? ` · ${finished.failedCount} couldn’t be sent` : ""}.`,
			);
		}
	}

	async function send() {
		if (!draft.subject.trim() || !draft.body.trim()) return notify("Add a subject and a message.", "error");
		if (!confirm(`Send “${draft.subject.trim()}” to ${data.total} subscriber${data.total === 1 ? "" : "s"}? This can’t be undone.`)) return;
		busy = true;
		const result = await act<{ issue: NewsletterIssue }>("create", draft, { reload: false });
		busy = false;
		if (!result) return;
		draft = { subject: "", body: "", linkUrl: "", linkLabel: "" };
		await run(result.issue);
	}
</script>

<svelte:window
	onbeforeunload={(e) => {
		if (sending) e.preventDefault();
	}}
/>

<PageHead title="Newsletter" sub="People who signed up on the website for new recipes, and the emails you send them." />

<div class="stat-grid">
	<div class="stat">
		<span>Subscribers</span>
		<strong>{data.total}</strong>
		<span class="stat__note">From the sign-up forms on the site</span>
	</div>
	<div class="stat">
		<span>Last issue</span>
		<strong>{data.issues[0] ? data.issues[0].sentCount : "—"}</strong>
		<span class="stat__note">{data.issues[0] ? `Sent ${relativeTime(data.issues[0].createdAt)}` : "Nothing sent yet"}</span>
	</div>
</div>

<div class="row">
	<section class="panel panel--pad grow composer" aria-labelledby="compose-title">
		<h2 id="compose-title" class="panel-title">Write an issue</h2>
		<label class="label">
			Subject
			<input class="input" bind:value={draft.subject} placeholder="This Friday: catfish pepper soup" disabled={!!sending} />
		</label>
		<label class="label">
			<span>Message <span class="hint">Plain text. Leave a blank line between paragraphs.</span></span>
			<textarea class="textarea" rows="10" bind:value={draft.body} disabled={!!sending}></textarea>
		</label>
		<div class="field-grid field-grid--wide">
			<label class="label">
				<span>Button link <span class="hint">Optional</span></span>
				<input class="input" bind:value={draft.linkUrl} placeholder="https://maggieshomecooking.com/blog/…" disabled={!!sending} />
			</label>
			<label class="label">
				Button text
				<input class="input" bind:value={draft.linkLabel} placeholder="Get the recipe" disabled={!!sending || !draft.linkUrl.trim()} />
			</label>
		</div>
		{#if sending}
			<div>
				<div class="progress" role="progressbar" aria-valuenow={progress} aria-valuemin={0} aria-valuemax={100} aria-label="Sending">
					<span style="width: {progress}%"></span>
				</div>
				<p class="muted small">Sending “{sending.subject}” — {sending.sentCount} of about {data.total} sent. Keep this page open.</p>
			</div>
		{/if}
		<div class="composer__foot">
			<span class="muted small">
				Each email has an unsubscribe link.{data.testAddress ? ` Tests go to ${data.testAddress}.` : ""}
			</span>
			<span class="actions">
				{#if data.testAddress}
					<button type="button" class="btn" onclick={test} disabled={busy || !!sending}>Send a test</button>
				{/if}
				<button type="button" class="btn btn--primary" onclick={send} disabled={busy || !!sending || !data.total}>
					<Icon name="mail" />
					Send to {data.total} subscriber{data.total === 1 ? "" : "s"}
				</button>
			</span>
		</div>
	</section>

	<section class="panel side" style="overflow: hidden" aria-labelledby="issues-title">
		<div class="panel__head panel__head--rule">
			<h2 id="issues-title" class="panel-title">Sent</h2>
		</div>
		{#if data.issues.length}
			<ul class="queue">
				{#each data.issues as issue (issue.id)}
					<li class="queue__row">
						<span class="queue__text">
							<strong>{issue.subject}</strong>
							<span class="muted">
								{formatDate(issue.createdAt)} · {issue.sentCount} sent{issue.failedCount ? ` · ${issue.failedCount} failed` : ""}
							</span>
						</span>
						{#if issue.status === "sending" && sending?.id !== issue.id}
							<button type="button" class="btn btn--sm" onclick={() => run(issue)} disabled={!!sending}>Resume</button>
						{/if}
					</li>
				{/each}
			</ul>
		{:else}
			<p class="empty">Nothing sent yet.</p>
		{/if}
	</section>
</div>

<section class="panel" style="overflow: hidden">
	<div class="panel__head">
		<h2 class="panel-title">Sign-ups</h2>
	</div>
	<div class="panel__filters">
		<label class="search">
			<Icon name="search" size={16} />
			<span class="visually-hidden">Search sign-ups</span>
			<input class="input input--sm" type="search" placeholder="Search email or source" bind:value={search} />
		</label>
		<label>
			<span class="visually-hidden">Status</span>
			<select class="select select--sm" value={data.filters.status} onchange={(e) => updateList({ status: e.currentTarget.value, page: "" })}>
				<option value="">Everyone</option>
				<option value="active">Subscribed</option>
				<option value="unsubscribed">Unsubscribed</option>
			</select>
		</label>
		{#if filtered}
			<a class="btn btn--sm" href={listHref({ q: "", status: "", page: "" })} onclick={() => (search = "")} data-sveltekit-noscroll>Clear filters</a>
		{/if}
	</div>
	{#if data.subscribers.length}
		<div class="table-wrap">
			<table class="ad-t" style="min-width: 520px">
				<thead>
					<tr>
						<SortTh key="email" sort={data.filters.sort} href={sortHref}>Email</SortTh>
						<SortTh key="source" sort={data.filters.sort} href={sortHref}>Signed up from</SortTh>
						<SortTh key="date" sort={data.filters.sort} href={sortHref} descFirst>Date</SortTh>
					</tr>
				</thead>
				<tbody>
					{#each data.subscribers as s (s.email)}
						<tr>
							<td>
								{s.email}
								{#if s.unsubscribedAt}<span class="chip" style="margin-left: 8px">Unsubscribed</span>{/if}
							</td>
							<td class="muted">{s.source}</td>
							<td class="num">{formatDate(s.createdAt)}</td>
						</tr>
					{/each}
				</tbody>
			</table>
		</div>
		<div class="table-foot">
			<span class="muted">Showing {data.subscribers.length} of {data.listTotal} sign-up{data.listTotal === 1 ? "" : "s"}</span>
			<span class="actions">
				<button type="button" class="btn btn--sm" disabled={data.filters.page <= 1} onclick={() => updateList({ page: String(data.filters.page - 1) })}>Previous</button>
				<button type="button" class="btn btn--sm" disabled={data.filters.page >= lastPage} onclick={() => updateList({ page: String(data.filters.page + 1) })}>Next</button>
			</span>
		</div>
	{:else}
		<p class="empty">{filtered ? "No sign-ups match those filters." : "No sign-ups yet."}</p>
	{/if}
</section>
