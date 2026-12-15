import { fail } from "@sveltejs/kit";
import { env } from "cloudflare:workers";
import { createDeal, getSettings, listDeals, listProducts, supporterSummary, updateDeal } from "@maggies/core/db";
import { dealReply } from "@maggies/core/email";
import { replyAddress, send } from "./mail.ts";
import { monthStartIso, parseDealInput, payload, str } from "./parse.ts";
import { saveProductAction } from "./products.ts";

/** Data for the Sponsorships page, which /supporters shows too. */
export async function sponsorshipsData() {
	const db = env.DB;
	const [deals, products, support, settings] = await Promise.all([
		listDeals(db),
		listProducts(db, { includeHidden: true }),
		supporterSummary(db, monthStartIso()),
		getSettings(db),
	]);
	return {
		deals,
		products,
		support,
		// The partner page promises a reply within this many days, when it is set.
		replyDays: Number(settings.reply_days) || null,
		ownerName: settings.owner_name || "Maggie",
	};
}

const dayLabel = () => new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "short", timeZone: "Africa/Lagos" }).format(new Date());

type ActionEvent = { request: Request };

export const sponsorshipsActions = {
	saveDeal: async ({ request }: ActionEvent) => {
		const body = await payload(request);
		const id = str(body.id, 40);
		const input = parseDealInput(body);
		if (id) {
			const deal = await updateDeal(env.DB, id, input);
			return deal ? { message: "Deal saved.", deal } : fail(404, { error: "Deal not found." });
		}
		if (!input.brand) return fail(400, { error: "Add the brand’s name." });
		const deal = await createDeal(env.DB, { ...input, brand: input.brand, format: input.format ?? "Not sure yet" });
		return { message: "Deal added.", deal };
	},

	moveDeal: async ({ request }: ActionEvent) => {
		const body = await payload(request);
		const id = str(body.id, 40);
		const { stage } = parseDealInput({ stage: body.stage });
		if (!id || !stage) return fail(400, { error: "Choose a deal and a stage." });
		const deal = await updateDeal(env.DB, id, { stage });
		return deal ? { deal } : fail(404, { error: "Deal not found." });
	},

	/** Emails the brand from the studio, and keeps a copy in the deal's notes. */
	reply: async ({ request }: ActionEvent) => {
		const body = await payload(request);
		const id = str(body.id, 40);
		const text = str(body.body, 8000)?.trim();
		if (!id || !text) return fail(400, { error: "Write a reply first." });
		const deal = (await listDeals(env.DB)).find((d) => d.id === id);
		if (!deal) return fail(404, { error: "Deal not found." });
		if (!deal.email) return fail(400, { error: "This deal has no email address. Add one first." });
		const settings = await getSettings(env.DB);
		const result = await send({ to: deal.email, ...dealReply(deal, text, replyAddress(settings, "partnerships")) });
		if (!result.sent) return fail(502, { error: `The email wasn’t sent: ${result.reason}` });
		const record = `${dayLabel()} — emailed ${deal.email}:\n${text}`;
		const notes = (deal.notes ? `${deal.notes.trim()}\n\n${record}` : record).slice(-4000);
		await updateDeal(env.DB, id, { notes });
		return { message: `Reply sent to ${deal.email}.` };
	},

	saveProduct: saveProductAction,
};
