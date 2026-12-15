<script lang="ts">
	import type { Settings } from "@maggies/core";
	import { untrack } from "svelte";
	import { act } from "#lib/act.ts";
	import { notify } from "#lib/toast.svelte.ts";

	let { data } = $props();

	type Kind = "text" | "url" | "email" | "number" | "naira" | "lines";
	interface Field {
	  key: string;
	  label: string;
	  kind?: Kind;
	  hint?: string;
	}
	
	const GROUPS: { title: string; note?: string; fields: Field[] }[] = [
	  {
	    title: "You",
	    fields: [
	      { key: "owner_name", label: "Your name", hint: "Used in greetings and on the site" },
	      { key: "contact_email", label: "Contact email", kind: "email", hint: "New-upload alerts are emailed here" },
	      { key: "hero_sticker", label: "Home page sticker", hint: "The handwritten note on the home page hero" },
	    ],
	  },
	  {
	    title: "Channel & links",
	    note: "Channel numbers appear on the partner page. Leave one empty to hide it.",
	    fields: [
	      { key: "channel_url", label: "YouTube channel", kind: "url" },
	      { key: "facebook_url", label: "Facebook", kind: "url" },
	      { key: "substack_url", label: "Substack", kind: "url" },
	      { key: "channel_subscriber_count", label: "Subscribers", kind: "number" },
	      { key: "channel_view_count", label: "Total views", kind: "number" },
	      { key: "channel_video_count", label: "Videos", kind: "number" },
	    ],
	  },
	  {
	    title: "Partnerships",
	    note: "Rates show on the partner page. Leave them empty to show “Rates on request”.",
	    fields: [
	      { key: "partnerships_email", label: "Partnerships email", kind: "email", hint: "Enquiry alerts and brands’ replies come here" },
	      { key: "reply_days", label: "Reply within (days)", kind: "number", hint: "Promised on the partner page and in the thank-you email" },
	      { key: "media_kit_url", label: "Media kit link", kind: "url" },
	      { key: "rate_sponsored_recipe_kobo", label: "Sponsored recipe from (₦)", kind: "naira" },
	      { key: "rate_product_integration_kobo", label: "Product integration from (₦)", kind: "naira" },
	      { key: "rate_shorts_bundle_kobo", label: "Shorts & Reels bundle from (₦)", kind: "naira" },
	      { key: "budget_ranges", label: "Budget choices on the enquiry form", kind: "lines", hint: "One per line" },
	    ],
	  },
	  {
	    title: "Viewer support",
	    note: "Each tier shows “Coming soon” until it has a payment link.",
	    fields: [
	      { key: "support_once_url", label: "One-off payment link", kind: "url" },
	      { key: "support_once_amount_kobo", label: "One-off amount (₦)", kind: "naira", hint: "Empty for any amount" },
	      { key: "support_friend_url", label: "Kitchen friend payment link", kind: "url" },
	      { key: "support_friend_amount_kobo", label: "Kitchen friend monthly (₦)", kind: "naira" },
	      { key: "support_family_url", label: "Kitchen family payment link", kind: "url" },
	      { key: "support_family_amount_kobo", label: "Kitchen family monthly (₦)", kind: "naira" },
	    ],
	  },
	  {
	    title: "Shop",
	    fields: [
	      { key: "delivery_note", label: "Delivery note", kind: "lines", hint: "Shown on product pages and the basket" },
	      { key: "payment_provider", label: "Payment provider", hint: "For your records — checkout isn’t connected yet" },
	    ],
	  },
	];

	const ALL_FIELDS = GROUPS.flatMap((g) => g.fields);

	/** Stored values are kobo; the form shows naira. */
	function toForm(settings: Settings): Settings {
		return Object.fromEntries(
			ALL_FIELDS.map((f) => {
				const v = settings[f.key] ?? "";
				return [f.key, f.kind === "naira" && v ? String(Number(v) / 100) : v];
			}),
		);
	}
	function fromForm(form: Settings): Settings {
		return Object.fromEntries(
			ALL_FIELDS.map((f) => {
				const v = (form[f.key] ?? "").trim();
				return [f.key, f.kind === "naira" && v ? String(Math.round(Number(v) * 100)) : v];
			}),
		);
	}

	let form = $state(untrack(() => toForm(data.settings)));
	let saving = $state(false);
	const dirty = $derived(JSON.stringify(fromForm(form)) !== JSON.stringify(fromForm(toForm(data.settings))));

	async function save(e: SubmitEvent) {
		e.preventDefault();
		const bad = ALL_FIELDS.find(
			(f) => (f.kind === "naira" || f.kind === "number") && form[f.key]?.trim() && !Number.isFinite(Number(form[f.key])),
		);
		if (bad) return notify(`“${bad.label}” needs to be a number.`, "error");
		saving = true;
		const result = await act<{ settings: Settings }>("save", fromForm(form));
		saving = false;
		if (result) form = toForm(result.settings);
	}

	const inputMode = (kind?: Kind) =>
		kind === "naira" ? "decimal" : kind === "number" ? "numeric" : kind === "url" ? "url" : undefined;
</script>

<form onsubmit={save} class="settings">
	<div class="page-head">
		<div class="page-head__titles">
			<h1 class="page-title">Settings</h1>
			<span class="page-sub">Details the website shows. Anything left empty is hidden or shows a friendly fallback.</span>
		</div>
		<div class="actions">
			<button type="submit" class="btn btn--primary" disabled={saving || !dirty}>{saving ? "Saving…" : "Save settings"}</button>
		</div>
	</div>

	{#each GROUPS as group (group.title)}
		<section class="panel panel--pad settings__group" aria-labelledby="g-{group.title}">
			<div>
				<h2 id="g-{group.title}" class="panel-title">{group.title}</h2>
				{#if group.note}<p class="muted small">{group.note}</p>{/if}
			</div>
			<div class="field-grid field-grid--wide">
				{#each group.fields as f (f.key)}
					<label class="label" class:label--full={f.kind === "lines"}>
						{f.label}
						{#if f.kind === "lines"}
							<textarea class="textarea" rows="3" bind:value={form[f.key]}></textarea>
						{:else}
							<!-- Links may be site paths like /media-kit.pdf, so they aren't validated as full URLs. -->
							<input class="input" type={f.kind === "email" ? "email" : "text"} inputmode={inputMode(f.kind)} bind:value={form[f.key]} />
						{/if}
						{#if f.hint}<span class="hint">{f.hint}</span>{/if}
					</label>
				{/each}
			</div>
		</section>
	{/each}
</form>
