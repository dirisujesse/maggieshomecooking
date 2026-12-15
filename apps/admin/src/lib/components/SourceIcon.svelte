<script lang="ts">
	import Icon from "./Icon.svelte";

	/** The filled source icons from the posts table. */
	let { kind }: { kind: "video" | "short" | "custom" } = $props();
</script>

{#if kind === "custom"}
	<Icon name="pencil" size={16} />
{:else if kind === "video"}
	<svg viewBox="0 0 24 24" width="16" height="16" aria-hidden="true">
		<rect x="2.5" y="5" width="19" height="14" rx="4" fill="#DC3727" />
		<path d="M10 9.2v5.6l4.8-2.8z" fill="#FFFFFF" />
	</svg>
{:else}
	<svg viewBox="0 0 24 24" width="16" height="16" aria-hidden="true">
		<rect x="6" y="2.5" width="12" height="19" rx="3" fill="#DC3727" />
		<path d="M10.5 9.5v5l4-2.5z" fill="#FFFFFF" />
	</svg>
{/if}
