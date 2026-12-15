import { fail } from "@sveltejs/kit";
import { env } from "cloudflare:workers";
import type { Product } from "@maggies/core";
import { markWaitlistNotified, pendingWaitlist, saveProduct } from "@maggies/core/db";
import { productOnSale } from "@maggies/core/email";
import { send, siteUrl } from "./mail.ts";
import { parseProductInput, payload, str } from "./parse.ts";

/** At most this many waitlist emails go out per save; saving again sends the next lot. */
const WAITLIST_BATCH = 200;

/**
 * Emails everyone waiting for a product once it can be bought: on sale, priced and in stock.
 * Each address hears once, so saving the product again never repeats the email.
 */
export async function notifyWaitlist(db: D1Database, product: Product): Promise<{ sent: number; failed: number; more: boolean }> {
	const result = { sent: 0, failed: 0, more: false };
	if (product.status !== "on_sale" || product.priceKobo == null || product.stock === 0) return result;
	const emails = await pendingWaitlist(db, product.id, WAITLIST_BATCH);
	if (!emails.length) return result;
	const mail = productOnSale(product, siteUrl());
	const delivered: string[] = [];
	for (let i = 0; i < emails.length; i += 10) {
		const chunk = emails.slice(i, i + 10);
		const outcomes = await Promise.all(chunk.map((to) => send({ to, ...mail })));
		outcomes.forEach((o, j) => {
			if (o.sent) delivered.push(chunk[j]!);
			else {
				result.failed++;
				console.warn(`Waitlist email to a subscriber failed: ${o.reason}`);
			}
		});
	}
	await markWaitlistNotified(db, product.id, delivered);
	result.sent = delivered.length;
	result.more = emails.length === WAITLIST_BATCH;
	return result;
}

/** The product form's action, on Shop & orders and on Sponsorships. */
export async function saveProductAction({ request }: { request: Request }) {
	const body = await payload(request);
	const id = str(body.id, 40) ?? null;
	const input = parseProductInput(body);
	if (!id && !input.name) return fail(400, { error: "Give the product a name." });
	if (input.status === "on_sale" && input.priceKobo == null) return fail(400, { error: "Set a price before putting it on sale." });
	if (id && !(await env.DB.prepare("SELECT id FROM products WHERE id = ?").bind(id).first())) {
		return fail(404, { error: "Product not found." });
	}
	const product = await saveProduct(env.DB, id, input);
	const waitlist = await notifyWaitlist(env.DB, product);
	let message = id ? "Product saved." : "Product added.";
	if (waitlist.sent) message += ` Emailed ${waitlist.sent} ${waitlist.sent === 1 ? "person" : "people"} on the waitlist.`;
	if (waitlist.failed) message += ` ${waitlist.failed} email${waitlist.failed === 1 ? "" : "s"} couldn’t be sent; saving again retries them.`;
	if (waitlist.more) message += " Save again to email the rest.";
	return { message, product };
}
