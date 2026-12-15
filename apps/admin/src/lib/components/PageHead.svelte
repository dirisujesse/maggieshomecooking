<script lang="ts">
	import type { Snippet } from "svelte";

	let { title, sub, children }: { title: string; sub: string; children?: Snippet } = $props();
</script>

<div class="page-head">
	<div class="page-head__titles">
		<h1 class="page-title">{title}</h1>
		<span class="page-sub">{sub}</span>
	</div>
	{#if children}<div class="actions">{@render children()}</div>{/if}
</div>
