<script lang="ts">
	import type { MediaItem } from "#lib/server/media.ts";
	import { ACCEPT, uploadPicture } from "../upload.ts";
	import Icon from "./Icon.svelte";

	/** A button that opens the file picker and uploads the chosen picture. */
	let {
		onuploaded,
		label = "Upload",
		alt = "",
		small = true,
	}: { onuploaded: (item: MediaItem) => void; label?: string; alt?: string; small?: boolean } = $props();

	let input: HTMLInputElement;
	let busy = $state(false);

	async function pick() {
		const file = input.files?.[0];
		input.value = "";
		if (!file) return;
		busy = true;
		const item = await uploadPicture(file, alt);
		busy = false;
		if (item) onuploaded(item);
	}
</script>

<button type="button" class="btn" class:btn--sm={small} onclick={() => input.click()} disabled={busy}>
	<Icon name="up" size={16} />
	{busy ? "Uploading…" : label}
</button>
<input bind:this={input} type="file" accept={ACCEPT} class="visually-hidden" tabindex="-1" aria-hidden="true" onchange={pick} />
