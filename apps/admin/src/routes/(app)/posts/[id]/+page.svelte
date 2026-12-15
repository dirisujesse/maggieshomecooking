<script lang="ts">
	import PostEditor from "./PostEditor.svelte";

	let { data } = $props();
</script>

<!-- A fresh form for each post, so a draft never carries over to the next one. -->
{#key data.post?.id ?? "new"}
	<PostEditor post={data.post} collections={data.collections} products={data.products} shorts={data.shorts} />
{/key}
