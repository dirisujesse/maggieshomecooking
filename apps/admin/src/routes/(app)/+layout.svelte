<script lang="ts">
	import markUrl from "@maggies/brand/assets/mark.svg?url";
	import wordmarkUrl from "@maggies/brand/assets/wordmark.svg?url";
	import { page } from "$app/state";
	import Icon from "#lib/components/Icon.svelte";
	import type { IconName } from "#lib/components/icons.ts";
	import { canOpen, ROLE_LABEL } from "#lib/roles.ts";

	let { data, children } = $props();

	interface Item {
		to: string;
		label: string;
		icon: IconName;
		badge?: number;
		end?: boolean;
	}

	const allSections: { label?: string; items: Item[] }[] = $derived([
		{ items: [{ to: "/", label: "Overview", icon: "home", end: true }] },
		{
			label: "Content",
			items: [
				{ to: "/posts", label: "Posts", icon: "posts" },
				{ to: "/youtube", label: "YouTube sync", icon: "youtube", badge: data.counts.youtubeQueue },
				{ to: "/collections", label: "Collections", icon: "grid" },
				{ to: "/media", label: "Media library", icon: "image" },
				{ to: "/media-kit", label: "Media kit", icon: "sparkle" },
			],
		},
		{
			label: "Money",
			items: [
				{ to: "/sponsorships", label: "Sponsorships", icon: "trend" },
				{ to: "/shop", label: "Shop & orders", icon: "bag" },
				{ to: "/supporters", label: "Supporters", icon: "heart" },
			],
		},
		{
			label: "Audience",
			items: [
				{ to: "/newsletter", label: "Newsletter", icon: "mail" },
				{ to: "/settings", label: "Settings", icon: "gear" },
			],
		},
		{
			label: "You",
			items: [
				{ to: "/account", label: "Sign-in & security", icon: "lock" },
				{ to: "/team", label: "Team", icon: "users" },
			],
		},
	]);
	// Only the parts of the studio this person's role can open.
	const sections = $derived(
		allSections
			.map((s) => ({ ...s, items: s.items.filter((item) => canOpen(data.user.role, item.to)) }))
			.filter((s) => s.items.length > 0),
	);


	const isActive = (item: Item) =>
		item.end ? page.url.pathname === item.to : page.url.pathname === item.to || page.url.pathname.startsWith(`${item.to}/`);
</script>

<div class="shell">
	<aside class="sidebar">
		<a href="/" class="sidebar__brand" aria-label="Studio overview">
			<img src={markUrl} alt="" width="38" height="38" />
			<img src={wordmarkUrl} alt="Maggie’s Home Cooking" width="95" height="38" />
		</a>
		<nav class="ad-nav" aria-label="Admin">
			{#each sections as section (section.label ?? "top")}
				<div class="ad-nav__section">
					{#if section.label}<span class="ad-nav__label">{section.label.toUpperCase()}</span>{/if}
					{#each section.items as item (item.to)}
						<a href={item.to} aria-current={isActive(item) ? "page" : undefined}>
							<Icon name={item.icon} />
							{item.label}
							{#if item.badge}<span class="badge">{item.badge}</span>{/if}
						</a>
					{/each}
				</div>
			{/each}
		</nav>
		<div class="sidebar__user">
			<span class="avatar" aria-hidden="true">{data.user.name.charAt(0)}</span>
			<span>
				<strong>{data.user.name}</strong>
				<small title={data.user.email}>{data.user.isSuper ? "Studio admin" : ROLE_LABEL[data.user.role]}</small>
			</span>
			<form method="POST" action="/logout" class="sidebar__signout">
				<button class="icon-btn" type="submit" title="Sign out" aria-label="Sign out"><Icon name="logout" /></button>
			</form>
		</div>
	</aside>
	<main class="main">
		{@render children()}
	</main>
</div>
