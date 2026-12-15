import { env } from "cloudflare:workers";
import { listCollections } from "@maggies/core/db";
import type { PageServerLoad } from "./$types";

export const load: PageServerLoad = async () => ({ collections: await listCollections(env.DB) });
