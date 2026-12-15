// The words that go into a video's on-screen graphics. Shared by the server (saving kits) and
// the browser (drawing them), so it holds no secrets and no DOM code.

export interface Callout {
	label: string;
	value: string;
}

export interface KitData {
	/** The recipe or video title. */
	title: string;
	/** Small capitals above the title, e.g. "Air fryer · Breakfast". */
	eyebrow: string;
	/** One short line about the dish. */
	tagline: string;
	/** "Recipe No. 12", on the kitchen title card. */
	recipeNumber: string;
	prep: string;
	cook: string;
	serves: string;
	speakerName: string;
	speakerRole: string;
	/** Chapter or section titles, in order. */
	sections: string[];
	tips: string[];
	callouts: Callout[];
	ingredients: string[];
	/** The question or promise at the top of a Short. */
	hook: string;
	hookLabel: string;
	subscribeCta: string;
	recipeCta: string;
	endTitle: string;
	endLine: string;
	shortsEndTitle: string;
	shortsEndLine: string;
	/** Short words for thumbnails, 2–4 words; the title is used when blank. */
	thumbText: string;
	/** A photo for the thumbnail: a media library URL or a YouTube thumbnail. */
	photoUrl: string;
}

export const LIMITS = {
	text: 160,
	list: 24,
} as const;

export const emptyKit = (): KitData => ({
	title: "",
	eyebrow: "",
	tagline: "",
	recipeNumber: "",
	prep: "",
	cook: "",
	serves: "",
	speakerName: "Maggie",
	speakerRole: "Your host",
	sections: [],
	tips: [],
	callouts: [],
	ingredients: [],
	hook: "",
	hookLabel: "Maggie’s",
	subscribeCta: "Subscribe for more recipes",
	recipeCta: "Full recipe in the description",
	endTitle: "Thanks for cooking with me",
	endLine: "See you in the next recipe.",
	shortsEndTitle: "Thanks for watching!",
	shortsEndLine: "Full recipe on the channel",
	thumbText: "",
	photoUrl: "",
});

const text = (v: unknown, max: number = LIMITS.text) => (typeof v === "string" ? v.replace(/\s+/g, " ").trim().slice(0, max) : "");
const list = (v: unknown) =>
	(Array.isArray(v) ? v : [])
		.map((x) => text(x))
		.filter(Boolean)
		.slice(0, LIMITS.list);

/** Cleans a kit sent from the browser: known fields only, trimmed and capped. */
export function cleanKit(input: unknown): KitData {
	const raw = (input && typeof input === "object" ? input : {}) as Record<string, unknown>;
	const base = emptyKit();
	const out = { ...base } as Record<string, unknown>;
	for (const key of Object.keys(base) as (keyof KitData)[]) {
		const value = raw[key];
		if (key === "sections" || key === "tips" || key === "ingredients") out[key] = list(value);
		else if (key === "callouts") {
			out[key] = (Array.isArray(value) ? value : [])
				.map((c) => ({ label: text((c as Callout)?.label, 40), value: text((c as Callout)?.value, 60) }))
				.filter((c) => c.label || c.value)
				.slice(0, LIMITS.list);
		} else if (key === "photoUrl") {
			const url = text(value, 500);
			out[key] = /^(https:\/\/|\/media\/)/.test(url) ? url : "";
		} else out[key] = value === undefined ? base[key] : text(value);
	}
	return out as unknown as KitData;
}

/** "Prep 15 min · Cook 25 min · Serves 6", leaving out what's blank. */
export function factsLine(kit: KitData): string {
	return [kit.prep && `Prep ${kit.prep}`, kit.cook && `Cook ${kit.cook}`, kit.serves && `Serves ${kit.serves}`].filter(Boolean).join(" · ");
}
