<script lang="ts">
	import { formatCount, formatShortDate, sourceLabel } from "@maggies/core";
	import { goto } from "$app/navigation";
	import { page } from "$app/state";
	import Chip from "#lib/components/Chip.svelte";
	import Icon from "#lib/components/Icon.svelte";
	import PostThumb from "#lib/components/PostThumb.svelte";
	import SortTh from "#lib/components/SortTh.svelte";
	import SourceIcon from "#lib/components/SourceIcon.svelte";
	import { act } from "#lib/act.ts";
	import { postStatus } from "#lib/status.ts";

	let { data } = $props();

	const TABS = [
		{ view: "all", label: "All posts" },
		{ view: "youtube", label: "From YouTube" },
		{ view: "custom", label: "Custom" },
		{ view: "needs_recipe", label: "Needs a recipe" },
		{ view: "scheduled", label: "Scheduled" },
	] as const;

	let search = $state(page.url.searchParams.get("q") ?? "");
	let importing = $state(false);
	const lastPage = $derived(Math.max(1, Math.ceil(data.total / data.perPage)));

	function href(changes: Record<string, string>) {
		const next = new URLSearchParams(page.url.search);
		for (const [key, value] of Object.entries(changes)) {
			if (value && !(key === "view" && value === "all") && !(key === "sort" && value === "-date")) next.set(key, value);
			else next.delete(key);
		}
		const s = next.toString();
		return s ? `/posts?${s}` : "/posts";
	}

	const sortHref = (sort: string) => href({ sort, page: "" });
	const filtered = $derived(Boolean(data.q || data.collection || data.status));

	const update = (changes: Record<string, string>, replace = false) =>
		goto(href(changes), { replace, reset: false });

	// Search as Maggie types, without a request per keystroke.
	$effect(() => {
		const value = search;
		if (value === data.q) return;
		const t = setTimeout(() => update({ q: value, page: "" }, true), 300);
		return () => clearTimeout(t);
	});

	async function sync() {
		importing = true;
		await act("sync");
		importing = false;
	}
</script>

<div class="page-head">
	<div class="page-head__titles">
		<h1 class="page-title">Posts</h1>
		<span class="page-sub">Every recipe and story on the site — from YouTube or written here.</span>
	</div>
	<div class="actions">
		<button type="button" class="btn" onclick={sync} disabled={importing}>
			<Icon name="sync" />
			{importing ? "Importing…" : "Import from YouTube"}
		</button>
		<a class="btn btn--primary" href="/posts/new">
			<Icon name="plus" stroke-width="2.4" />
			New custom post
		</a>
	</div>
</div>

<div class="tabs-bar">
	<nav class="tabs" aria-label="Post views">
		{#each TABS as tab (tab.view)}
			<a href={href({ view: tab.view, page: "" })} aria-current={data.view === tab.view ? "page" : undefined}>
				{tab.label}
				{#if tab.view === "needs_recipe" && data.counts.needsRecipe}<span class="badge">{data.counts.needsRecipe}</span>{/if}
			</a>
		{/each}
	</nav>
	<div class="filters">
		<label class="search">
			<Icon name="search" size={16} />
			<span class="visually-hidden">Search posts</span>
			<input class="input input--sm" type="search" placeholder="Search posts" bind:value={search} />
		</label>
		<label>
			<span class="visually-hidden">Collection</span>
			<select
				class="select select--sm"
				value={data.collection}
				onchange={(e) => update({ collection: e.currentTarget.value, page: "" })}
			>
				<option value="">All collections</option>
				{#each data.collections as c (c.slug)}
					<option value={c.slug}>{c.name}</option>
				{/each}
			</select>
		</label>
		<label>
			<span class="visually-hidden">Status</span>
			<select class="select select--sm" value={data.status} onchange={(e) => update({ status: e.currentTarget.value, page: "" })}>
				<option value="">All statuses</option>
				<option value="published">Published</option>
				<option value="scheduled">Scheduled</option>
				<option value="draft">Drafts</option>
			</select>
		</label>
		{#if filtered}
			<a class="btn btn--sm" href={href({ q: "", collection: "", status: "", page: "" })} onclick={() => (search = "")}>Clear filters</a>
		{/if}
	</div>
</div>

<section class="panel" style="overflow: hidden">
	{#if data.posts.length === 0}
		<p class="empty">
			{filtered
				? "No posts match those filters."
				: data.view === "needs_recipe"
					? "Every video post has its recipe. Lovely."
					: "No posts here yet."}
		</p>
	{:else}
		<div class="table-wrap">
			<table class="ad-t" style="min-width: 900px">
				<thead>
					<tr>
						<SortTh key="title" sort={data.sort} href={sortHref} style="width: 40%">Post</SortTh>
						<th scope="col">Source</th>
						<SortTh key="collection" sort={data.sort} href={sortHref}>Collection</SortTh>
						<SortTh key="status" sort={data.sort} href={sortHref}>Status</SortTh>
						<SortTh key="date" sort={data.sort} href={sortHref} descFirst>Date</SortTh>
						<SortTh key="rating" sort={data.sort} href={sortHref} descFirst class="right">Rating</SortTh>
						<SortTh key="views" sort={data.sort} href={sortHref} descFirst class="right">Views</SortTh>
					</tr>
				</thead>
				<tbody>
					{#each data.posts as post (post.id)}
						<tr>
							<th scope="row">
								<span class="post-cell">
									<PostThumb {post} />
									<a href="/posts/{post.id}">{post.title}</a>
								</span>
							</th>
							<td>
								<span class="source">
									<SourceIcon kind={post.video ? "video" : post.shorts.length ? "short" : "custom"} />
									{sourceLabel(post)}
								</span>
							</td>
							<td>
								{#if post.collection}{post.collection.name}{:else}<span class="muted">—</span>{/if}
							</td>
							<td><Chip {...postStatus(post)} /></td>
							<td class="num">{formatShortDate(post.publishAt ?? post.createdAt)}</td>
							<td class="num right">
								{#if post.rating}
									<span title="{post.rating.count} {post.rating.count === 1 ? 'rating' : 'ratings'}">
										★ {post.rating.average.toFixed(1)} <span class="muted">({post.rating.count})</span>
									</span>
								{:else}<span class="muted">—</span>{/if}
							</td>
							<td class="num right">{post.viewCount ? formatCount(post.viewCount) : "—"}</td>
						</tr>
					{/each}
				</tbody>
			</table>
		</div>
	{/if}
	{#if data.total > 0}
		<div class="table-foot">
			<span class="muted">
				Showing {data.posts.length} of {data.total} post{data.total === 1 ? "" : "s"} · views are combined across the video and its Shorts
			</span>
			<span class="actions">
				<button type="button" class="btn btn--sm" disabled={data.page <= 1} onclick={() => update({ page: String(data.page - 1) })}>
					Previous
				</button>
				<button type="button" class="btn btn--sm" disabled={data.page >= lastPage} onclick={() => update({ page: String(data.page + 1) })}>
					Next
				</button>
			</span>
		</div>
	{/if}
</section>
