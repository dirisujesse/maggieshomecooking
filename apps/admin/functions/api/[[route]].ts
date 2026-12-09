import app from "../../server/app";
import type { Env } from "../../server/env";

/** Every /api/* request goes to the Hono app. */
export const onRequest: PagesFunction<Env> = (context) =>
  app.fetch(context.request, context.env, {
    waitUntil: (promise: Promise<unknown>) => context.waitUntil(promise),
    passThroughOnException: () => context.passThroughOnException(),
    props: {},
  });
