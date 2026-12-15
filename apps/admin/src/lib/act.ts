import { deserialize } from "$app/forms";
import { goto, refreshAll } from "$app/navigation";
import { notify } from "./toast.svelte.ts";

type Data = Record<string, unknown> & { message?: string; error?: string };

/**
 * Runs a form action of the current page (or `path`) with a JSON payload, then reloads the page's
 * data. Shows the action's message, or its error, as a toast. Resolves to the action's data, or
 * null when it failed.
 */
export async function act<T extends Data = Data>(
	action: string,
	body: unknown = {},
	{ path, quiet = false, reload = true }: { path?: string; quiet?: boolean; reload?: boolean } = {},
): Promise<T | null> {
	const form = new FormData();
	form.set("payload", JSON.stringify(body));
	let result;
	try {
		const res = await fetch(`${path ?? location.pathname}?/${action}`, {
			method: "POST",
			body: form,
			headers: { "x-sveltekit-action": "true" },
		});
		result = deserialize(await res.text());
	} catch {
		notify("Couldn’t reach the studio. Check your connection and try again.", "error");
		return null;
	}
	if (result.type === "redirect") {
		await goto(result.location, { refreshAll: true });
		return null;
	}
	if (result.type === "error") {
		notify((result.error as { message?: string })?.message ?? "Something went wrong.", "error");
		return null;
	}
	const data = (result.data ?? {}) as T;
	if (result.type === "failure") {
		notify(data.error ?? "Something went wrong.", "error");
		return null;
	}
	if (reload) await refreshAll();
	if (data.message && !quiet) notify(data.message);
	return data;
}
