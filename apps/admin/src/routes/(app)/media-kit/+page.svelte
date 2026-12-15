<script lang="ts">
	import { onMount } from "svelte";
	import { beforeNavigate, goto } from "$app/navigation";
	import Icon from "#lib/components/Icon.svelte";
	import PageHead from "#lib/components/PageHead.svelte";
	import UploadButton from "#lib/components/UploadButton.svelte";
	import { act } from "#lib/act.ts";
	import { notify } from "#lib/toast.svelte.ts";
	import AssetCard from "#lib/mediakit/AssetCard.svelte";
	import { cleanKit, emptyKit, type Callout, type KitData } from "#lib/mediakit/kit.ts";
	import { PRESETS, type MotionSettings, type Preset } from "#lib/mediakit/motion.ts";
	import {
		canMakeVideo,
		download,
		extensionOf,
		loadFonts,
		loadPhoto,
		renderStill,
		YOUTUBE_THUMB_BYTES,
		isThumbnail,
		renderVideo,
		VIDEO_KINDS,
		videoKindFor,
		zip,
		type Photo,
	} from "#lib/mediakit/render.ts";
	import { assetsFor, GROUPS, type Asset, type Format, type Group } from "#lib/mediakit/templates.ts";

	let { data } = $props();

	const open = $derived(data.open);

	// ——— The kit being edited ———

	type Lists = { sections: string; tips: string; ingredients: string; callouts: string };
	const listsOf = (k: KitData): Lists => ({
		sections: k.sections.join("\n"),
		tips: k.tips.join("\n"),
		ingredients: k.ingredients.join("\n"),
		callouts: k.callouts.map((c) => (c.label ? `${c.label}: ${c.value}` : c.value)).join("\n"),
	});
	const lines = (s: string) =>
		s
			.split("\n")
			.map((l) => l.trim())
			.filter(Boolean);
	const callouts = (s: string): Callout[] =>
		lines(s).map((l) => {
			const i = l.indexOf(":");
			return i > 0 ? { label: l.slice(0, i).trim(), value: l.slice(i + 1).trim() } : { label: "", value: l };
		});

	let kit = $state<KitData>(emptyKit());
	let lists = $state<Lists>(listsOf(emptyKit()));
	let kitId = $state<string | null>(null);
	let savedJson = $state("");
	let saving = $state(false);
	let loadedFor = "";

	// Load the kit when a different one is opened (not when the page's data refreshes).
	$effect.pre(() => {
		const key = open ? `${open.youtubeId ?? ""}|${open.id ?? ""}|${open.youtubeId || open.id ? "" : "new"}` : "";
		if (key === loadedFor) return;
		loadedFor = key;
		const start = open?.data ?? emptyKit();
		kit = structuredClone(start);
		lists = listsOf(start);
		kitId = open?.id ?? null;
		savedJson = JSON.stringify(cleanKit(start));
	});

	/** The kit as it will be saved and drawn: lists parsed, text trimmed. */
	const current = $derived(
		cleanKit({ ...kit, sections: lines(lists.sections), tips: lines(lists.tips), ingredients: lines(lists.ingredients), callouts: callouts(lists.callouts) }),
	);
	const dirty = $derived(!!open && JSON.stringify(current) !== savedJson);

	// The previews redraw a moment after typing stops.
	let drawn = $state<KitData>(emptyKit());
	$effect(() => {
		const next = current;
		const timer = setTimeout(() => (drawn = next), 180);
		return () => clearTimeout(timer);
	});

	// ——— Fonts, photo and what this browser can encode ———

	let ready = $state(false);
	let fontsFailed = $state(false);
	let photo = $state<Photo | null>(null);
	let photoFailed = $state(false);
	let support = $state({ mp4: true, webm: false });

	onMount(() => {
		loadFonts().then((ok) => {
			ready = true;
			fontsFailed = !ok;
		});
		Promise.all([canMakeVideo("mp4", "16x9"), canMakeVideo("webm-alpha", "16x9")]).then(([mp4, webm]) => {
			support = { mp4, webm };
			if (!webm) overlayKind = "mp4-green";
		});
	});

	$effect(() => {
		const url = drawn.photoUrl;
		let live = true;
		photoFailed = false;
		loadPhoto(url).then((img) => {
			if (!live) return;
			photo = img;
			photoFailed = !!url && !img;
		});
		return () => {
			live = false;
		};
	});

	// ——— Settings ———

	let formats = $state<Format[]>(["short-thumb", "thumb", "16x9", "9x16", "banner"]);
	let preset = $state<Preset>("rise");
	let length = $state<"auto" | number>("auto");
	let drift = $state(true);
	let overlayExit = $state(true);
	let overlayKind = $state<"webm-alpha" | "mp4-green">("webm-alpha");

	const motionFor = (a: Asset): MotionSettings => ({
		preset,
		duration: length === "auto" ? a.template.seconds : length,
		exit: a.template.transparent && overlayExit,
		drift,
	});
	const kindFor = (a: Asset) => videoKindFor(a, overlayKind);
	const canVideo = (a: Asset) => (kindFor(a) === "webm-alpha" ? support.webm : support.mp4);

	const assets = $derived(assetsFor(drawn, formats));
	const groups = $derived(
		(Object.keys(GROUPS) as Group[])
			.map((g) => ({ id: g, name: GROUPS[g], items: assets.filter((a) => a.template.group === g) }))
			.filter((g) => g.items.length),
	);
	const ready_assets = $derived(assets.filter((a) => !a.missing));

	// ——— Choosing a video ———

	const videos = $derived(data.videos.filter((v) => v.kind === "video"));
	const shorts = $derived(data.videos.filter((v) => v.kind === "short"));
	const choice = $derived(open ? (open.youtubeId ? `video:${open.youtubeId}` : open.id ? `kit:${open.id}` : "new") : "");

	function choose(value: string) {
		if (!value) return;
		const [kind, id] = value.split(":");
		goto(kind === "video" ? `?video=${id}` : kind === "kit" ? `?kit=${id}` : "?new");
	}

	beforeNavigate((nav) => {
		if (dirty && !saving && !confirm("This kit has changes that aren’t saved. Leave without saving?")) nav.cancel();
	});

	// ——— Saving the kit ———

	async function save() {
		if (!open) return;
		saving = true;
		const result = await act<{ message?: string; id?: string }>("save", { id: kitId, youtubeId: open.youtubeId, data: current }, { reload: false });
		saving = false;
		if (!result?.id) return;
		savedJson = JSON.stringify(current);
		const wasNew = !kitId;
		kitId = result.id;
		if (wasNew && !open.youtubeId) {
			loadedFor = `|${result.id}|`;
			await goto(`?kit=${result.id}`, { replace: true, refreshAll: true });
		}
	}

	async function remove() {
		if (!kitId || !confirm("Delete this kit? Assets already saved to the media library stay there.")) return;
		savedJson = JSON.stringify(current);
		if (await act("delete", { id: kitId }, { reload: false })) {
			kitId = null;
			savedJson = "";
			await goto("/media-kit", { refreshAll: true });
		}
	}

	function refill() {
		if (!open?.draft || !confirm("Replace the words with a fresh draft from the video and its post?")) return;
		kit = structuredClone(open.draft);
		lists = listsOf(open.draft);
	}

	// ——— Making files ———

	let busy = $state<Record<string, number>>({});
	let bulk = $state<string | null>(null);

	const fileName = (a: Asset, type: string) => `${a.file}.${extensionOf(type)}`;

	async function saveToLibrary(a: Asset, blob: Blob, motion: string): Promise<boolean> {
		const form = new FormData();
		const name = fileName(a, blob.type);
		form.set("file", new File([blob], name, { type: blob.type }));
		form.set("name", name);
		form.set("alt", `${a.template.name}${drawn.title ? ` for ${drawn.title}` : ""}`);
		form.set("template", a.template.id);
		form.set("format", a.format);
		form.set("motion", motion);
		form.set("youtubeId", open?.youtubeId ?? "");
		form.set("kitId", kitId ?? "");
		form.set("transparent", a.template.transparent && !(blob.type === "video/mp4") ? "1" : "0");
		try {
			const res = await fetch("/api/media-kit/asset", { method: "POST", body: form });
			if (res.ok) return true;
			const err = (await res.json().catch(() => ({}))) as { message?: string };
			notify(err.message ?? `Couldn’t save ${name} (${res.status}).`, "error");
		} catch {
			notify("Couldn’t reach the studio. Check your connection and try again.", "error");
		}
		return false;
	}

	const stillOf = (a: Asset) => renderStill(a, { kit: drawn, photo, motion: motionFor(a) });

	async function still(a: Asset, toLibrary: boolean) {
		try {
			const blob = await stillOf(a);
			const tooBig = isThumbnail(a) && blob.size > YOUTUBE_THUMB_BYTES;
			const warning = `This picture is ${(blob.size / 1024 / 1024).toFixed(1)} MB, and YouTube takes thumbnails up to 2 MB. A smaller or simpler photo brings it down.`;
			if (!toLibrary) {
				download(blob, fileName(a, blob.type));
				if (tooBig) notify(warning, "error");
				return;
			}
			if (await saveToLibrary(a, blob, "Still")) notify(tooBig ? `Saved to the media library. ${warning}` : "Saved to the media library.", tooBig ? "error" : undefined);
		} catch (e) {
			notify((e as Error).message || "Couldn’t make the picture.", "error");
		}
	}

	async function clip(a: Asset, toLibrary: boolean): Promise<Blob | null> {
		busy = { ...busy, [a.key]: 0 };
		try {
			const blob = await renderVideo(a, { kit: drawn, photo, motion: motionFor(a) }, kindFor(a), (p) => (busy = { ...busy, [a.key]: p }));
			if (toLibrary) {
				if (await saveToLibrary(a, blob, PRESETS[preset])) notify("Video saved to the media library.");
			} else download(blob, fileName(a, blob.type));
			return blob;
		} catch (e) {
			notify(`Couldn’t make the video: ${(e as Error).message || "the browser stopped it"}.`, "error");
			return null;
		} finally {
			const { [a.key]: _, ...rest } = busy;
			busy = rest;
		}
	}

	async function allStills(toLibrary: boolean) {
		const list = ready_assets;
		if (!list.length) return;
		const files: { name: string; blob: Blob }[] = [];
		let saved = 0;
		for (const [i, a] of list.entries()) {
			bulk = `${toLibrary ? "Saving" : "Making"} picture ${i + 1} of ${list.length}…`;
			try {
				const blob = await stillOf(a);
				if (toLibrary) saved += (await saveToLibrary(a, blob, "Still")) ? 1 : 0;
				else files.push({ name: fileName(a, blob.type), blob });
			} catch {
				/* skip the one that failed */
			}
		}
		bulk = null;
		if (toLibrary) notify(`${saved} of ${list.length} pictures saved to the media library.`);
		else download(await zip(files), `${list[0]!.file.split("-").slice(0, -2).join("-") || "media"}-kit-pictures.zip`);
	}

	async function allVideos() {
		const list = ready_assets.filter(canVideo);
		if (!list.length) return;
		if (!confirm(`Make ${list.length} videos? This takes a while; keep this tab open.`)) return;
		const files: { name: string; blob: Blob }[] = [];
		const failed: string[] = [];
		let reason = "";
		for (const [i, a] of list.entries()) {
			bulk = `Making video ${i + 1} of ${list.length}…`;
			busy = { ...busy, [a.key]: 0 };
			try {
				const blob = await renderVideo(a, { kit: drawn, photo, motion: motionFor(a) }, kindFor(a), (p) => (busy = { ...busy, [a.key]: p }));
				files.push({ name: fileName(a, blob.type), blob });
			} catch (e) {
				failed.push(a.label);
				reason ||= (e as Error).message;
			} finally {
				const { [a.key]: _, ...rest } = busy;
				busy = rest;
			}
		}
		bulk = null;
		if (files.length) download(await zip(files), `${slugTitle()}-kit-videos.zip`);
		if (failed.length) {
			notify(
				`${failed.length} of ${list.length} videos couldn’t be made${reason ? `: ${reason}` : ""}. First one: ${failed[0]}.`,
				"error",
			);
		}
	}

	const slugTitle = () =>
		(drawn.title || "media")
			.toLowerCase()
			.replace(/[^\w\s-]/g, "")
			.trim()
			.replace(/\s+/g, "-")
			.slice(0, 40);

	function toggleFormat(f: Format) {
		formats = formats.includes(f) ? formats.filter((x) => x !== f) : [...formats, f];
	}

	const ytThumb = $derived(open?.youtubeId ? `https://i.ytimg.com/vi/${open.youtubeId}/maxresdefault.jpg` : "");
</script>

<svelte:window
	onbeforeunload={(e) => {
		if (dirty) e.preventDefault();
	}}
/>

<PageHead title="Media kit" sub="Titles, cards, overlays and thumbnails for a video, in Maggie’s look. Fill in the words, then download them or save them to the media library.">
	{#if open}
		{#if open.draft}
			<button type="button" class="btn" onclick={refill}>
				<Icon name="sync" size={16} />
				Refill from video
			</button>
		{/if}
		<button type="button" class="btn btn--primary" onclick={save} disabled={saving || (!dirty && !!kitId)}>
			{saving ? "Saving…" : dirty || !kitId ? "Save kit" : "Saved"}
		</button>
	{/if}
</PageHead>

<section class="panel panel--pad kit-pick">
	<div class="kit-pick__row">
	<label class="label grow">
		Start from a video or Short
		<select class="select" value={choice} onchange={(e) => choose(e.currentTarget.value)}>
			<option value="" disabled>Choose a video or Short…</option>
			{#if videos.length}
				<optgroup label="Videos">
					{#each videos as v (v.youtubeId)}<option value="video:{v.youtubeId}">{v.title}{v.kitId ? " · kit saved" : ""}</option>{/each}
				</optgroup>
			{/if}
			{#if shorts.length}
				<optgroup label="Shorts">
					{#each shorts as v (v.youtubeId)}<option value="video:{v.youtubeId}">{v.title}{v.kitId ? " · kit saved" : ""}</option>{/each}
				</optgroup>
			{/if}
			{#if data.loose.length}
				<optgroup label="Kits made from scratch">
					{#each data.loose as k (k.id)}<option value="kit:{k.id}">{k.name}</option>{/each}
				</optgroup>
			{/if}
			<option value="new">Blank kit, from scratch</option>
		</select>
	</label>
	<span class="kit-pick__or muted">or</span>
	<button type="button" class="btn btn--md" class:btn--primary={!open} onclick={() => choose("new")}>
		<Icon name="plus" size={16} />
		Start from scratch
	</button>
	</div>
	{#if open}
		<p class="hint">
			{#if open.saved && open.updatedAt}
				Saved {new Date(open.updatedAt).toLocaleString("en-GB", { dateStyle: "medium", timeStyle: "short" })}{open.updatedBy ? ` by ${open.updatedBy}` : ""}.
			{:else if open.youtubeId}
				A first draft from the video and its post. Check it, then save.
			{:else}
				A blank kit: type the words for any video, even one that isn’t filmed yet. Save it to come back to it.
			{/if}
			{#if dirty}<strong class="kit-unsaved">Unsaved changes.</strong>{/if}
		</p>
	{/if}
</section>

{#if !open}
	<section class="panel panel--pad kit-empty">
		<Icon name="sparkle" size={36} />
		<h2 class="panel-title">Make a media kit</h2>
		<p class="muted">
			Pick a video above and the kit fills itself in from its chapters and its post’s recipe: title, sections, ingredients and times. Or start from scratch and type the words yourself. Change any of them and every thumbnail, card and overlay updates.
		</p>
		<button type="button" class="btn btn--primary btn--md" onclick={() => choose("new")}>
			<Icon name="plus" size={16} />
			Start from scratch
		</button>
	</section>
{:else}
	<div class="kit-layout">
		<form class="panel panel--pad kit-form" onsubmit={(e) => (e.preventDefault(), save())}>
			<fieldset>
				<legend>Title</legend>
				<label class="label">Title <input class="input" bind:value={kit.title} placeholder="Crunchy honey granola" /></label>
				<label class="label">Eyebrow <input class="input" bind:value={kit.eyebrow} placeholder="Breakfast · Healthy swaps" /></label>
				<label class="label">Tagline <input class="input" bind:value={kit.tagline} placeholder="One short line about the dish" /></label>
				<div class="field-grid">
					<label class="label">Prep <input class="input" bind:value={kit.prep} placeholder="10 min" /></label>
					<label class="label">Cook <input class="input" bind:value={kit.cook} placeholder="25 min" /></label>
					<label class="label">Serves <input class="input" bind:value={kit.serves} placeholder="6" /></label>
					<label class="label">Recipe no. <input class="input" bind:value={kit.recipeNumber} placeholder="01" /></label>
				</div>
			</fieldset>

			<fieldset>
				<legend>Speaker</legend>
				<div class="field-grid">
					<label class="label">Name <input class="input" bind:value={kit.speakerName} /></label>
					<label class="label">Role <input class="input" bind:value={kit.speakerRole} /></label>
				</div>
			</fieldset>

			<fieldset>
				<legend>Sections, tips and callouts</legend>
				<label class="label">
					Section titles <span class="hint">One per line. Each gets a chapter card and a chapter tag.</span>
					<textarea class="textarea" rows="5" bind:value={lists.sections} placeholder={"Toast the oats\nMix the clusters\nBake low and slow"}></textarea>
				</label>
				<label class="label">
					Tips <span class="hint">One per line.</span>
					<textarea class="textarea" rows="3" bind:value={lists.tips} placeholder="Press the mixture down before baking, then let it cool before you break it up."></textarea>
				</label>
				<label class="label">
					Callouts <span class="hint">One per line, label then value, e.g. Air fryer: 150°C · 25 min</span>
					<textarea class="textarea" rows="3" bind:value={lists.callouts} placeholder={"Air fryer: 150°C · 25 min\nOven: 160°C · 30 min"}></textarea>
				</label>
				<label class="label">
					Ingredients <span class="hint">One per line, up to 24.</span>
					<textarea class="textarea" rows="6" bind:value={lists.ingredients} placeholder={"Rolled oats\nAlmonds, chopped\nHoney"}></textarea>
				</label>
			</fieldset>

			<fieldset>
				<legend>Shorts</legend>
				<label class="label">Hook <input class="input" bind:value={kit.hook} placeholder="The secret to BIG granola clusters" /></label>
				<div class="field-grid">
					<label class="label">Hook tab <input class="input" bind:value={kit.hookLabel} /></label>
				</div>
				<div class="field-grid field-grid--wide">
					<label class="label">End card title <input class="input" bind:value={kit.shortsEndTitle} /></label>
					<label class="label">End card line <input class="input" bind:value={kit.shortsEndLine} /></label>
				</div>
			</fieldset>

			<fieldset>
				<legend>Calls to action and end screen</legend>
				<div class="field-grid field-grid--wide">
					<label class="label">Subscribe pill <input class="input" bind:value={kit.subscribeCta} /></label>
					<label class="label">Recipe pill <input class="input" bind:value={kit.recipeCta} /></label>
					<label class="label">End screen title <input class="input" bind:value={kit.endTitle} /></label>
					<label class="label">End screen line <input class="input" bind:value={kit.endLine} /></label>
				</div>
			</fieldset>

			<fieldset>
				<legend>Thumbnail</legend>
				<label class="label">
					Thumbnail text <span class="hint">2–5 words that name the dish, e.g. “Granola binder recipe”. Leave blank to use the title.</span>
					<input class="input" bind:value={kit.thumbText} placeholder={kit.title || "Zobo three ways"} maxlength="60" />
				</label>
				<label class="label">
					Photo address
					<input class="input" bind:value={kit.photoUrl} placeholder="/media/u/… or a YouTube thumbnail" />
				</label>
				{#if photoFailed}<p class="error-text">That photo couldn’t be loaded. Use one from the media library or the video’s YouTube thumbnail.</p>{/if}
				<div class="kit-photo-actions">
					{#if ytThumb}
						<button type="button" class="btn btn--sm" onclick={() => (kit.photoUrl = ytThumb)}>Use YouTube thumbnail</button>
					{/if}
					<UploadButton small label="Upload a photo" alt={kit.title} onuploaded={(item) => (kit.photoUrl = item.url)} />
				</div>
			</fieldset>

			{#if kitId}
				<button type="button" class="btn btn--sm btn--danger kit-delete" onclick={remove}>
					<Icon name="trash" size={14} />
					Delete kit
				</button>
			{/if}
		</form>

		<div class="kit-assets">
			<section class="panel panel--pad kit-settings" aria-label="Formats and motion">
				<div class="kit-settings__row">
					<span class="label">Formats</span>
					<label class="check check--sm"><input type="checkbox" checked={formats.includes("short-thumb")} onchange={() => toggleFormat("short-thumb")} /> Shorts thumbnail 1080×1920</label>
					<label class="check check--sm"><input type="checkbox" checked={formats.includes("thumb")} onchange={() => toggleFormat("thumb")} /> Thumbnail 1280×720</label>
					<label class="check check--sm"><input type="checkbox" checked={formats.includes("16x9")} onchange={() => toggleFormat("16x9")} /> Video 16:9</label>
					<label class="check check--sm"><input type="checkbox" checked={formats.includes("9x16")} onchange={() => toggleFormat("9x16")} /> Shorts 9:16</label>
					<label class="check check--sm"><input type="checkbox" checked={formats.includes("banner")} onchange={() => toggleFormat("banner")} /> Channel banner</label>
				</div>
				<div class="kit-settings__row">
					<label class="label">
						Motion
						<select class="select select--sm" bind:value={preset}>
							{#each Object.entries(PRESETS) as [id, name] (id)}<option value={id}>{name}</option>{/each}
						</select>
					</label>
					<label class="label">
						Length
						<select class="select select--sm" bind:value={length}>
							<option value="auto">Suggested</option>
							{#each [3, 4, 5, 6, 8, 10, 15, 20] as s (s)}<option value={s}>{s} seconds</option>{/each}
						</select>
					</label>
					<label class="label">
						Overlay videos
						<select class="select select--sm" bind:value={overlayKind}>
							<option value="webm-alpha" disabled={!support.webm}>{VIDEO_KINDS["webm-alpha"].label}{support.webm ? "" : " (not in this browser)"}</option>
							<option value="mp4-green">{VIDEO_KINDS["mp4-green"].label}</option>
						</select>
					</label>
					<label class="check check--sm"><input type="checkbox" bind:checked={drift} disabled={preset === "none"} /> Background mark drifts</label>
					<label class="check check--sm"><input type="checkbox" bind:checked={overlayExit} disabled={preset === "none"} /> Overlays animate out</label>
				</div>
				<p class="hint">
					{VIDEO_KINDS[overlayKind].help} Cards and thumbnails are MP4.
					{#if !support.mp4}<strong>This browser can’t make videos. Use Chrome or Edge, or download pictures.</strong>{/if}
					{#if fontsFailed}<strong>The kit’s fonts didn’t load, so previews use stand-ins. Check the connection and reload.</strong>{/if}
				</p>
				<div class="kit-settings__row">
					<button type="button" class="btn btn--sm" onclick={() => allStills(false)} disabled={!!bulk || !ready_assets.length}>
						<Icon name="download" size={14} />
						Download all pictures (.zip)
					</button>
					<button type="button" class="btn btn--sm" onclick={() => allVideos()} disabled={!!bulk || !ready_assets.length || preset === "none"}>
						<Icon name="film" size={14} />
						Download all videos (.zip)
					</button>
					<button type="button" class="btn btn--sm" onclick={() => allStills(true)} disabled={!!bulk || !ready_assets.length}>
						<Icon name="up" size={14} />
						Save all pictures to library
					</button>
					{#if bulk}<span class="muted small" role="status">{bulk}</span>{/if}
				</div>
			</section>

			<nav class="kit-jump" aria-label="Jump to">
				{#each groups as g (g.id)}
					<a class="btn btn--sm" href="#kit-{g.id}">{g.name} <span class="muted">{g.items.length}</span></a>
				{/each}
			</nav>

			{#each groups as g (g.id)}
				<section class="kit-group" aria-labelledby="kit-{g.id}">
					<h2 class="panel-title" id="kit-{g.id}">{g.name}</h2>
					<ul class="kit-grid">
						{#each g.items as a (a.key)}
							<AssetCard
								asset={a}
								kit={drawn}
								{photo}
								motion={motionFor(a)}
								videoKind={kindFor(a)}
								videoOk={canVideo(a)}
								{ready}
								busy={busy[a.key] ?? null}
								onstill={still}
								onvideo={clip}
							/>
						{/each}
					</ul>
				</section>
			{/each}
		</div>
	</div>
{/if}

<style>
	.kit-pick {
		display: flex;
		flex-direction: column;
		gap: 8px;
		margin-bottom: 20px;
	}
	.kit-pick__row {
		display: flex;
		flex-wrap: wrap;
		align-items: flex-end;
		gap: 12px;
	}
	.kit-pick__row .label {
		flex: 1 1 360px;
	}
	.kit-pick__or {
		padding-bottom: 11px;
		font-size: 13px;
	}
	.kit-jump {
		display: flex;
		flex-wrap: wrap;
		gap: 8px;
		position: sticky;
		top: 0;
		z-index: 2;
		padding: 10px 0;
		background: var(--mh-admin-ground);
	}
	.kit-jump .muted {
		font-weight: 600;
	}
	.kit-group {
		scroll-margin-top: 64px;
	}
	.kit-pick .hint {
		margin: 0;
	}
	.kit-unsaved {
		color: var(--mh-tomato-ink);
		margin-left: 6px;
	}
	.kit-empty {
		display: flex;
		flex-direction: column;
		align-items: center;
		gap: 10px;
		text-align: center;
		padding: 48px 24px;
		color: var(--mh-text-muted);
	}
	.kit-empty p {
		max-width: 560px;
		margin: 0;
	}
	.kit-layout {
		display: grid;
		grid-template-columns: minmax(300px, 380px) minmax(0, 1fr);
		gap: 20px;
		align-items: start;
	}
	.kit-form {
		position: sticky;
		top: 16px;
		max-height: calc(100vh - 32px);
		overflow: auto;
		display: flex;
		flex-direction: column;
		gap: 18px;
	}
	fieldset {
		border: 0;
		margin: 0;
		padding: 0;
		display: flex;
		flex-direction: column;
		gap: 12px;
	}
	legend {
		font-family: var(--mh-font-display);
		font-weight: 700;
		font-size: 17px;
		color: var(--mh-cocoa);
		margin-bottom: 10px;
		padding: 0;
	}
	.label .hint {
		font-weight: 500;
		margin: 0;
	}
	.kit-photo-actions {
		display: flex;
		flex-wrap: wrap;
		gap: 8px;
	}
	.kit-delete {
		align-self: flex-start;
	}
	.kit-assets {
		display: flex;
		flex-direction: column;
		gap: 24px;
		min-width: 0;
	}
	.kit-settings {
		display: flex;
		flex-direction: column;
		gap: 12px;
	}
	.kit-settings .hint {
		margin: 0;
	}
	.kit-settings__row {
		display: flex;
		flex-wrap: wrap;
		align-items: flex-end;
		gap: 12px 18px;
	}
	.kit-settings__row > .label:first-child:not(:has(select)) {
		align-self: center;
	}
	.kit-group {
		display: flex;
		flex-direction: column;
		gap: 12px;
	}
	.kit-grid {
		list-style: none;
		margin: 0;
		padding: 0;
		display: grid;
		grid-template-columns: repeat(auto-fill, minmax(250px, 1fr));
		gap: 16px;
		align-items: start;
	}
	@media (max-width: 1000px) {
		.kit-layout {
			grid-template-columns: 1fr;
		}
		.kit-form {
			position: static;
			max-height: none;
		}
	}
</style>
