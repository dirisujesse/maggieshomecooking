<script lang="ts">
	import { formatCount, formatNaira, greeting, TIME_ZONE } from "@maggies/core";
	import Chip from "#lib/components/Chip.svelte";
	import Icon from "#lib/components/Icon.svelte";
	import QueueRow from "#lib/components/QueueRow.svelte";
	import SyncButton from "#lib/components/SyncButton.svelte";
	import { longDay, monthName } from "#lib/dates.ts";
	import { ORDER_STATUS } from "#lib/status.ts";

	let { data } = $props();
	const stats = $derived(data.stats);
	const money = $derived(data.money);
	const tileDate = (date: string) => new Date(`${date}T12:00:00Z`);
</script>

<div class="page-head page-head--center">
	<div class="page-head__titles">
		<h1 class="page-title">{greeting()}, {data.ownerName}</h1>
		<span class="page-sub">{longDay(new Date())} · next upload {longDay(data.nextUpload)}</span>
	</div>
	<div class="actions">
		<SyncButton />
		<a class="btn btn--primary" href="/posts/new">
			<Icon name="plus" stroke-width="2.4" />
			New post
		</a>
	</div>
</div>

<div class="stat-grid">
	<div class="stat">
		<span>Videos on the channel</span>
		<strong>{stats.channelVideos != null ? formatCount(stats.channelVideos) : "—"}</strong>
		<span class="stat__note" class:stat__note--alert={stats.withoutPost}>
			{stats.withoutPost ? `${stats.withoutPost} without a finished post` : "Every video has a post"}
		</span>
	</div>
	<div class="stat">
		<span>Posts published</span>
		<strong>{stats.postsPublished}</strong>
		<span class="stat__note">{stats.customPublished} custom · {stats.videoPublished} from videos</span>
	</div>
	{#if money}
		<div class="stat">
			<span>Shop orders · {monthName(new Date(), TIME_ZONE)}</span>
			<strong>{money.ordersThisMonth}</strong>
			<span class="stat__note">{formatNaira(money.revenueThisMonthKobo)} revenue</span>
		</div>
		<div class="stat">
			<span>Open sponsorship deals</span>
			<strong>{money.openDeals}</strong>
			<span class="stat__note">{formatNaira(money.pipelineKobo)} in the pipeline</span>
		</div>
	{/if}
</div>

<div class="row">
	<section class="panel grow" style="overflow: hidden">
		<div class="panel__head panel__head--rule">
			<h2 class="panel-title">New on YouTube — turn into posts</h2>
			<a class="panel__link" href="/youtube">See all</a>
		</div>
		{#if data.queue.length}
			<ul class="queue">
				{#each data.queue as item (item.video.youtubeId)}
					<QueueRow {item} />
				{/each}
			</ul>
		{:else}
			<p class="empty">You’re all caught up. New uploads appear here after a sync.</p>
		{/if}
	</section>

	<section class="panel panel--pad side">
		<h2 class="panel-title">Coming up</h2>
		<ol class="upcoming">
			{#each data.comingUp as event (`${event.date}-${event.title}`)}
				{@const date = tileDate(event.date)}
				<li>
					<span class="date-tile date-tile--{event.tone}">
						<strong>{date.getUTCDate()}</strong>
						<span>{date.toLocaleString("en-GB", { month: "short", timeZone: "UTC" }).toUpperCase()}</span>
					</span>
					<span class="upcoming__text">
						<strong>{event.title}</strong>
						{#if event.postId}
							<a href="/posts/{event.postId}" class="muted">{event.detail}</a>
						{:else}
							<span class="muted">{event.detail}</span>
						{/if}
					</span>
				</li>
			{/each}
		</ol>
		<a class="panel__link" href="/posts?view=scheduled">Open content calendar</a>
	</section>
</div>

{#if money}
<div class="row">
	<section class="panel grow" style="overflow: hidden">
		<div class="panel__head">
			<h2 class="panel-title">Latest shop orders</h2>
			<a class="panel__link" href="/shop">All orders</a>
		</div>
		{#if money.orders.length}
			<div class="table-wrap">
				<table class="ad-t" style="min-width: 520px">
					<thead>
						<tr>
							<th scope="col" style="width: 18%">Order</th>
							<th scope="col" style="width: 36%">Items</th>
							<th scope="col" style="width: 20%">Total</th>
							<th scope="col" style="width: 26%">Status</th>
						</tr>
					</thead>
					<tbody>
						{#each money.orders as order (order.id)}
							<tr>
								<td class="num">#{String(order.number).padStart(4, "0")}</td>
								<td>{order.items.map((i) => `${i.name} × ${i.quantity}`).join(", ")}</td>
								<td class="num">{formatNaira(order.totalKobo)}</td>
								<td><Chip {...ORDER_STATUS[order.status]} /></td>
							</tr>
						{/each}
					</tbody>
				</table>
			</div>
		{:else}
			<p class="empty">No orders yet. They’ll appear here once checkout is switched on.</p>
		{/if}
	</section>

	<section class="side enquiry-card">
		{#if money.enquiry}
			<h2 class="panel-title">New partnership enquiry</h2>
			<span class="enquiry-card__text">
				{money.enquiry.brand} · {money.enquiry.format}{money.enquiry.publishDate ? ` · wants to publish in ${monthName(money.enquiry.publishDate)}` : ""}
			</span>
			<div class="actions">
				<a class="btn btn--sm enquiry-card__review" href="/sponsorships?deal={money.enquiry.id}">Review</a>
				{#if money.enquiry.email}
					<a class="btn btn--sm enquiry-card__ghost" href="/sponsorships?deal={money.enquiry.id}&reply=kit">Send media kit</a>
				{/if}
			</div>
		{:else}
			<h2 class="panel-title">Partnerships</h2>
			<span class="enquiry-card__text">No new enquiries. New ones from the website land here.</span>
			<div class="actions">
				<a class="btn btn--sm enquiry-card__review" href="/sponsorships">Open pipeline</a>
			</div>
		{/if}
	</section>
</div>
{/if}
