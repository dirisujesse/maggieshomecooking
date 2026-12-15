<script lang="ts">
	import { formatDate } from "@maggies/core";
	import { refreshAll } from "$app/navigation";
	import Icon from "#lib/components/Icon.svelte";
	import PageHead from "#lib/components/PageHead.svelte";
	import { act } from "#lib/act.ts";
	import { siteUrl } from "#lib/site.ts";
	import { notify } from "#lib/toast.svelte.ts";
	import { ACCEPT, uploadPicture } from "#lib/upload.ts";

	let { data } = $props();

	type Filter = "all" | "uploads" | "kit";
	let filter = $state<Filter>("all");
	const shown = $derived(
		data.items.filter((i) => (filter === "all" ? true : filter === "kit" ? i.source === "media-kit" : i.source !== "media-kit")),
	);
	const kitCount = $derived(data.items.filter((i) => i.source === "media-kit").length);
	let input: HTMLInputElement;
	let uploading = $state(0);
	let dragging = $state(false);

	const size = (bytes: number) => (bytes >= 1024 * 1024 ? `${(bytes / 1024 / 1024).toFixed(1)} MB` : `${Math.max(1, Math.round(bytes / 1024))} KB`);

	async function upload(files: FileList | File[] | null | undefined) {
		const list = [...(files ?? [])];
		if (!list.length) return;
		uploading = list.length;
		let done = 0;
		for (const file of list) {
			if (await uploadPicture(file)) done++;
			uploading--;
		}
		if (done) notify(done === 1 ? "Picture uploaded." : `${done} pictures uploaded.`);
		await refreshAll();
	}

	async function copy(url: string) {
		await navigator.clipboard.writeText(url);
		notify("Link copied. Paste it into a post, a product or the editor’s picture box.");
	}

	async function remove(key: string, name: string) {
		if (!confirm(`Delete “${name}”? Anything that uses it will show it as missing.`)) return;
		await act("delete", { key });
	}
</script>

<PageHead title="Media library" sub="Pictures and clips for posts, products, the shop and videos. They’re served from the website at /media/…">
	<button type="button" class="btn btn--primary" onclick={() => input.click()} disabled={uploading > 0}>
		<Icon name="up" stroke-width="2.4" />
		{uploading ? `Uploading ${uploading}…` : "Upload pictures"}
	</button>
	<input
		bind:this={input}
		type="file"
		accept={ACCEPT}
		multiple
		class="visually-hidden"
		tabindex="-1"
		aria-hidden="true"
		onchange={async () => {
			await upload(input.files);
			input.value = "";
		}}
	/>
</PageHead>

<section
	class="panel media-drop"
	class:is-over={dragging}
	aria-label="Pictures"
	ondragover={(e) => {
		if (!e.dataTransfer?.types.includes("Files")) return;
		e.preventDefault();
		dragging = true;
	}}
	ondragleave={() => (dragging = false)}
	ondrop={(e) => {
		e.preventDefault();
		dragging = false;
		upload(e.dataTransfer?.files);
	}}
>
	{#if kitCount}
		<div class="media-filter" role="group" aria-label="Show">
			{#each [["all", "Everything"], ["uploads", "Uploads"], ["kit", `Media kit (${kitCount})`]] as [id, label] (id)}
				<button type="button" class="btn btn--sm" class:btn--dark={filter === id} aria-pressed={filter === id} onclick={() => (filter = id as Filter)}>{label}</button>
			{/each}
		</div>
	{/if}
	{#if shown.length}
		<ul class="media-grid">
			{#each shown as item (item.key)}
				<li class="media-card">
					<span class="media-card__thumb" class:media-card__thumb--clear={item.transparent} class:media-card__thumb--fit={item.source === "media-kit"}>
						{#if item.kind === "video"}
							<!-- svelte-ignore a11y_media_has_caption -->
							<video
								src={siteUrl(item.url)}
								muted
								loop
								playsinline
								preload="metadata"
								aria-label={item.alt || item.name}
								onmouseenter={(e) => e.currentTarget.play().catch(() => {})}
								onmouseleave={(e) => e.currentTarget.pause()}
							></video>
							<span class="media-card__kind"><Icon name="film" size={12} /> Video</span>
						{:else}
							<img src={siteUrl(item.url)} alt={item.alt} loading="lazy" />
						{/if}
						{#if item.source === "media-kit"}<span class="media-card__badge"><Icon name="sparkle" size={12} /> Media kit</span>{/if}
					</span>
					<span class="media-card__text">
						<strong title={item.name}>{item.name}</strong>
						<span class="muted small">{size(item.size)} · {formatDate(item.uploadedAt)}{item.motion && item.motion !== "Still" ? ` · ${item.motion}` : ""}</span>
					</span>
					<span class="media-card__actions">
						<button type="button" class="btn btn--sm" onclick={() => copy(item.url)}>
							<Icon name="link" size={16} />
							Copy link
						</button>
						<button type="button" class="icon-btn" aria-label="Delete {item.name}" onclick={() => remove(item.key, item.name)}>
							<Icon name="trash" size={16} />
						</button>
					</span>
				</li>
			{/each}
		</ul>
		{#if data.next}
			<div class="table-foot">
				<span class="muted">Showing the first {data.items.length} pictures.</span>
				<a class="btn btn--sm" href="/media?after={encodeURIComponent(data.next)}">More</a>
			</div>
		{/if}
	{:else if data.items.length}
		<div class="media-empty">
			<p class="muted">Nothing here yet.</p>
		</div>
	{:else}
		<div class="media-empty">
			<Icon name="image" size={36} />
			<h2 class="panel-title">No pictures yet</h2>
			<p class="muted">Drop pictures here, or use Upload. JPEG, PNG, WebP, GIF or AVIF, up to 10 MB each.</p>
		</div>
	{/if}
</section>

<style>
	.media-filter {
		display: flex;
		gap: 8px;
		padding: 20px 20px 0;
	}
	.media-card__thumb {
		position: relative;
		display: block;
		aspect-ratio: 4 / 3;
		background: var(--mh-chip);
	}
	.media-card__thumb--clear {
		background: repeating-conic-gradient(#e4dfda 0 25%, #f6f3ef 0 50%) 0 0 / 14px 14px;
	}
	.media-card__thumb :global(img),
	.media-card__thumb video {
		width: 100%;
		height: 100%;
		aspect-ratio: auto;
		object-fit: cover;
		display: block;
		background: transparent;
	}
	.media-card__thumb--fit :global(img),
	.media-card__thumb--fit video {
		object-fit: contain;
	}
	.media-card__badge,
	.media-card__kind {
		position: absolute;
		top: 8px;
		display: inline-flex;
		align-items: center;
		gap: 4px;
		padding: 3px 8px;
		border-radius: 999px;
		font-size: 11px;
		font-weight: 700;
		color: #fff;
		background: rgba(35, 31, 32, 0.78);
	}
	.media-card__badge {
		left: 8px;
		background: #dc3727;
	}
	.media-card__kind {
		right: 8px;
	}
</style>
