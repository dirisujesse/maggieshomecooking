<script lang="ts">
	import Icon from "./Icon.svelte";
	import { act } from "../act.ts";

	let { label = "Sync YouTube", primary = false }: { label?: string; primary?: boolean } = $props();
	let syncing = $state(false);

	async function sync() {
		syncing = true;
		await act("sync");
		syncing = false;
	}
</script>

<button type="button" class="btn" class:btn--primary={primary} onclick={sync} disabled={syncing}>
	<Icon name="sync" />
	{syncing ? "Syncing…" : label}
</button>
