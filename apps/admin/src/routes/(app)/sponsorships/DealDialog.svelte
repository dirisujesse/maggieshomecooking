<script lang="ts">
	import { DEAL_STAGES, PARTNERSHIP_FORMATS, type Deal, type DealStage } from "@maggies/core";
	import { untrack } from "svelte";
	import Dialog from "#lib/components/Dialog.svelte";
	import Icon from "#lib/components/Icon.svelte";
	import { act } from "#lib/act.ts";
	import { notify } from "#lib/toast.svelte.ts";

	let {
		deal,
		onclose,
		reply: startReply = null,
		mediaKitUrl,
		ownerName,
	}: {
		deal: Deal | null;
		onclose: () => void;
		/** Opens with the reply box: empty, or with the media kit message written in. */
		reply?: "blank" | "kit" | null;
		mediaKitUrl: string | null;
		ownerName: string;
	} = $props();

	type DealForm = Pick<Deal, "brand" | "stage" | "format"> & {
		product: string;
		contactName: string;
		email: string;
		budget: string;
		value: string | number | null;
		publishDate: string;
		filmDate: string;
		message: string;
		notes: string;
	};

	const toForm = (d: Deal | null): DealForm => ({
		brand: d?.brand ?? "",
		stage: d?.stage ?? "enquiry",
		format: d?.format ?? PARTNERSHIP_FORMATS[0],
		product: d?.product ?? "",
		contactName: d?.contactName ?? "",
		email: d?.email ?? "",
		budget: d?.budget ?? "",
		value: d?.valueKobo != null ? String(d.valueKobo / 100) : "",
		publishDate: d?.publishDate ?? "",
		filmDate: d?.filmDate ?? "",
		message: d?.message ?? "",
		notes: d?.notes ?? "",
	});

	const ALL_STAGES: { stage: DealStage; label: string }[] = [
		...DEAL_STAGES,
		{ stage: "paid", label: "Paid" },
		{ stage: "lost", label: "Didn’t go ahead" },
	];

	function draftReply(kind: "blank" | "kit"): string {
		const first = deal?.contactName?.trim().split(/\s+/)[0];
		const hello = first ? `Hi ${first},` : "Hello,";
		const sign = `Warmly,\n${ownerName}`;
		if (kind === "blank") return `${hello}\n\n\n\n${sign}`;
		const kit = mediaKitUrl
			? `My media kit, with audience numbers and rates, is here: ${mediaKitUrl}`
			: "I’ll follow up with my media kit, with audience numbers and rates.";
		return `${hello}\n\nThank you for thinking of Maggie’s Home Cooking for ${deal?.brand ?? "your brand"}. I’d love to hear more about what you have in mind.\n\n${kit}\n\nWould you have time for a short call this week?\n\n${sign}`;
	}

	let form = $state(untrack(() => toForm(deal)));
	let busy = $state(false);
	let replyText = $state(untrack(() => (startReply ? draftReply(startReply) : null)));
	let sending = $state(false);

	const formats = $derived.by(() => {
		const list: string[] = [...PARTNERSHIP_FORMATS];
		if (!list.includes(form.format)) list.push(form.format);
		return list;
	});

	async function save() {
		if (!form.brand.trim()) return notify("Add the brand’s name.", "error");
		const { value, ...rest } = form;
		busy = true;
		const result = await act("saveDeal", {
			...rest,
			id: deal?.id ?? null,
			valueKobo: value == null || String(value).trim() === "" ? null : Math.round(Number(value) * 100),
		});
		busy = false;
		if (result) onclose();
	}

	async function sendReply() {
		if (!deal || !replyText?.trim()) return notify("Write a reply first.", "error");
		sending = true;
		const result = await act("reply", { id: deal.id, body: replyText });
		sending = false;
		if (result) {
			replyText = null;
			onclose();
		}
	}

	function autofocus(node: HTMLElement) {
		node.focus();
	}
</script>

<Dialog title={deal ? deal.brand : "Add deal"} {onclose} onsubmit={save} {busy} submitLabel={deal ? "Save" : "Add deal"} wide>
	{#if deal?.message || (deal?.email && replyText === null)}
		<blockquote class="deal-message">
			{deal.message}
			{#if deal.email && replyText === null}
				<button type="button" class="btn btn--sm" onclick={() => (replyText = draftReply("blank"))}>
					<Icon name="mail" size={16} />
					Reply
				</button>
			{/if}
		</blockquote>
	{/if}
	{#if deal?.email && replyText !== null}
		<div class="reply-box">
			<label class="label">
				<span>Reply to {deal.contactName || deal.brand} <span class="hint">{deal.email}</span></span>
				<textarea class="textarea" rows="9" bind:value={replyText} use:autofocus></textarea>
			</label>
			<div class="reply-box__foot">
				<span class="muted small">Sent from the studio. Their answer comes to your partnerships inbox, and a copy goes in the notes.</span>
				<span class="actions">
					<button type="button" class="btn btn--sm" onclick={() => (replyText = null)}>Discard</button>
					<button type="button" class="btn btn--sm btn--dark" onclick={sendReply} disabled={sending}>
						<Icon name="mail" size={16} />
						{sending ? "Sending…" : "Send reply"}
					</button>
				</span>
			</div>
		</div>
	{/if}
	<div class="field-grid field-grid--wide">
		<label class="label">
			Brand
			{#if deal}
				<input class="input" bind:value={form.brand} />
			{:else}
				<input class="input" bind:value={form.brand} use:autofocus />
			{/if}
		</label>
		<label class="label">
			Product
			<input class="input" placeholder="e.g. cooking oil" bind:value={form.product} />
		</label>
		<label class="label">
			Stage
			<select class="select" bind:value={form.stage}>
				{#each ALL_STAGES as s (s.stage)}
					<option value={s.stage}>{s.label}</option>
				{/each}
			</select>
		</label>
		<label class="label">
			Format
			<select class="select" bind:value={form.format}>
				{#each formats as f (f)}
					<option>{f}</option>
				{/each}
			</select>
		</label>
		<label class="label">
			Contact
			<input class="input" bind:value={form.contactName} />
		</label>
		<label class="label">
			Email
			<input class="input" type="email" bind:value={form.email} />
		</label>
		<label class="label">
			Their budget
			<input class="input" bind:value={form.budget} />
		</label>
		<label class="label">
			Agreed value (₦)
			<input class="input" type="number" min="0" step="any" inputmode="decimal" bind:value={form.value} />
		</label>
		<label class="label">
			Wants to publish
			<input class="input" type="date" bind:value={form.publishDate} />
		</label>
		<label class="label">
			Filming date
			<input class="input" type="date" bind:value={form.filmDate} />
		</label>
	</div>
	<label class="label">
		Notes
		<textarea class="textarea" rows="3" bind:value={form.notes}></textarea>
	</label>
</Dialog>
