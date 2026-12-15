<script lang="ts">
	import "#lib/styles.css";
	import { toast } from "#lib/toast.svelte.ts";

	let { children } = $props();
</script>

<svelte:head>
	<title>Studio · Maggie’s Home Cooking</title>
</svelte:head>

{@render children()}

{#if toast.current}
	<div class="toast" class:toast--error={toast.current.tone === "error"} role="status">{toast.current.message}</div>
{/if}
