<script lang="ts">
	import { Editor, type ChainedCommands } from "@tiptap/core";
	import StarterKit from "@tiptap/starter-kit";
	import Image from "@tiptap/extension-image";
	import type { Product } from "@maggies/core";
	import { untrack } from "svelte";
	import Dialog from "../components/Dialog.svelte";
	import Icon from "../components/Icon.svelte";
	import UploadButton from "../components/UploadButton.svelte";
	import { ProductBlock, Tip, VideoChapters } from "./extensions.ts";

	type Prompt = { kind: "link" | "image" | "product"; value: string; alt: string };

	/**
	 * The post body. Stored HTML keeps site-relative picture paths (/media/…); here they are shown
	 * from the website's origin so they load inside the studio.
	 */
	let {
		html,
		onchange,
		siteBase,
		chapterCount,
		hasVideo,
		products,
	}: {
		html: string;
		onchange: (html: string) => void;
		siteBase: string;
		chapterCount: number;
		hasVideo: boolean;
		products: Product[];
	} = $props();

	let element: HTMLDivElement;
	let editor = $state<Editor | null>(null);
	// Bumped on every transaction so the toolbar's pressed states follow the cursor.
	let version = $state(0);
	let prompt = $state<Prompt | null>(null);

	const toEditor = (h: string) => h.replace(/(<img\b[^>]*\bsrc=")\/(?!\/)/g, `$1${siteBase}/`);
	const fromEditor = (h: string) => h.split(`src="${siteBase}/`).join('src="/');

	// Rebuild only when the block labels change.
	$effect(() => {
		const options = { count: chapterCount, hasVideo };
		const names = Object.fromEntries(products.map((p) => [p.slug, p.name]));
		const instance = untrack(
			() =>
				new Editor({
					element,
					extensions: [
						StarterKit.configure({ heading: { levels: [2, 3] }, link: { openOnClick: false, autolink: true } }),
						Image,
						Tip,
						VideoChapters.configure(options),
						ProductBlock.configure({ names }),
					],
					content: toEditor(html),
					editorProps: { attributes: { class: "story__content", "aria-label": "Story", role: "textbox", "aria-multiline": "true" } },
					onTransaction: () => version++,
					onUpdate: ({ editor: e }) => onchange(fromEditor(e.isEmpty ? "" : e.getHTML())),
				}),
		);
		editor = instance;
		return () => instance.destroy();
	});

	const active = (name: string, attrs?: Record<string, unknown>) => {
		void version;
		return editor?.isActive(name, attrs) ?? false;
	};
	const run = (command: (chain: ChainedCommands) => ChainedCommands) => editor && command(editor.chain().focus()).run();

	const hasChapters = $derived.by(() => {
		void version;
		let found = false;
		editor?.state.doc.descendants((node) => {
			if (node.type.name === "videoChapters") found = true;
			return !found;
		});
		return found;
	});

	function applyPrompt() {
		if (!prompt || !editor) return;
		const value = prompt.value.trim();
		const chain = editor.chain().focus();
		if (prompt.kind === "link") {
			if (!value) chain.extendMarkRange("link").unsetLink().run();
			else chain.extendMarkRange("link").setLink({ href: /^(https?:|mailto:|\/|#)/.test(value) ? value : `https://${value}` }).run();
		} else if (prompt.kind === "image" && value) {
			chain.setImage({ src: value.startsWith("/") && !value.startsWith("//") ? `${siteBase}${value}` : value, alt: prompt.alt.trim() }).run();
		} else if (prompt.kind === "product" && value) {
			chain.insertContent({ type: "productBlock", attrs: { slug: value } }).run();
		}
		prompt = null;
	}

	function autofocus(node: HTMLInputElement) {
		node.focus();
	}
</script>

{#snippet tool(label: string, pressed: boolean, command: (c: ChainedCommands) => ChainedCommands, content: import("svelte").Snippet)}
	<button type="button" class="story__tool" aria-label={label} aria-pressed={pressed} onclick={() => run(command)}>
		{@render content()}
	</button>
{/snippet}
{#snippet bold()}<b>B</b>{/snippet}
{#snippet italic()}<i>I</i>{/snippet}
{#snippet h2()}<b>H2</b>{/snippet}
{#snippet list()}<Icon name="list" />{/snippet}

<section class="story" aria-label="Story">
	<div role="toolbar" aria-label="Formatting" class="story__toolbar">
		{@render tool("Bold", active("bold"), (c) => c.toggleBold(), bold)}
		{@render tool("Italic", active("italic"), (c) => c.toggleItalic(), italic)}
		{@render tool("Heading", active("heading", { level: 2 }), (c) => c.toggleHeading({ level: 2 }), h2)}
		{@render tool("List", active("bulletList"), (c) => c.toggleBulletList(), list)}
		<button
			type="button"
			class="story__tool"
			aria-label="Link"
			aria-pressed={active("link")}
			onclick={() => (prompt = { kind: "link", value: (editor?.getAttributes("link").href as string) ?? "", alt: "" })}
		>
			<Icon name="link" />
		</button>
		<button type="button" class="story__tool" aria-label="Picture" onclick={() => (prompt = { kind: "image", value: "", alt: "" })}>
			<Icon name="image" />
		</button>
		<span class="story__divider" aria-hidden="true"></span>
		<button
			type="button"
			class="story__tool story__tool--text"
			onclick={() => run((c) => c.insertContent({ type: "tip", content: [{ type: "paragraph" }] }))}
		>
			+ Tip box
		</button>
		<button
			type="button"
			class="story__tool story__tool--text"
			disabled={hasChapters}
			title={hasChapters ? "This post already shows its chapters" : undefined}
			onclick={() => run((c) => c.insertContent({ type: "videoChapters" }))}
		>
			+ Video chapters
		</button>
		<button
			type="button"
			class="story__tool story__tool--text"
			onclick={() => (prompt = { kind: "product", value: products[0]?.slug ?? "", alt: "" })}
		>
			+ Product
		</button>
	</div>
	<div bind:this={element}></div>
</section>

{#if prompt}
	<Dialog
		title={prompt.kind === "link" ? "Link" : prompt.kind === "image" ? "Add a picture" : "Add a product"}
		onclose={() => (prompt = null)}
		onsubmit={applyPrompt}
		submitLabel={prompt.kind === "link" ? "Save link" : "Add"}
	>
		{#if prompt.kind === "product"}
			{#if products.length}
				<label class="label">
					Product
					<select class="select" bind:value={prompt.value}>
						{#each products as p (p.id)}
							<option value={p.slug}>{p.name}</option>
						{/each}
					</select>
				</label>
			{:else}
				<p class="muted">Add a product in Shop &amp; orders first.</p>
			{/if}
		{:else}
			{#if prompt.kind === "image"}
				<label class="label">
					Description for screen readers
					<input class="input" bind:value={prompt.alt} use:autofocus />
				</label>
			{/if}
			<label class="label">
				{prompt.kind === "link" ? "Web address (leave empty to remove the link)" : "Picture address"}
				{#if prompt.kind === "link"}
					<input class="input" bind:value={prompt.value} placeholder="https://" use:autofocus />
				{:else}
					<span class="input-row">
						<input class="input grow" bind:value={prompt.value} placeholder="https:// or /media/…" />
						<UploadButton
							alt={prompt.alt}
							small={false}
							onuploaded={(item) => {
								if (!prompt) return;
								prompt.value = item.url;
								if (!prompt.alt) prompt.alt = item.alt;
							}}
						/>
					</span>
				{/if}
			</label>
		{/if}
	</Dialog>
{/if}
