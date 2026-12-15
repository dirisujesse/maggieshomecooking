import { fail } from "@sveltejs/kit";
import { env } from "cloudflare:workers";
import { countSubscribers, createIssue, getIssue, isEmail, issueRecipients, listIssues, listSubscribers, recordIssueBatch } from "@maggies/core/db";
import { newsletterIssue } from "@maggies/core/email";
import { send, siteUrl } from "#lib/server/mail.ts";
import { currentUser } from "#lib/server/user.ts";
import { nullableStr, payload, str, type Json } from "#lib/server/parse.ts";
import type { Actions, PageServerLoad } from "./$types";

/** Emails per action call. The page keeps calling until everyone has it, so no request runs long. */
const BATCH = 25;

const PER_PAGE = 25;
const SORTS = ["email", "source", "date"];

export const load: PageServerLoad = async ({ locals, url }) => {
	const db = env.DB;
	const q = url.searchParams.get("q")?.slice(0, 80) ?? "";
	const requestedStatus = url.searchParams.get("status");
	const status = requestedStatus === "active" || requestedStatus === "unsubscribed" ? requestedStatus : "";
	const requestedSort = url.searchParams.get("sort") ?? "";
	const sort = SORTS.includes(requestedSort.replace(/^-/, "")) ? requestedSort : "-date";
	const page = Math.max(1, Number(url.searchParams.get("page")) || 1);
	const [total, list, issues] = await Promise.all([
		countSubscribers(db),
		listSubscribers(db, { q: q || null, status: status || null, sort, limit: PER_PAGE, offset: (page - 1) * PER_PAGE }),
		listIssues(db, 10),
	]);
	return {
		total,
		subscribers: list.subscribers,
		listTotal: list.total,
		filters: { q, status, sort, page, perPage: PER_PAGE },
		issues,
		testAddress: isEmail(currentUser(locals).email) ? currentUser(locals).email : null };
};

function parseIssue(body: Json) {
	const subject = str(body.subject, 200)?.trim();
	const text = str(body.body, 20_000)?.trim();
	const linkUrl = nullableStr(body.linkUrl, 1000) ?? null;
	if (!subject || !text) return { error: "Add a subject and a message." } as const;
	if (linkUrl && !/^https?:\/\//.test(linkUrl)) return { error: "The button link needs to start with https://" } as const;
	return { subject, body: text, linkUrl, linkLabel: linkUrl ? (nullableStr(body.linkLabel, 60) ?? null) : null };
}

export const actions: Actions = {
	/** Sends one copy to the signed-in person, with a sample unsubscribe link. */
	test: async ({ request, locals }) => {
		const issue = parseIssue(await payload(request));
		if ("error" in issue) return fail(400, { error: issue.error });
		const to = currentUser(locals).email;
		if (!isEmail(to)) return fail(400, { error: "There’s no email address for your sign-in to send a test to." });
		const result = await send({ to, ...newsletterIssue(issue, siteUrl("/newsletter/unsubscribe?token=test")) });
		return result.sent ? { message: `Test sent to ${to}.` } : fail(502, { error: `The test wasn’t sent: ${result.reason}` });
	},

	create: async ({ request }) => {
		const input = parseIssue(await payload(request));
		if ("error" in input) return fail(400, { error: input.error });
		if (!(await countSubscribers(env.DB))) return fail(400, { error: "There’s nobody to send to yet." });
		return { issue: await createIssue(env.DB, input) };
	},

	/** Sends the next batch of an issue. */
	sendBatch: async ({ request }) => {
		const id = str((await payload(request)).id, 40);
		const issue = id ? await getIssue(env.DB, id) : null;
		if (!issue) return fail(404, { error: "Issue not found." });
		if (issue.status === "sent") return { issue };
		const recipients = await issueRecipients(env.DB, issue, BATCH);
		const outcomes = await Promise.all(
			recipients.map((r) => send({ to: r.email, ...newsletterIssue(issue, siteUrl(`/newsletter/unsubscribe?token=${r.unsubscribeToken}`)) })),
		);
		const failed = outcomes.flatMap((o) => (o.sent ? [] : [o.reason]));
		if (failed.length) console.warn(`Newsletter batch: ${failed.length} not sent, e.g. ${failed[0]}`);
		const updated = await recordIssueBatch(env.DB, issue.id, {
			sent: outcomes.length - failed.length,
			failed: failed.length,
			lastEmail: recipients.at(-1)?.email ?? null,
			done: recipients.length < BATCH,
		});
		return { issue: updated };
	},
};
