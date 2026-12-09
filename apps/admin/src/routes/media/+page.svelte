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
		if (!confirm(`Delete “${name}”? Posts or products that use it will show a broken picture.`)) return;
		await act("delete", { key });
	}
</script>

<PageHead title="Media library" sub="Pictures for posts, products and the shop. They’re served from the website at /media/…">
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
	{#if data.items.length}
		<ul class="media-grid">
			{#each data.items as item (item.key)}
				<li class="media-card">
					<img src={siteUrl(item.url)} alt={item.alt} loading="lazy" />
					<span class="media-card__text">
						<strong title={item.name}>{item.name}</strong>
						<span class="muted small">{size(item.size)} · {formatDate(item.uploadedAt)}</span>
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
	{:else}
		<div class="media-empty">
			<Icon name="image" size={36} />
			<h2 class="panel-title">No pictures yet</h2>
			<p class="muted">Drop pictures here, or use Upload. JPEG, PNG, WebP, GIF or AVIF, up to 10 MB each.</p>
		</div>
	{/if}
</section>
