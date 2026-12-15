<script lang="ts">
	import { DEAL_STAGES, formatNaira, type Deal, type DealStage } from "@maggies/core";
	import { goto } from "$app/navigation";
	import { page } from "$app/state";
	import Icon from "#lib/components/Icon.svelte";
	import ProductsPanel from "#lib/components/ProductsPanel.svelte";
	import { act } from "#lib/act.ts";
	import type { PageData } from "./$types";
	import DealDialog from "./DealDialog.svelte";

	let { data, focus }: { data: PageData; focus?: "support" } = $props();

	const DAY = 86_400_000;
	const monthName = (date: string) => new Intl.DateTimeFormat("en-GB", { month: "long", timeZone: "UTC" }).format(new Date(`${date}T12:00:00Z`));
	const dayMonth = (date: string) =>
		new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "short", timeZone: "UTC" }).format(new Date(`${date}T12:00:00Z`));

	function replyNote(deal: Deal, replyDays: number | null): string {
		if (!replyDays) return "New · waiting for a reply";
		const days = Math.ceil((new Date(deal.createdAt).getTime() + replyDays * DAY - Date.now()) / DAY);
		if (days < 0) return "New · reply overdue";
		if (days === 0) return "New · reply due today";
		return `New · reply due in ${days} day${days === 1 ? "" : "s"}`;
	}

	// Stages moved by drag show at once, before the server answers.
	let moved = $state<Record<string, DealStage>>({});
	const deals = $derived(data.deals.map((d) => (moved[d.id] ? { ...d, stage: moved[d.id]! } : d)));

	let over = $state<DealStage | null>(null);
	let dragged: Deal | null = null;
	let support: HTMLElement;

	// A link from the overview opens one deal, optionally with the reply box.
	const fromUrl = $derived.by(() => {
		const id = page.url.searchParams.get("deal");
		const deal = id ? data.deals.find((d) => d.id === id) : null;
		const reply = page.url.searchParams.get("reply");
		return deal ? { deal, reply: reply === "kit" ? ("kit" as const) : reply ? ("blank" as const) : null } : null;
	});
	let editing = $state<{ deal: Deal | null; reply: "kit" | "blank" | null } | null>(null);
	const open = $derived(editing ?? fromUrl);

	function close() {
		editing = null;
		if (fromUrl) goto(page.url.pathname, { replace: true, reset: false });
	}

	$effect(() => {
		if (focus === "support") support.scrollIntoView({ block: "start" });
	});

	async function moveDeal(deal: Deal, stage: DealStage) {
		if (deal.stage === stage) return;
		moved[deal.id] = stage;
		await act("moveDeal", { id: deal.id, stage });
		delete moved[deal.id];
	}

	function exportCredits() {
		if (!data.support.creditNames.length) return;
		const blob = new Blob([`Thank you, kitchen friends\n\n${data.support.creditNames.join("\n")}\n`], { type: "text/plain" });
		const url = URL.createObjectURL(blob);
		const a = Object.assign(document.createElement("a"), { href: url, download: "end-screen-credits.txt" });
		a.click();
		URL.revokeObjectURL(url);
	}
</script>

<div class="page-head">
	<div class="page-head__titles">
		<h1 class="page-title">Sponsorships</h1>
		<span class="page-sub">Brand deals from first enquiry to paid, plus viewer support.</span>
	</div>
	<div class="actions">
		{#if data.mediaKitUrl}
			<a class="btn" href={data.mediaKitUrl} target="_blank" rel="noreferrer">Media kit</a>
		{:else}
			<a class="btn" href="/settings" title="Add a link to your media kit in Settings">Media kit</a>
		{/if}
		<button type="button" class="btn btn--primary" onclick={() => (editing = { deal: null, reply: null })}>
			<Icon name="plus" stroke-width="2.4" />
			Add deal
		</button>
	</div>
</div>

<div class="pipeline">
	{#each DEAL_STAGES as { stage, label } (stage)}
		{@const inStage = deals.filter((d) => d.stage === stage)}
		<section
			aria-label={label}
			class="pipeline__col"
			class:is-over={over === stage}
			ondragover={(e) => {
				if (!dragged) return;
				e.preventDefault();
				over = stage;
			}}
			ondragleave={() => {
				if (over === stage) over = null;
			}}
			ondrop={(e) => {
				e.preventDefault();
				over = null;
				if (dragged) moveDeal(dragged, stage);
				dragged = null;
			}}
		>
			<h2 class="pipeline__head">
				<span>{label}</span>
				<span class="muted">{inStage.length}</span>
			</h2>
			{#each inStage as deal (deal.id)}
				{@const confirmed = deal.stage === "confirmed"}
				<button
					type="button"
					class="deal"
					class:deal--confirmed={confirmed}
					draggable="true"
					ondragstart={(e) => {
						dragged = deal;
						if (e.dataTransfer) e.dataTransfer.effectAllowed = "move";
					}}
					onclick={() => (editing = { deal, reply: null })}
				>
					<strong>{deal.brand}{deal.product ? ` · ${deal.product}` : ""}</strong>
					<span class="deal__detail">
						{deal.stage === "enquiry" && deal.publishDate ? `${deal.format} · wants ${monthName(deal.publishDate)}` : deal.format}
					</span>
					{#if confirmed}
						<span class="deal__extra deal__extra--pepper">
							{[deal.filmDate ? `Films ${dayMonth(deal.filmDate)}` : "Filming date to set", deal.valueKobo != null ? formatNaira(deal.valueKobo) : null]
								.filter(Boolean)
								.join(" · ")}
						</span>
					{:else if deal.stage === "enquiry"}
						{#if deal.budget}<span class="deal__detail">Budget {deal.budget}</span>{/if}
						<span class="deal__extra deal__extra--alert">{replyNote(deal, data.replyDays)}</span>
					{:else if deal.valueKobo != null}
						<span class="deal__extra">{formatNaira(deal.valueKobo)}</span>
					{:else if deal.budget}
						<span class="deal__detail">Budget {deal.budget}</span>
					{/if}
				</button>
			{/each}
			{#if !inStage.length}
				<span class="dashed">{stage === "live" ? "Drag a deal here once its video is live" : "Drag a deal here"}</span>
			{/if}
		</section>
	{/each}
</div>

<div class="row">
	<ProductsPanel products={data.products} />

	<section bind:this={support} class="panel panel--pad side support" aria-labelledby="support-title">
		<h2 id="support-title" class="panel-title">Viewer support</h2>
		<dl class="support__stats">
			<div>
				<dt>Monthly supporters</dt>
				<dd>{data.support.monthlySupporters}</dd>
			</div>
			<div>
				<dt>This month</dt>
				<dd>{formatNaira(data.support.thisMonthKobo)}</dd>
			</div>
		</dl>
		<span class="support__text">
			{data.support.creditNames.length
				? `Kitchen friends are thanked in the credits — the next end screen lists ${data.support.creditNames.length} name${data.support.creditNames.length === 1 ? "" : "s"}.`
				: "Kitchen friends are thanked in the credits. No names for the next end screen yet."}
		</span>
		{#if data.support.creditNames.length > 0}
			<button type="button" class="btn btn--link support__export" onclick={exportCredits}>Export credits for the end screen</button>
		{/if}
	</section>
</div>

{#if open}
	{#key open.deal?.id ?? "new"}
		<DealDialog deal={open.deal} reply={open.reply} onclose={close} mediaKitUrl={data.mediaKitUrl} ownerName={data.ownerName} />
	{/key}
{/if}
