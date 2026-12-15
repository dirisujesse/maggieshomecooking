<script lang="ts">
	import { formatNaira, type Product } from "@maggies/core";
	import { productStatus } from "../status.ts";
	import { matches, sortRows } from "../sort.ts";
	import Chip from "./Chip.svelte";
	import Icon from "./Icon.svelte";
	import ProductDialog from "./ProductDialog.svelte";
	import SortTh from "./SortTh.svelte";

	/** "Shop products" table, used on Shop & orders and on Sponsorships. */
	let { products, title = "Shop products" }: { products: Product[]; title?: string } = $props();
	let editing = $state<Product | "new" | null>(null);
	let search = $state("");
	let status = $state("");
	let sort = $state("");

	const shown = $derived(
		sortRows(
			products.filter((p) => matches(search, p.name) && (!status || p.status === status)),
			sort,
			{
				name: (p) => p.name,
				price: (p) => p.priceKobo,
				stock: (p) => p.stock,
				status: (p) => productStatus(p).label,
			},
		),
	);
</script>

<section class="panel grow" style="overflow: hidden">
	<div class="panel__head">
		<h2 class="panel-title">{title}</h2>
		<button type="button" class="btn btn--sm" onclick={() => (editing = "new")}>+ Add product</button>
	</div>
	{#if products.length > 3}
		<div class="panel__filters">
			<label class="search">
				<Icon name="search" size={16} />
				<span class="visually-hidden">Search products</span>
				<input class="input input--sm" type="search" placeholder="Search products" bind:value={search} />
			</label>
			<label>
				<span class="visually-hidden">Status</span>
				<select class="select select--sm" bind:value={status}>
					<option value="">All statuses</option>
					<option value="on_sale">On sale</option>
					<option value="coming_soon">Coming soon</option>
					<option value="hidden">Hidden</option>
				</select>
			</label>
		</div>
	{/if}
	{#if products.length && !shown.length}
		<p class="empty">No products match those filters.</p>
	{:else if products.length}
		<div class="table-wrap">
			<table class="ad-t" style="min-width: 560px">
				<thead>
					<tr>
						<SortTh key="name" {sort} onsort={(s) => (sort = s)} style="width: 40%">Product</SortTh>
						<SortTh key="price" {sort} onsort={(s) => (sort = s)} style="width: 18%">Price</SortTh>
						<SortTh key="stock" {sort} onsort={(s) => (sort = s)} style="width: 16%">Stock</SortTh>
						<SortTh key="status" {sort} onsort={(s) => (sort = s)} style="width: 26%">Status</SortTh>
					</tr>
				</thead>
				<tbody>
					{#each shown as product (product.id)}
						<tr>
							<th scope="row">
								<button type="button" class="row-link" onclick={() => (editing = product)}>{product.name}</button>
							</th>
							<td class="num">{formatNaira(product.priceKobo, "Not set")}</td>
							<td class="num">
								{#if product.stock != null}{product.stock}{:else}<span class="muted">—</span>{/if}
							</td>
							<td><Chip {...productStatus(product)} /></td>
						</tr>
					{/each}
				</tbody>
			</table>
		</div>
	{:else}
		<p class="empty">No products yet.</p>
	{/if}
</section>

{#if editing}
	<ProductDialog product={editing === "new" ? null : editing} onclose={() => (editing = null)} />
{/if}
