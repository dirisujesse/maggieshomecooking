<script lang="ts">
	import { formatCount, formatShortDate } from "@maggies/core";
	import type { QueueItem } from "#lib/server/queue.ts";
	import { act } from "../act.ts";
	import { siteUrl } from "../site.ts";

	/** One row of the "New on YouTube" queue, with the action the design gives it. */
	let { item, path }: { item: QueueItem; path?: string } = $props();
	let busy = $state(false);
	const video = $derived(item.video);
	const detail = $derived(
		[
			`${video.kind === "short" ? "Short" : "Video"} · ${formatShortDate(video.publishedAt)} · ${formatCount(video.viewCount)} views`,
			item.action === "attach" && item.post ? ` · goes with “${item.post.title}”` : "",
			item.action === "edit" ? " · draft post ready" : "",
		].join(""),
	);

	async function run(action: "createFromVideo" | "attachShort") {
		busy = true;
		await act(action, { youtubeId: video.youtubeId, postId: item.post?.id }, { path });
		busy = false;
	}
</script>

<li class="queue__row">
	{#if video.thumbnailUrl}
		<img src={siteUrl(video.thumbnailUrl)} alt="" class="queue__thumb" />
	{:else}
		<span class="queue__thumb"></span>
	{/if}
	<span class="queue__text">
		<strong>{video.title}</strong>
		<span class="muted">{detail}</span>
	</span>
	{#if item.action === "edit" && item.post}
		<a class="btn btn--dark btn--sm" href="/posts/{item.post.id}">Finish post</a>
	{:else if item.action === "create"}
		<button type="button" class="btn btn--dark btn--sm" onclick={() => run("createFromVideo")} disabled={busy}>Create post</button>
	{:else if item.action === "attach"}
		<span class="queue__buttons">
			<button type="button" class="btn btn--sm" onclick={() => run("attachShort")} disabled={busy} title="Add to “{item.post?.title}”">
				Add to post
			</button>
			<button type="button" class="btn btn--link btn--sm" onclick={() => run("createFromVideo")} disabled={busy}>New post</button>
		</span>
	{/if}
</li>
