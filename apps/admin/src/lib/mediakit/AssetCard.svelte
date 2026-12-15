<script lang="ts">
	import { onDestroy } from "svelte";
	import Icon from "#lib/components/Icon.svelte";
	import type { KitData } from "./kit.ts";
	import type { MotionSettings } from "./motion.ts";
	import { drawAsset, extensionOf, VIDEO_KINDS, type Photo, type VideoKind } from "./render.ts";
	import { FORMATS, type Asset } from "./templates.ts";

	let {
		asset,
		kit,
		photo,
		motion,
		videoKind,
		videoOk,
		ready,
		busy,
		onstill,
		onvideo,
	}: {
		asset: Asset;
		kit: KitData;
		photo: Photo | null;
		motion: MotionSettings;
		videoKind: VideoKind;
		/** Whether this browser can encode that kind of clip. */
		videoOk: boolean;
		/** Fonts loaded; previews wait for them so the type is right. */
		ready: boolean;
		/** Progress of a clip being made for this card, 0–1, or null. */
		busy: number | null;
		onstill: (asset: Asset, save: boolean) => void;
		onvideo: (asset: Asset, save: boolean) => void;
	} = $props();

	let canvas: HTMLCanvasElement;
	let playing = $state(false);
	let frame = 0;

	const size = $derived(FORMATS[asset.format]);
	const thumb = $derived(asset.format === "thumb" || asset.format === "short-thumb");
	// Previews are drawn small, at the screen's pixel density.
	const previewWidth = $derived(asset.format === "9x16" ? 200 : asset.format === "banner" ? 420 : 340);
	const motionOn = $derived(motion.preset !== "none");
	const videoLabel = $derived(VIDEO_KINDS[videoKind].label);
	const videoExt = $derived(extensionOf(videoKind === "webm-alpha" ? "video/webm" : "video/mp4").toUpperCase());

	function paint(t: number | null) {
		if (!canvas) return;
		const dpr = Math.min(2, window.devicePixelRatio || 1);
		const w = Math.round(previewWidth * dpr);
		const h = Math.round((w * size.h) / size.w);
		if (canvas.width !== w || canvas.height !== h) {
			canvas.width = w;
			canvas.height = h;
		}
		drawAsset(canvas, asset, { kit, photo, motion, t });
	}

	$effect(() => {
		// Redraw whenever the words, photo, motion or fonts change.
		void [kit, photo, motion, ready, asset];
		if (!playing) paint(null);
	});

	function play() {
		if (playing) return stop();
		playing = true;
		const start = performance.now();
		const tick = (now: number) => {
			const t = (now - start) / 1000;
			if (!playing) return;
			if (t > motion.duration) {
				stop();
				return;
			}
			paint(t);
			frame = requestAnimationFrame(tick);
		};
		frame = requestAnimationFrame(tick);
	}

	function stop() {
		playing = false;
		cancelAnimationFrame(frame);
		paint(null);
	}

	onDestroy(() => {
		if (frame) cancelAnimationFrame(frame);
	});
</script>

<li class="kit-card" class:kit-card--missing={!!asset.missing}>
	<div class="kit-card__stage" class:kit-card__stage--clear={asset.template.transparent} style:aspect-ratio="{size.w} / {size.h}">
		<canvas bind:this={canvas} aria-label="Preview of {asset.label}"></canvas>
		{#if asset.missing}
			<span class="kit-card__missing">{asset.missing}</span>
		{/if}
		{#if busy !== null}
			<span class="kit-card__busy" role="status">
				Making the video… {Math.round(busy * 100)}%
				<span class="kit-card__bar"><span style:width="{busy * 100}%"></span></span>
			</span>
		{/if}
	</div>
	<div class="kit-card__text">
		<strong title={asset.label}>{asset.label}</strong>
		<span class="muted small">{size.w}×{size.h}{asset.template.transparent ? " · see-through" : ""}</span>
	</div>
	<div class="kit-card__actions">
		<button type="button" class="btn btn--sm" onclick={play} disabled={!motionOn || !!asset.missing} title={motionOn ? "Play the motion" : "Choose a motion to play"}>
			<Icon name="play" size={14} />
			{playing ? "Stop" : "Play"}
		</button>
		<button
			type="button"
			class="btn btn--sm"
			onclick={() => onstill(asset, false)}
			disabled={!!asset.missing}
			title={thumb ? "Download the picture: PNG, or a 95% JPEG when a PNG would be over YouTube’s 2 MB limit" : "Download the picture"}
		>
			<Icon name="download" size={14} />
			{thumb ? "Picture" : "PNG"}
		</button>
		<button
			type="button"
			class="btn btn--sm"
			onclick={() => onvideo(asset, false)}
			disabled={!!asset.missing || busy !== null || !videoOk}
			title={videoOk ? `Download a ${motion.duration}-second ${videoLabel}` : "This browser can’t make that kind of video. Try Chrome or Edge."}
		>
			<Icon name="film" size={14} />
			{videoExt}
		</button>
		<span class="kit-card__save">
			<button type="button" class="btn btn--sm" onclick={() => onstill(asset, true)} disabled={!!asset.missing} title="Save the picture to the media library">
				<Icon name="up" size={14} />
				Save
			</button>
			<button
				type="button"
				class="btn btn--sm"
				onclick={() => onvideo(asset, true)}
				disabled={!!asset.missing || busy !== null || !videoOk}
				title="Save the video to the media library"
			>
				<Icon name="up" size={14} />
				Save video
			</button>
		</span>
	</div>
</li>

<style>
	.kit-card {
		display: flex;
		flex-direction: column;
		border: 1px solid var(--mh-line);
		border-radius: 14px;
		background: var(--mh-white);
		overflow: hidden;
		min-width: 0;
	}
	.kit-card__stage {
		position: relative;
		background: #2b2524;
		display: grid;
		place-items: center;
	}
	.kit-card__stage--clear {
		background: repeating-conic-gradient(#d9d4cf 0 25%, #f3efea 0 50%) 0 0 / 18px 18px;
	}
	canvas {
		display: block;
		width: 100%;
		height: 100%;
	}
	.kit-card--missing canvas {
		opacity: 0.35;
	}
	.kit-card__missing,
	.kit-card__busy {
		position: absolute;
		inset: auto 10px 10px;
		padding: 8px 10px;
		border-radius: 10px;
		background: rgba(35, 31, 32, 0.86);
		color: #fff;
		font-size: 13px;
		font-weight: 700;
		text-align: center;
	}
	.kit-card__bar {
		display: block;
		height: 4px;
		margin-top: 6px;
		border-radius: 4px;
		background: rgba(255, 255, 255, 0.25);
		overflow: hidden;
	}
	.kit-card__bar span {
		display: block;
		height: 100%;
		background: #fff;
		transition: width 0.2s;
	}
	.kit-card__text {
		display: flex;
		flex-direction: column;
		gap: 2px;
		padding: 10px 12px 4px;
		min-width: 0;
	}
	.kit-card__text strong {
		font-size: 14px;
		overflow: hidden;
		text-overflow: ellipsis;
		white-space: nowrap;
	}
	.kit-card__actions {
		display: flex;
		flex-wrap: wrap;
		gap: 6px;
		padding: 8px 12px 12px;
		margin-top: auto;
	}
	.kit-card__save {
		display: flex;
		gap: 6px;
		width: 100%;
	}
</style>
