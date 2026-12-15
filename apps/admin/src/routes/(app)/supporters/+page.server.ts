// Supporters is the viewer-support panel of the Sponsorships page, scrolled into view.
import { sponsorshipsActions, sponsorshipsData } from "#lib/server/sponsorships.ts";
import type { Actions, PageServerLoad } from "./$types";

export const load: PageServerLoad = () => sponsorshipsData();
export const actions: Actions = sponsorshipsActions;
