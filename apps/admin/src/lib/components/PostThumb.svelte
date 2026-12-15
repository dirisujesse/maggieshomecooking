<script lang="ts">
	import type { PostWithMedia } from "@maggies/core";
	import { siteUrl } from "../site.ts";

	/** The small picture beside a post: its video's thumbnail, its cover, or a red label tile. */
	let { post }: { post: PostWithMedia } = $props();
	const path = $derived(post.video?.thumbnailUrl ?? post.shorts[0]?.thumbnailUrl ?? post.coverUrl);
	const label = $derived(post.collection?.shortName ?? post.coverLabel ?? post.title.split(" ")[0]);
</script>

{#if path}
	<!-- Seeded pictures and uploads are paths on the website, so they load from its origin. -->
	<img class="thumb" src={siteUrl(path)} alt="" loading="lazy" />
{:else}
	<span class="thumb thumb--label" class:thumb--cocoa={post.collection?.theme === "cocoa"} aria-hidden="true">{label}</span>
{/if}
