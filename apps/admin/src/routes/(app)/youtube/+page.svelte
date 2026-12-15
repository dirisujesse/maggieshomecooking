<script lang="ts">
	import { relativeTime } from "@maggies/core";
	import QueueRow from "#lib/components/QueueRow.svelte";
	import SyncButton from "#lib/components/SyncButton.svelte";

	let { data } = $props();
</script>

<div class="page-head">
	<div class="page-head__titles">
		<h1 class="page-title">YouTube sync</h1>
		<span class="page-sub">
			New uploads come in as drafts every few hours. Finish each with its story and recipe, or add a Short to the post it belongs to.
			{data.lastSyncedAt ? `Last synced ${relativeTime(data.lastSyncedAt)}.` : ""}
		</span>
	</div>
	<div class="actions">
		<a class="btn" href="/youtube/recipes.json" download title="Every video and Short without a published post, with its description and chapters">Download for recipe writing</a>
		<SyncButton label="Sync now" primary />
	</div>
</div>

{#if !data.connected}
	<p class="notice">
		YouTube isn’t connected yet. Add the <code>YOUTUBE_API_KEY</code> secret to the dashboard’s and the website’s Workers, then sync.
	</p>
{/if}

<section class="panel" style="overflow: hidden">
	<div class="panel__head panel__head--rule">
		<h2 class="panel-title">Waiting for a post · {data.total}</h2>
	</div>
	{#if data.items.length}
		<ul class="queue">
			{#each data.items as item (item.video.youtubeId)}
				<QueueRow {item} />
			{/each}
		</ul>
	{:else}
		<p class="empty">You’re all caught up. Every video and Short is in a post.</p>
	{/if}
</section>
