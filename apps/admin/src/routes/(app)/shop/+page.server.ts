import { env } from "cloudflare:workers";
import { listOrders, listProducts } from "@maggies/core/db";
import { saveProductAction } from "#lib/server/products.ts";
import type { Actions, PageServerLoad } from "./$types";

export const load: PageServerLoad = async () => {
	const [products, orders] = await Promise.all([listProducts(env.DB, { includeHidden: true }), listOrders(env.DB, 50)]);
	return { products, orders };
};

export const actions: Actions = { saveProduct: saveProductAction };
