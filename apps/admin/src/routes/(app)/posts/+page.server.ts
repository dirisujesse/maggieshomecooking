import { env } from "cloudflare:workers";
import { listAdminPosts, listCollections, type AdminPostView } from "@maggies/core/db";
import type { PostStatus } from "@maggies/core";
import { queueActions } from "#lib/server/queue.ts";
import type { Actions, PageServerLoad } from "./$types";

const VIEWS: AdminPostView[] = ["all", "youtube", "custom", "needs_recipe", "scheduled"];
const STATUSES: PostStatus[] = ["published", "scheduled", "draft"];
const SORTS = ["date", "title", "collection", "status", "views", "rating"];
const PER_PAGE = 20;

export const load: PageServerLoad = async ({ url }) => {
	const requested = url.searchParams.get("view") as AdminPostView;
	const view = VIEWS.includes(requested) ? requested : "all";
	const page = Math.max(1, Number(url.searchParams.get("page")) || 1);
	const q = url.searchParams.get("q")?.slice(0, 80) ?? "";
	const collection = url.searchParams.get("collection") ?? "";
	const requestedStatus = url.searchParams.get("status") as PostStatus;
	const status = STATUSES.includes(requestedStatus) ? requestedStatus : "";
	const requestedSort = url.searchParams.get("sort") ?? "";
	const sort = SORTS.includes(requestedSort.replace(/^-/, "")) ? requestedSort : "-date";
	const [result, collections] = await Promise.all([
		listAdminPosts(env.DB, { view, q: q || null, collection: collection || null, status: status || null, sort, limit: PER_PAGE, offset: (page - 1) * PER_PAGE }),
		listCollections(env.DB),
	]);
	return { ...result, page, perPage: PER_PAGE, view, q, collection, status, sort, collections };
};

export const actions: Actions = { sync: queueActions.sync };
