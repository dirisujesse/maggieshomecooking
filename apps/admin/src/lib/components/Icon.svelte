<script lang="ts">
	import type { SVGAttributes } from "svelte/elements";
	import { PATHS, type IconName } from "./icons.ts";

	let { name, size = 18, ...rest }: { name: IconName; size?: number } & SVGAttributes<SVGSVGElement> = $props();
</script>

<svg
	viewBox="0 0 24 24"
	width={size}
	height={size}
	aria-hidden="true"
	fill="none"
	stroke="currentColor"
	stroke-width="2"
	stroke-linecap="round"
	stroke-linejoin="round"
	{...rest}
>
	{@html PATHS[name]}
</svg>
