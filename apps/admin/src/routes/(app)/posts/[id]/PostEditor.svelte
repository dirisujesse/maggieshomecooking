<script lang="ts">
	import {
		formatCount,
		formatDate,
		formatShortDate,
		relativeTime,
		slugify,
		type Collection,
		type PostStatus,
		type PostWithMedia,
		type Product,
		type Recipe,
		type Video,
	} from "@maggies/core";
	import { untrack } from "svelte";
	import { beforeNavigate } from "$app/navigation";
	import Chip from "#lib/components/Chip.svelte";
	import Dialog from "#lib/components/Dialog.svelte";
	import Icon from "#lib/components/Icon.svelte";
	import SourceIcon from "#lib/components/SourceIcon.svelte";
	import UploadButton from "#lib/components/UploadButton.svelte";
	import RecipeFields from "#lib/editor/RecipeFields.svelte";
	import StoryEditor from "#lib/editor/StoryEditor.svelte";
	import { emptyRecipe, recipeOrNull } from "#lib/editor/recipe.ts";
	import { act } from "#lib/act.ts";
	import { siteUrl } from "#lib/site.ts";
	import { postStatus } from "#lib/status.ts";
	import { notify } from "#lib/toast.svelte.ts";

	let {
		post,
		collections,
		products,
		shorts,
	}: { post: PostWithMedia | null; collections: Collection[]; products: Product[]; shorts: Video[] } = $props();

	interface Draft {
		title: string;
		slug: string;
		summary: string;
		bodyHtml: string;
		coverUrl: string;
		collectionSlug: string;
		status: PostStatus;
		publishAt: string;
		tags: string[];
		recipe: Recipe;
		sponsored: boolean;
		sponsorName: string;
	}

	/* Lagos is UTC+1 all year, so a datetime-local value maps to a fixed offset. */
	const toLocalInput = (iso: string | null) => (iso ? new Date(new Date(iso).getTime() + 3600_000).toISOString().slice(0, 16) : "");
	const fromLocalInput = (value: string) => (value ? new Date(`${value}:00+01:00`).toISOString() : null);

	function toDraft(p: PostWithMedia | null): Draft {
		return {
			title: p?.title ?? "",
			slug: p?.slug ?? "",
			summary: p?.summary ?? "",
			bodyHtml: p?.bodyHtml ?? "",
			coverUrl: p?.coverUrl ?? "",
			collectionSlug: p?.collectionSlug ?? "",
			status: p?.status ?? "draft",
			publishAt: toLocalInput(p?.publishAt ?? null),
			tags: p?.tags ?? [],
			recipe: p?.recipe ? structuredClone(p.recipe) : emptyRecipe(),
			sponsored: p?.sponsored ?? false,
			sponsorName: p?.sponsorName ?? "",
		};
	}

	function toInput(d: Draft) {
		return {
			title: d.title.trim(),
			slug: d.slug.trim(),
			summary: d.summary,
			bodyHtml: d.bodyHtml,
			coverUrl: d.coverUrl.trim() || null,
			collectionSlug: d.collectionSlug || null,
			status: d.status,
			publishAt: fromLocalInput(d.publishAt),
			tags: d.tags,
			recipe: recipeOrNull(d.recipe),
			sponsored: d.sponsored,
			sponsorName: d.sponsored ? d.sponsorName.trim() || null : null,
		};
	}

	let draft = $state(untrack(() => toDraft(post)));
	let saved = $state(untrack(() => JSON.stringify(toInput(toDraft(post)))));
	let saving = $state(false);
	let tagInput = $state<string | null>(null);
	let attaching = $state(false);
	let leaving = false;
	let now = $state(Date.now());

	const dirty = $derived(JSON.stringify(toInput(draft)) !== saved);

	// Keep "Saved 2 minutes ago" current.
	$effect(() => {
		const t = setInterval(() => (now = Date.now()), 30_000);
		return () => clearInterval(t);
	});

	// Warn before leaving with unsaved changes.
	beforeNavigate((nav) => {
		if (!dirty || leaving) return;
		if (nav.type === "leave") {
			nav.cancel();
			return;
		}
		if (nav.to?.url.pathname === nav.from?.url.pathname) return;
		if (!confirm("You have unsaved changes. Leave without saving?")) nav.cancel();
	});

	async function save() {
		const input = toInput(draft);
		if (!input.title) return notify("Give the post a title first.", "error");
		if (input.status === "scheduled" && !input.publishAt) return notify("Pick a publish date to schedule the post.", "error");
		saving = true;
		if (!post) {
			leaving = true;
			notify("Post created.");
		}
		const result = await act<{ post: PostWithMedia }>("save", input);
		saving = false;
		if (!post) {
			leaving = false;
			return;
		}
		if (result?.post) {
			draft = toDraft(result.post);
			saved = JSON.stringify(toInput(draft));
		}
	}

	async function remove() {
		if (!post || !confirm(`Delete “${post.title}”? Its videos stay in the YouTube queue.`)) return;
		leaving = true;
		notify("Post deleted.");
		await act("delete");
		leaving = false;
	}

	function addTag() {
		const tag = (tagInput ?? "").trim().toLowerCase().slice(0, 40);
		if (tag && !draft.tags.includes(tag)) draft.tags.push(tag);
		tagInput = null;
	}

	function autofocus(node: HTMLInputElement) {
		node.focus();
	}

	const live = $derived(
		post && (post.status === "published" || (post.status === "scheduled" && post.publishAt && post.publishAt <= new Date(now).toISOString())),
	);
	const siteBase = $derived(siteUrl(""));
	const slug = $derived(draft.slug || slugify(draft.title) || "new-post");
	const host = $derived(siteBase.replace(/^https?:\/\//, ""));
	const video = $derived(post?.video ?? null);
	const savedLabel = $derived.by(() => {
		void now;
		return saving ? "Saving…" : dirty ? "Unsaved changes" : post ? `Saved ${relativeTime(post.updatedAt)}` : "Not saved yet";
	});
</script>

<svelte:window
	onbeforeunload={(e) => {
		if (dirty && !leaving) e.preventDefault();
	}}
/>

<div class="page-head page-head--center">
	<div class="editor-head">
		<a href="/posts" class="back-link">
			<Icon name="arrow-left" stroke-width="2.2" />
			Posts
		</a>
		<h1 class="page-title page-title--sm">{post ? "Edit post" : "New post"}</h1>
		{#if post}<Chip {...postStatus(post)} />{/if}
		<span class="muted small">{savedLabel}</span>
	</div>
	<div class="actions">
		{#if live && post}
			<a class="btn" href={siteUrl(`/blog/${post.slug}`)} target="_blank" rel="noreferrer">
				<Icon name="eye" />
				View on site
			</a>
		{/if}
		<button type="button" class="btn btn--primary" onclick={save} disabled={saving || (!dirty && !!post)}>
			{post ? (post.status === "published" ? "Update post" : "Save post") : "Create post"}
		</button>
	</div>
</div>

<div class="row">
	<div class="grow editor-main">
		{#if video && post}
			<section class="linked-video" aria-label="YouTube source">
				{#if video.thumbnailUrl}<img src={siteUrl(video.thumbnailUrl)} alt="" />{/if}
				<div class="linked-video__text">
					<span class="kicker">
						<SourceIcon kind="video" />
						Linked YouTube video
					</span>
					<strong>{video.title}</strong>
					<span class="muted small">
						Published {formatDate(video.publishedAt)} · {formatCount(video.viewCount)} views{video.syncedAt
							? ` · last synced ${relativeTime(video.syncedAt)}`
							: ""}
					</span>
				</div>
				<span class="actions">
					<button type="button" class="btn btn--sm" onclick={() => act("resync")}>
						<Icon name="sync" size={16} />
						Re-sync
					</button>
					<button type="button" class="btn btn--sm btn--link" onclick={() => act("detach", { youtubeId: video.youtubeId, kind: "video" })}>
						Unlink
					</button>
				</span>
			</section>
		{/if}

		<label class="label">
			Title
			<input class="input input--title" bind:value={draft.title} placeholder="What’s cooking?" />
		</label>
		<label class="label">
			Summary
			<textarea class="textarea textarea--lg" rows="2" bind:value={draft.summary}></textarea>
		</label>

		<StoryEditor
			html={draft.bodyHtml}
			onchange={(html) => (draft.bodyHtml = html)}
			{siteBase}
			chapterCount={video?.chapters.length ?? 0}
			hasVideo={!!video}
			{products}
		/>

		<RecipeFields bind:recipe={draft.recipe} hasVideo={!!video} />
	</div>

	<aside class="side editor-side">
		<section class="panel panel--side">
			<h2 class="panel-title panel-title--sm">Publishing</h2>
			<label class="label">
				Status
				<select class="select" bind:value={draft.status}>
					<option value="published">Published</option>
					<option value="scheduled">Scheduled</option>
					<option value="draft">Draft</option>
				</select>
			</label>
			<label class="label">
				<span>Publish date <span class="hint">Lagos time</span></span>
				<input class="input" type="datetime-local" bind:value={draft.publishAt} />
			</label>
			<label class="label">
				Collection
				<select class="select" bind:value={draft.collectionSlug}>
					<option value="">No collection</option>
					{#each collections as c (c.slug)}
						<option value={c.slug}>{c.name}</option>
					{/each}
				</select>
			</label>
			<div class="tag-list" aria-label="Tags">
				{#each draft.tags as tag (tag)}
					<span class="tag">
						{tag}
						<button type="button" aria-label="Remove tag {tag}" onclick={() => (draft.tags = draft.tags.filter((t) => t !== tag))}>×</button>
					</span>
				{/each}
				{#if tagInput === null}
					<button type="button" class="tag-add" onclick={() => (tagInput = "")}>+ tag</button>
				{:else}
					<input
						class="input input--tag"
						aria-label="New tag"
						bind:value={tagInput}
						use:autofocus
						onblur={addTag}
						onkeydown={(e) => {
							if (e.key === "Enter" || e.key === ",") {
								e.preventDefault();
								addTag();
							}
							if (e.key === "Escape") tagInput = null;
						}}
					/>
				{/if}
			</div>
			{#if !video}
				<label class="label">
					Cover picture
					<span class="input-row">
						<input class="input grow" bind:value={draft.coverUrl} placeholder="https:// or /media/…" />
						<UploadButton alt={draft.title} onuploaded={(item) => (draft.coverUrl = item.url)} />
					</span>
				</label>
				{#if draft.coverUrl.trim()}
					<img class="cover-preview" src={siteUrl(draft.coverUrl.trim())} alt="" />
				{/if}
			{/if}
			{#if post}
				<button type="button" class="btn btn--link btn--danger delete-post" onclick={remove}>
					<Icon name="trash" size={16} />
					Delete post
				</button>
			{/if}
		</section>

		{#if post?.rating}
			<section class="panel panel--side">
				<h2 class="panel-title panel-title--sm">Visitor ratings</h2>
				<p>
					<strong>{post.rating.average.toFixed(1)}</strong> out of 5 from {post.rating.count}
					{post.rating.count === 1 ? "rating" : "ratings"}
				</p>
				<p class="hint">Google can show these stars next to the recipe in search results.</p>
				<button
					type="button"
					class="btn btn--link btn--danger"
					onclick={() => {
						if (confirm("Clear every rating on this post? Use this to remove fake or spam ratings.")) act("clearRatings");
					}}
				>
					Clear ratings
				</button>
			</section>
		{/if}

		<section class="panel panel--side">
			<h2 class="panel-title panel-title--sm">Shorts in this post</h2>
			{#if post?.shorts.length}
				<ul class="short-list">
					{#each post.shorts as short (short.youtubeId)}
						<li>
							{#if short.thumbnailUrl}<img src={siteUrl(short.thumbnailUrl)} alt="" />{:else}<span class="short-list__thumb"></span>{/if}
							<span class="grow">
								<strong>{short.title}</strong>
								<br />
								<span class="muted">Short · {formatShortDate(short.publishedAt)} · {formatCount(short.viewCount)} views</span>
							</span>
							<button
								type="button"
								class="icon-btn"
								aria-label="Remove “{short.title}” from this post"
								onclick={() => act("detach", { youtubeId: short.youtubeId, kind: "short" })}
							>
								<Icon name="close" size={16} />
							</button>
						</li>
					{/each}
				</ul>
			{:else}
				<span class="muted small">{post ? "No Shorts yet." : "Save the post to attach Shorts."}</span>
			{/if}
			{#if post}
				<button type="button" class="btn btn--link add-row" onclick={() => (attaching = true)}>+ Attach a Short</button>
			{/if}
		</section>

		<section class="panel panel--side">
			<div class="panel__head">
				<h2 class="panel-title panel-title--sm">Sponsored post</h2>
				<label class="check check--sm">
					<input type="checkbox" bind:checked={draft.sponsored} />
					On
				</label>
			</div>
			<span class="muted small">Adds a “Made in partnership with …” banner and links the deal in Sponsorships.</span>
			{#if draft.sponsored}
				<label class="label">
					Brand
					<input class="input" bind:value={draft.sponsorName} />
				</label>
			{/if}
		</section>

		<section class="panel panel--side search-preview" aria-label="Search preview">
			<h2 class="panel-title panel-title--sm">Search preview</h2>
			<span class="search-preview__url">{host} › blog › {slug}</span>
			<span class="search-preview__title">{draft.title || "Untitled post"} | Maggie’s</span>
			<span class="search-preview__text">{draft.summary || "Add a summary — it’s what people see under the title in search results."}</span>
		</section>
	</aside>
</div>

{#if attaching && post}
	<Dialog title="Attach a Short" onclose={() => (attaching = false)}>
		{#if shorts.length}
			<ul class="short-list short-list--pick">
				{#each shorts as short (short.youtubeId)}
					<li>
						{#if short.thumbnailUrl}<img src={siteUrl(short.thumbnailUrl)} alt="" />{:else}<span class="short-list__thumb"></span>{/if}
						<span class="grow">
							<strong>{short.title}</strong>
							<br />
							<span class="muted">{formatShortDate(short.publishedAt)} · {formatCount(short.viewCount)} views</span>
						</span>
						<button
							type="button"
							class="btn btn--sm"
							onclick={() => {
								attaching = false;
								act("attach", { youtubeId: short.youtubeId });
							}}
						>
							Attach
						</button>
					</li>
				{/each}
			</ul>
		{:else}
			<p class="muted">Every Short is already in a post. New ones appear after a YouTube sync.</p>
		{/if}
	</Dialog>
{/if}
