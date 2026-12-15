<script lang="ts">
	import { formatDate, type Collection } from "@maggies/core";
	import PageHead from "#lib/components/PageHead.svelte";
	import SortTh from "#lib/components/SortTh.svelte";
	import { sortRows } from "#lib/sort.ts";
	import { siteUrl } from "#lib/site.ts";

	let { data } = $props();

	// Unsorted, collections keep the order they have on the site.
	let sort = $state("");
	const shown = $derived(
		sortRows(data.collections, sort, {
			name: (c) => c.name,
			runs: (c) => c.startsOn ?? "",
		}),
	);

	const runs = (c: Collection) =>
		c.startsOn ? `${formatDate(`${c.startsOn}T12:00:00Z`)}${c.endsOn ? ` – ${formatDate(`${c.endsOn}T12:00:00Z`)}` : " onwards"}` : "Always on";
</script>

<PageHead title="Collections" sub="How recipes are grouped on the site — series, seasons and themes." />
<section class="panel" style="overflow: hidden">
	<div class="table-wrap">
		<table class="ad-t" style="min-width: 720px">
			<thead>
				<tr>
					<SortTh key="name" {sort} onsort={(s) => (sort = s)} style="width: 30%">Collection</SortTh>
					<th scope="col">About</th>
					<SortTh key="runs" {sort} onsort={(s) => (sort = s)}>Runs</SortTh>
					<th scope="col" class="right">Posts</th>
				</tr>
			</thead>
			<tbody>
				{#each shown as c (c.slug)}
					<tr>
						<th scope="row">
							<a class="row-link" href={siteUrl(`/recipes?collection=${c.slug}`)} target="_blank" rel="noreferrer">{c.name}</a>
							{#if c.featured}<span class="chip chip--pepper" style="margin-left: 8px">On the home page</span>{/if}
						</th>
						<td class="muted">{c.description}</td>
						<td class="num">{runs(c)}</td>
						<td class="right"><a href="/posts?collection={c.slug}" class="panel__link">See posts</a></td>
					</tr>
				{/each}
			</tbody>
		</table>
	</div>
</section>
<p class="muted small">New collections are added with a database migration for now; each post picks its collection in the editor.</p>
