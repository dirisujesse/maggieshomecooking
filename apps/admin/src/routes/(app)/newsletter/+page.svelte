<script lang="ts">
	import { formatDate, relativeTime } from "@maggies/core";
	import type { NewsletterIssue } from "@maggies/core/db";
	import { refreshAll } from "$app/navigation";
	import Icon from "#lib/components/Icon.svelte";
	import PageHead from "#lib/components/PageHead.svelte";
	import { act } from "#lib/act.ts";
	import { notify } from "#lib/toast.svelte.ts";

	let { data } = $props();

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
		<h2 class="panel-title">Latest sign-ups</h2>
	</div>
	{#if data.recent.length}
		<div class="table-wrap">
			<table class="ad-t" style="min-width: 520px">
				<thead>
					<tr>
						<th scope="col">Email</th>
						<th scope="col">Signed up from</th>
						<th scope="col">Date</th>
					</tr>
				</thead>
				<tbody>
					{#each data.recent as s (s.email)}
						<tr>
							<td>
								{s.email}
								{#if s.unsubscribed_at}<span class="chip" style="margin-left: 8px">Unsubscribed</span>{/if}
							</td>
							<td class="muted">{s.source}</td>
							<td class="num">{formatDate(s.created_at)}</td>
						</tr>
					{/each}
				</tbody>
			</table>
		</div>
	{:else}
		<p class="empty">No sign-ups yet.</p>
	{/if}
</section>
