<script lang="ts">
	import { PRODUCT_CATEGORIES, type Product, type ProductCategory, type ProductStatus } from "@maggies/core";
	import { untrack } from "svelte";
	import { act } from "../act.ts";
	import { siteUrl } from "../site.ts";
	import { notify } from "../toast.svelte.ts";
	import Dialog from "./Dialog.svelte";
	import UploadButton from "./UploadButton.svelte";

	let { product, onclose }: { product: Product | null; onclose: () => void } = $props();

	interface ProductForm {
		name: string;
		category: ProductCategory;
		// Number inputs give numbers, or null when cleared.
		price: string | number | null;
		stock: string | number | null;
		status: ProductStatus;
		options: string;
		imageUrl: string;
		description: string;
		badge: string;
		featured: boolean;
	}

	const toForm = (p: Product | null): ProductForm => ({
		name: p?.name ?? "",
		category: p?.category ?? "wear",
		price: p?.priceKobo != null ? String(p.priceKobo / 100) : "",
		stock: p?.stock != null ? String(p.stock) : "",
		status: p?.status ?? "coming_soon",
		options: p?.options.join(", ") ?? "",
		imageUrl: p?.imageUrl ?? "",
		description: p?.description ?? "",
		badge: p?.badge ?? "",
		featured: p?.featured ?? false,
	});

	const blank = (v: string | number | null) => v == null || String(v).trim() === "";

	let form = $state(untrack(() => toForm(product)));
	let busy = $state(false);
	const waiting = $derived(product?.status === "coming_soon" && form.status === "on_sale" ? (product.waitlistCount ?? 0) : 0);

	async function save() {
		if (!form.name.trim()) return notify("Give the product a name.", "error");
		if (form.status === "on_sale" && blank(form.price)) return notify("Set a price before putting it on sale.", "error");
		busy = true;
		const result = await act("saveProduct", {
			id: product?.id ?? null,
			name: form.name,
			category: form.category,
			priceKobo: blank(form.price) ? null : Math.round(Number(form.price) * 100),
			stock: blank(form.stock) ? null : Number(form.stock),
			status: form.status,
			options: form.options.split(",").map((o) => o.trim()).filter(Boolean),
			imageUrl: form.imageUrl.trim() || null,
			description: form.description,
			badge: form.badge.trim() || null,
			featured: form.featured,
		});
		busy = false;
		if (result) onclose();
	}

	function autofocus(node: HTMLInputElement) {
		node.focus();
	}
</script>

<Dialog title={product ? "Edit product" : "Add product"} {onclose} onsubmit={save} {busy} submitLabel={product ? "Save" : "Add product"}>
	<label class="label">
		Name
		<input class="input" bind:value={form.name} use:autofocus />
	</label>
	<div class="field-grid">
		<label class="label">
			Category
			<select class="select" bind:value={form.category}>
				{#each PRODUCT_CATEGORIES as c (c.value)}
					<option value={c.value}>{c.label}</option>
				{/each}
			</select>
		</label>
		<label class="label">
			Price (₦)
			<input class="input" type="number" min="0" step="any" inputmode="decimal" bind:value={form.price} />
		</label>
		<label class="label">
			Stock
			<input class="input" type="number" min="0" inputmode="numeric" placeholder="Not tracked" bind:value={form.stock} />
		</label>
		<label class="label">
			Status
			<select class="select" bind:value={form.status}>
				<option value="on_sale">On sale</option>
				<option value="coming_soon">Coming soon</option>
				<option value="hidden">Hidden</option>
			</select>
		</label>
	</div>
	{#if waiting}
		<p class="notice notice--inline">
			{waiting} {waiting === 1 ? "person is" : "people are"} waiting for this. Saving it on sale emails them that it’s here.
		</p>
	{/if}
	<label class="label">
		<span>Options <span class="hint">Comma-separated, e.g. sizes or colours</span></span>
		<input class="input" bind:value={form.options} />
	</label>
	<label class="label">
		Picture
		<span class="input-row">
			<input class="input grow" placeholder="https:// or /media/…" bind:value={form.imageUrl} />
			<UploadButton alt={form.name} small={false} onuploaded={(item) => (form.imageUrl = item.url)} />
		</span>
	</label>
	{#if form.imageUrl.trim()}
		<img class="cover-preview cover-preview--product" src={siteUrl(form.imageUrl.trim())} alt="" />
	{/if}
	<label class="label">
		Description
		<textarea class="textarea" rows="3" bind:value={form.description}></textarea>
	</label>
	<div class="field-grid">
		<label class="label">
			<span>Badge <span class="hint">e.g. Best seller</span></span>
			<input class="input" bind:value={form.badge} />
		</label>
		<label class="check" style="align-self: end; min-height: 42px">
			<input type="checkbox" bind:checked={form.featured} />
			Feature on the home page
		</label>
	</div>
</Dialog>
