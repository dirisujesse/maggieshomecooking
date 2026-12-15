<script lang="ts">
	import type { Snippet } from "svelte";

	/** A modal built on <dialog>, so focus and Escape are handled by the browser. */
	let {
		title,
		children,
		onclose,
		onsubmit,
		submitLabel = "Save",
		busy = false,
		wide = false,
		extraActions,
	}: {
		title: string;
		children: Snippet;
		onclose: () => void;
		/** When given, the body is a form with a submit button. */
		onsubmit?: () => void;
		submitLabel?: string;
		busy?: boolean;
		wide?: boolean;
		/** Buttons shown at the left of the footer. */
		extraActions?: Snippet;
	} = $props();

	let dialog: HTMLDialogElement;

	$effect(() => {
		if (!dialog.open) dialog.showModal();
		return () => dialog?.close();
	});
</script>

<dialog
	bind:this={dialog}
	class="dialog"
	class:dialog--wide={wide}
	aria-labelledby="dialog-title"
	oncancel={(e) => {
		e.preventDefault();
		onclose();
	}}
	onclick={(e) => {
		// A click on the backdrop lands on the dialog element itself.
		if (e.target === dialog) onclose();
	}}
>
	<form
		class="dialog__body"
		onsubmit={(e) => {
			e.preventDefault();
			onsubmit?.();
		}}
	>
		<div class="dialog__head">
			<h2 id="dialog-title" class="panel-title">{title}</h2>
			<button type="button" class="icon-btn" aria-label="Close" onclick={onclose}>
				<svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round">
					<path d="M6 6l12 12M18 6L6 18" />
				</svg>
			</button>
		</div>
		{@render children()}
		{#if onsubmit}
			<div class="dialog__foot">
				{@render extraActions?.()}
				<button type="button" class="btn" onclick={onclose}>Cancel</button>
				<button type="submit" class="btn btn--primary" disabled={busy}>{busy ? "Saving…" : submitLabel}</button>
			</div>
		{/if}
	</form>
</dialog>
