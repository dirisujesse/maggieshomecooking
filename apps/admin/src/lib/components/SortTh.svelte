<script lang="ts">
	import type { Snippet } from "svelte";

	/**
	 * A column heading that sorts its table. `sort` is the table's current sort, such as
	 * "title" or "-date" (a leading "-" means descending). Pass `href` for a list sorted on
	 * the server, or `onsort` for one sorted in the browser.
	 */
	let {
		key,
		sort,
		href,
		onsort,
		descFirst = false,
		class: className = "",
		style = "",
		children,
	}: {
		key: string;
		sort: string;
		href?: (sort: string) => string;
		onsort?: (sort: string) => void;
		/** Start in descending order the first time this column is picked (dates, numbers). */
		descFirst?: boolean;
		class?: string;
		style?: string;
		children: Snippet;
	} = $props();

	const active = $derived(sort.replace(/^-/, "") === key);
	const desc = $derived(active && sort.startsWith("-"));
	const next = $derived(active ? (desc ? key : `-${key}`) : descFirst ? `-${key}` : key);
	const ariaSort = $derived(active ? (desc ? "descending" : "ascending") : undefined);
</script>

<th scope="col" class="sort-th {className}" {style} aria-sort={ariaSort}>
	{#if href}
		<a class="sort-th__btn" class:is-active={active} href={href(next)} data-sveltekit-noscroll data-sveltekit-replacestate>
			{@render children()}
			{@render arrow()}
		</a>
	{:else}
		<button type="button" class="sort-th__btn" class:is-active={active} onclick={() => onsort?.(next)}>
			{@render children()}
			{@render arrow()}
		</button>
	{/if}
</th>

{#snippet arrow()}
	<svg class="sort-th__arrow" viewBox="0 0 12 12" width="10" height="10" aria-hidden="true">
		{#if !active}
			<path d="M3 4.5 6 1.5l3 3M3 7.5l3 3 3-3" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" />
		{:else if desc}
			<path d="M3 4.5 6 7.5l3-3" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" />
		{:else}
			<path d="M3 7.5 6 4.5l3 3" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" />
		{/if}
	</svg>
{/snippet}
