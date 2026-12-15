<script lang="ts">
	import { formatTimestamp, parseTimestamp } from "@maggies/core";

	/** "At 2:15" — where in the video this step is shown. Click to type a time. */
	let { at = $bindable() }: { at: number | null } = $props();
	let editing = $state(false);
	let text = $state("");

	function focus(node: HTMLInputElement) {
		node.focus();
	}
</script>

{#if editing}
	<input
		class="input step__time"
		aria-label="Time in the video (m:ss)"
		placeholder="0:00"
		bind:value={text}
		use:focus
		onkeydown={(e) => {
			if (e.key === "Enter") {
				e.preventDefault();
				e.currentTarget.blur();
			}
			if (e.key === "Escape") editing = false;
		}}
		onblur={() => {
			if (!editing) return;
			at = text.trim() ? parseTimestamp(text) : null;
			editing = false;
		}}
	/>
{:else}
	<button
		type="button"
		class="step__time"
		class:step__time--empty={at == null}
		title="Where this step happens in the video"
		onclick={() => {
			text = at != null ? formatTimestamp(at) : "";
			editing = true;
		}}
	>
		At {at != null ? formatTimestamp(at) : "0:00"}
	</button>
{/if}
