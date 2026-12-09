<script lang="ts">
	import { formatNaira, type Product } from "@maggies/core";
	import { productStatus } from "../status.ts";
	import Chip from "./Chip.svelte";
	import ProductDialog from "./ProductDialog.svelte";

	/** "Shop products" table, used on Shop & orders and on Sponsorships. */
	let { products, title = "Shop products" }: { products: Product[]; title?: string } = $props();
	let editing = $state<Product | "new" | null>(null);
</script>

<section class="panel grow" style="overflow: hidden">
	<div class="panel__head">
		<h2 class="panel-title">{title}</h2>
		<button type="button" class="btn btn--sm" onclick={() => (editing = "new")}>+ Add product</button>
	</div>
	{#if products.length}
		<div class="table-wrap">
			<table class="ad-t" style="min-width: 560px">
				<thead>
					<tr>
						<th scope="col" style="width: 40%">Product</th>
						<th scope="col" style="width: 18%">Price</th>
						<th scope="col" style="width: 16%">Stock</th>
						<th scope="col" style="width: 26%">Status</th>
					</tr>
				</thead>
				<tbody>
					{#each products as product (product.id)}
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
