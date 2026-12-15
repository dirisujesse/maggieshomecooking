<script lang="ts">
	import { formatDate, formatNaira } from "@maggies/core";
	import Chip from "#lib/components/Chip.svelte";
	import Icon from "#lib/components/Icon.svelte";
	import ProductsPanel from "#lib/components/ProductsPanel.svelte";
	import SortTh from "#lib/components/SortTh.svelte";
	import { matches, sortRows } from "#lib/sort.ts";
	import { siteUrl } from "#lib/site.ts";
	import { ORDER_STATUS } from "#lib/status.ts";

	let { data } = $props();

	let search = $state("");
	let status = $state("");
	let sort = $state("");
	const orderNumber = (n: number) => `#${String(n).padStart(4, "0")}`;
	const shown = $derived(
		sortRows(
			data.orders.filter(
				(o) =>
					(!status || o.status === status) &&
					matches(search, orderNumber(o.number), o.customerName, o.customerEmail, ...o.items.map((i) => i.name)),
			),
			sort,
			{
				number: (o) => o.number,
				date: (o) => o.createdAt,
				customer: (o) => o.customerName ?? o.customerEmail,
				total: (o) => o.totalKobo,
				status: (o) => ORDER_STATUS[o.status].label,
			},
		),
	);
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
		<div class="panel__filters">
			<label class="search">
				<Icon name="search" size={16} />
				<span class="visually-hidden">Search orders</span>
				<input class="input input--sm" type="search" placeholder="Order, customer or item" bind:value={search} />
			</label>
			<label>
				<span class="visually-hidden">Status</span>
				<select class="select select--sm" bind:value={status}>
					<option value="">All statuses</option>
					{#each Object.entries(ORDER_STATUS) as [value, s] (value)}
						<option {value}>{s.label}</option>
					{/each}
				</select>
			</label>
		</div>
	{/if}
	{#if data.orders.length && !shown.length}
		<p class="empty">No orders match those filters.</p>
	{:else if data.orders.length}
		<div class="table-wrap">
			<table class="ad-t" style="min-width: 720px">
				<thead>
					<tr>
						<SortTh key="number" {sort} onsort={(s) => (sort = s)} descFirst>Order</SortTh>
						<SortTh key="date" {sort} onsort={(s) => (sort = s)} descFirst>Date</SortTh>
						<SortTh key="customer" {sort} onsort={(s) => (sort = s)}>Customer</SortTh>
						<th scope="col">Items</th>
						<SortTh key="total" {sort} onsort={(s) => (sort = s)} descFirst>Total</SortTh>
						<SortTh key="status" {sort} onsort={(s) => (sort = s)}>Status</SortTh>
					</tr>
				</thead>
				<tbody>
					{#each shown as order (order.id)}
						<tr>
							<td class="num">{orderNumber(order.number)}</td>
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
