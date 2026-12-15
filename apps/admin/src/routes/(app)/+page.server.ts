import { env } from "cloudflare:workers";
import { upcomingFridays, type PostStatus } from "@maggies/core";
import { countNeedsRecipe, getSettings, listCollections, listDeals, listOrders, orderStatsSince } from "@maggies/core/db";
import { lagosDay, monthStartIso } from "#lib/server/parse.ts";
import { queueActions, youtubeQueue } from "#lib/server/queue.ts";
import { currentUser } from "#lib/server/user.ts";
import { atLeast } from "#lib/roles.ts";
import type { Actions, PageServerLoad } from "./$types";

export const load: PageServerLoad = async ({ locals }) => {
	const db = env.DB;
	// Orders and sponsorship money are for editors and admins.
	const showMoney = atLeast(currentUser(locals).role, "editor");
	const now = new Date();
	const fridays = upcomingFridays(now, 2);
	const horizon = new Date(now.getTime() + 30 * 86_400_000).toISOString();
	const [settings, queue, published, monthOrders, orders, deals, collections, upcoming, needsRecipe] = await Promise.all([
		getSettings(db),
		youtubeQueue(db, 6),
		db
			.prepare(
				`SELECT COUNT(*) AS total,
           SUM(CASE WHEN EXISTS (SELECT 1 FROM videos v WHERE v.post_id = p.id) THEN 1 ELSE 0 END) AS from_video
         FROM posts p WHERE p.status = 'published'`,
			)
			.first<{ total: number; from_video: number | null }>(),
		orderStatsSince(db, monthStartIso(now)),
		listOrders(db, 5),
		listDeals(db),
		listCollections(db),
		db
			.prepare(
				`SELECT id, title, status, publish_at FROM posts
         WHERE status IN ('scheduled', 'draft') AND publish_at >= ? AND publish_at <= ? ORDER BY publish_at`,
			)
			.bind(now.toISOString(), horizon)
			.all<{ id: string; title: string; status: PostStatus; publish_at: string }>(),
		countNeedsRecipe(db),
	]);

	const open = deals.filter((d) => ["enquiry", "proposal", "confirmed", "live"].includes(d.stage));
	const comingUp = [
		...fridays.map((date) => {
			const post = upcoming.results.find((p) => lagosDay(p.publish_at) === date);
			return {
				date,
				title: "Friday upload",
				detail: post ? `${post.title}${post.status === "draft" ? " · draft post ready" : " · scheduled"}` : "Nothing scheduled yet",
				postId: post?.id ?? null,
				tone: "tomato" as const,
			};
		}),
		...collections
			.filter((col) => col.startsOn && col.startsOn > lagosDay(now.toISOString()) && col.startsOn <= horizon.slice(0, 10))
			.map((col) => ({
				date: col.startsOn!,
				title: `${col.name} begins`,
				detail: col.endsOn
					? `Daily recipes until ${new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "long", timeZone: "UTC" }).format(new Date(col.endsOn))}`
					: col.description,
				postId: null,
				tone: "cocoa" as const,
			})),
	].sort((a, b) => a.date.localeCompare(b.date));

	const total = published?.total ?? 0;
	const fromVideo = published?.from_video ?? 0;
	return {
		nextUpload: fridays[0]!,
		stats: {
			channelVideos: Number(settings.channel_video_count) || null,
			withoutPost: queue.total + needsRecipe,
			postsPublished: total,
			customPublished: total - fromVideo,
			videoPublished: fromVideo,
		},
		money: showMoney
			? {
					ordersThisMonth: monthOrders.count,
					revenueThisMonthKobo: monthOrders.totalKobo,
					openDeals: open.length,
					pipelineKobo: open.reduce((sum, d) => sum + (d.valueKobo ?? 0), 0),
					orders,
					enquiry: deals.find((d) => d.stage === "enquiry") ?? null,
				}
			: null,
		queue: queue.items,
		comingUp,
	};
};

export const actions: Actions = queueActions;
