<script lang="ts">
	import type { Snippet } from "svelte";
	import markUrl from "@maggies/brand/assets/mark.svg?url";
	import wordmarkUrl from "@maggies/brand/assets/wordmark.svg?url";

	let { title, children }: { title: string; children: Snippet } = $props();
</script>

<main class="auth">
	<div class="auth__brand">
		<img src={markUrl} alt="" width="44" height="44" />
		<span>
			<img src={wordmarkUrl} alt="Maggie’s Home Cooking" width="110" height="44" />
			<span class="sidebar__studio">STUDIO</span>
		</span>
	</div>
	<div class="panel panel--pad auth__card">
		<h1 class="page-title page-title--sm">{title}</h1>
		{@render children()}
	</div>
</main>
