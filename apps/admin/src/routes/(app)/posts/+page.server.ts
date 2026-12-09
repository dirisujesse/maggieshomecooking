import { env } from "cloudflare:workers";
import { listAdminPosts, listCollections, type AdminPostView } from "@maggies/core/db";
import { queueActions } from "#lib/server/queue.ts";
import type { Actions, PageServerLoad } from "./$types";

const VIEWS: AdminPostView[] = ["all", "youtube", "custom", "needs_recipe", "scheduled"];
const PER_PAGE = 20;

export const load: PageServerLoad = async ({ url }) => {
	const requested = url.searchParams.get("view") as AdminPostView;
	const view = VIEWS.includes(requested) ? requested : "all";
	const page = Math.max(1, Number(url.searchParams.get("page")) || 1);
	const q = url.searchParams.get("q")?.slice(0, 80) ?? "";
	const collection = url.searchParams.get("collection") ?? "";
	const [result, collections] = await Promise.all([
		listAdminPosts(env.DB, { view, q: q || null, collection: collection || null, limit: PER_PAGE, offset: (page - 1) * PER_PAGE }),
		listCollections(env.DB),
	]);
	return { ...result, page, perPage: PER_PAGE, view, q, collection, collections };
};

export const actions: Actions = { sync: queueActions.sync };
