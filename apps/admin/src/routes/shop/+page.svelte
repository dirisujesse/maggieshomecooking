<script lang="ts">
	import { formatDate, formatNaira } from "@maggies/core";
	import Chip from "#lib/components/Chip.svelte";
	import Icon from "#lib/components/Icon.svelte";
	import ProductsPanel from "#lib/components/ProductsPanel.svelte";
	import { siteUrl } from "#lib/site.ts";
	import { ORDER_STATUS } from "#lib/status.ts";

	let { data } = $props();
</script>

<div class="page-head">
	<div class="page-head__titles">
		<h1 class="page-title">Shop &amp; orders</h1>
		<span class="page-sub">Products on the site, and the orders that come in for them.</span>
	</div>
	<div class="actions">
		<a class="btn" href={siteUrl("/shop")} target="_blank" rel="noreferrer">
			<Icon name="eye" />
			View shop
		</a>
	</div>
</div>

<ProductsPanel products={data.products} />

<section class="panel" style="overflow: hidden">
	<div class="panel__head">
		<h2 class="panel-title">Orders</h2>
	</div>
	{#if data.orders.length}
		<div class="table-wrap">
			<table class="ad-t" style="min-width: 720px">
				<thead>
					<tr>
						<th scope="col">Order</th>
						<th scope="col">Date</th>
						<th scope="col">Customer</th>
						<th scope="col">Items</th>
						<th scope="col">Total</th>
						<th scope="col">Status</th>
					</tr>
				</thead>
				<tbody>
					{#each data.orders as order (order.id)}
						<tr>
							<td class="num">#{String(order.number).padStart(4, "0")}</td>
							<td class="num">{formatDate(order.createdAt)}</td>
							<td>
								{order.customerName ?? "—"}
								{#if order.customerEmail}
									<br />
									<a href="mailto:{order.customerEmail}" class="muted small">{order.customerEmail}</a>
								{/if}
							</td>
							<td>{order.items.map((i) => `${i.name}${i.option ? ` (${i.option})` : ""} × ${i.quantity}`).join(", ")}</td>
							<td class="num">{formatNaira(order.totalKobo)}</td>
							<td><Chip {...ORDER_STATUS[order.status]} /></td>
						</tr>
					{/each}
				</tbody>
			</table>
		</div>
	{:else}
		<p class="empty">No orders yet. Checkout on the website isn’t switched on, so orders will start once a payment provider is connected.</p>
	{/if}
</section>
