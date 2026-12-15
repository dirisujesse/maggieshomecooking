/**
 * Progressive enhancement for the whole site. Every feature looks for its own
 * data attributes, so pages only get the behaviour they mark up.
 */

import { initConsent, track } from "./analytics";

/* ---------- basket (kept in localStorage until checkout is connected) ---------- */

export interface BasketLine {
  slug: string;
  name: string;
  option: string | null;
  quantity: number;
  priceKobo: number | null;
}

const BASKET_KEY = "mh-basket";

export function readBasket(): BasketLine[] {
  try {
    const parsed = JSON.parse(localStorage.getItem(BASKET_KEY) ?? "[]");
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function writeBasket(lines: BasketLine[]) {
  localStorage.setItem(BASKET_KEY, JSON.stringify(lines));
  updateBasketCount();
  document.dispatchEvent(new CustomEvent("basket:change"));
}

function updateBasketCount() {
  const count = readBasket().reduce((sum, line) => sum + line.quantity, 0);
  document.querySelectorAll<HTMLElement>("[data-basket-count]").forEach((el) => (el.textContent = String(count)));
  document
    .querySelectorAll<HTMLElement>("[data-basket-link]")
    .forEach((el) => el.setAttribute("aria-label", `Basket, ${count} ${count === 1 ? "item" : "items"}`));
}

/* ---------- forms posting to /api ---------- */

/** The Google Analytics event for each form, sent once it has gone through. */
function formEvent(form: HTMLFormElement): [string, Record<string, unknown>] | null {
  const path = new URL(form.action, location.href).pathname;
  if (path === "/api/newsletter") return ["sign_up", { method: "newsletter" }];
  if (path === "/api/enquiries") return ["generate_lead", { lead_source: "partnership_form" }];
  if (path === "/api/waitlist") {
    return ["join_waitlist", { item_id: form.querySelector<HTMLInputElement>("[name=product]")?.value ?? "" }];
  }
  return null;
}

function setStatus(form: HTMLFormElement, message: string, tone: "ok" | "error") {
  const status = form.querySelector<HTMLElement>("[data-form-status]");
  if (!status) return;
  status.textContent = message;
  status.dataset.tone = tone;
}

function initApiForms() {
  document.querySelectorAll<HTMLFormElement>("form[data-api-form]").forEach((form) => {
    form.addEventListener("submit", async (event) => {
      event.preventDefault();
      const button = form.querySelector<HTMLButtonElement>("button[type=submit]");
      if (button) button.disabled = true;
      try {
        const response = await fetch(form.action, {
          method: "POST",
          body: new FormData(form),
          headers: { accept: "application/json" },
        });
        const data = (await response.json().catch(() => ({}))) as { message?: string; error?: string };
        if (!response.ok) throw new Error(data.error ?? "Something went wrong. Please try again.");
        setStatus(form, data.message ?? form.dataset.success ?? "Thank you!", "ok");
        const event = formEvent(form);
        if (event) track(...event);
        form.reset();
      } catch (error) {
        setStatus(form, error instanceof Error ? error.message : "Something went wrong.", "error");
      } finally {
        if (button) button.disabled = false;
      }
    });
  });
}

/* ---------- toasts ---------- */

function toast(message: string) {
  let el = document.querySelector<HTMLElement>(".toast");
  if (!el) {
    el = document.createElement("div");
    el.className = "toast";
    el.setAttribute("role", "status");
    document.body.appendChild(el);
  }
  el.textContent = message;
  el.dataset.show = "true";
  window.clearTimeout(Number(el.dataset.timer));
  el.dataset.timer = String(window.setTimeout(() => el && (el.dataset.show = "false"), 2600));
}

/* ---------- recipe page ---------- */

function initVideo() {
  const player = document.querySelector<HTMLElement>("[data-video]");
  if (!player) return;
  const play = (start = 0, autoplay = true) => {
    const id = player.dataset.video!;
    const params = new URLSearchParams({ rel: "0", modestbranding: "1" });
    if (autoplay) params.set("autoplay", "1");
    if (start) params.set("start", String(Math.floor(start)));
    player.innerHTML = `<iframe src="https://www.youtube-nocookie.com/embed/${id}?${params}" title="${player.dataset.title ?? "Video"}" allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture" allowfullscreen></iframe>`;
  };
  player.querySelector("[data-play]")?.addEventListener("click", () => {
    track("play_video", { video_id: player.dataset.video, video_title: player.dataset.title });
    play();
  });
  document.querySelectorAll<HTMLAnchorElement>("[data-seek]").forEach((link) =>
    link.addEventListener("click", (event) => {
      event.preventDefault();
      track("play_video", { video_id: player.dataset.video, video_title: player.dataset.title, start: Number(link.dataset.seek) });
      play(Number(link.dataset.seek));
      player.scrollIntoView({ behavior: "smooth", block: "center" });
    }),
  );
}

function ingredientText(onlyUnchecked: boolean) {
  const boxes = [...document.querySelectorAll<HTMLInputElement>("[data-ingredient]")];
  const chosen = onlyUnchecked && boxes.some((b) => b.checked) ? boxes.filter((b) => !b.checked) : boxes;
  return chosen.map((b) => `☐ ${b.dataset.ingredient}`).join("\n");
}

async function copy(text: string) {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    return false;
  }
}

function initRecipeActions() {
  document.querySelectorAll("[data-print]").forEach((el) =>
    el.addEventListener("click", () => {
      track("print_recipe");
      window.print();
    }),
  );

  document.querySelectorAll<HTMLElement>("[data-shopping-list]").forEach((el) =>
    el.addEventListener("click", async () => {
      const title = document.querySelector("h1")?.textContent?.trim() ?? "Recipe";
      const list = ingredientText(true);
      if (!list) return toast("This recipe has no ingredient list yet.");
      const sheet = "share" in navigator && matchMedia("(pointer: coarse)").matches;
      track("share", { method: sheet ? "share_sheet" : "copy", content_type: "shopping_list" });
      const text = `${title} — shopping list\n\n${list}\n\n${location.href}`;
      if (navigator.share && matchMedia("(pointer: coarse)").matches) {
        await navigator.share({ title: `${title} — shopping list`, text }).catch(() => undefined);
        return;
      }
      toast((await copy(text)) ? "Shopping list copied — paste it into your notes." : "Couldn’t copy the list.");
    }),
  );

  document.querySelectorAll("[data-share]").forEach((el) =>
    el.addEventListener("click", async () => {
      const title = document.title;
      track("share", { method: "share" in navigator ? "share_sheet" : "copy", content_type: "recipe" });
      if (navigator.share) {
        await navigator.share({ title, url: location.href }).catch(() => undefined);
        return;
      }
      toast((await copy(location.href)) ? "Link copied." : "Couldn’t copy the link.");
    }),
  );

  // Remember ticked ingredients per recipe.
  const card = document.querySelector<HTMLElement>("[data-recipe-key]");
  if (card) {
    const key = `mh-ticked:${card.dataset.recipeKey}`;
    const saved = new Set<string>(JSON.parse(localStorage.getItem(key) ?? "[]"));
    card.querySelectorAll<HTMLInputElement>("[data-ingredient]").forEach((box) => {
      box.checked = saved.has(box.dataset.ingredient!);
      box.addEventListener("change", () => {
        if (box.checked) saved.add(box.dataset.ingredient!);
        else saved.delete(box.dataset.ingredient!);
        localStorage.setItem(key, JSON.stringify([...saved]));
      });
    });
  }
}

/* ---------- recipe ratings ---------- */

interface RatingResponse {
  message?: string;
  error?: string;
  stars?: number;
  rating?: { average: number; count: number };
}

function initRating() {
  const form = document.querySelector<HTMLFormElement>("form[data-rate-form]");
  if (!form) return;
  const buttons = [...form.querySelectorAll<HTMLButtonElement>("button[name=stars]")];
  const summary = form.querySelector<HTMLElement>("[data-rate-summary]");
  const average = (n: number) => (Number.isInteger(n) ? String(n) : n.toFixed(1));
  const count = (n: number) => `${n} ${n === 1 ? "rating" : "ratings"}`;

  form.addEventListener("submit", async (event) => {
    const button = event.submitter;
    if (!(button instanceof HTMLButtonElement) || !buttons.includes(button)) return;
    event.preventDefault();
    // Read the form before disabling the stars: a disabled button isn't sent.
    const body = new FormData(form, button);
    buttons.forEach((b) => (b.disabled = true));
    try {
      const response = await fetch(form.action, {
        method: "POST",
        body,
        headers: { accept: "application/json" },
      });
      const data = (await response.json().catch(() => ({}))) as RatingResponse;
      if (!response.ok || !data.stars) throw new Error(data.error ?? "Sorry, that rating didn’t go through. Please try again.");
      const stars = data.stars;
      buttons.forEach((b) => {
        const n = Number(b.value);
        b.classList.toggle("is-on", n <= stars);
        b.setAttribute("aria-pressed", String(n === stars));
      });
      if (data.rating) {
        const { average: avg, count: n } = data.rating;
        if (summary) summary.textContent = `${average(avg)} out of 5 from ${count(n)}`;
        const meta = document.querySelector<HTMLElement>("[data-rate-meta]");
        meta?.querySelector<HTMLElement>("[data-stars]")?.style.setProperty("--fill", `${avg * 20}%`);
        const metaText = meta?.querySelector<HTMLElement>("[data-rate-meta-text]");
        if (metaText) metaText.textContent = `${average(avg)} (${count(n)})`;
      }
      setStatus(form, `Thanks! You gave this ${stars} ${stars === 1 ? "star" : "stars"}.`, "ok");
      track("rate_recipe", { stars });
    } catch (error) {
      setStatus(form, error instanceof Error ? error.message : "Something went wrong.", "error");
    } finally {
      buttons.forEach((b) => (b.disabled = false));
    }
  });
}

/* ---------- shop ---------- */

function initProductForms() {
  document.querySelectorAll<HTMLElement>("[data-product]").forEach((root) => {
    let option: string | null = root.querySelector<HTMLElement>("[data-option][aria-pressed=true]")?.dataset.option ?? null;
    let quantity = 1;
    const qtyEl = root.querySelector<HTMLElement>("[data-qty]");

    root.querySelectorAll<HTMLButtonElement>("[data-option]").forEach((button) =>
      button.addEventListener("click", () => {
        option = button.dataset.option ?? null;
        root.querySelectorAll("[data-option]").forEach((b) => b.setAttribute("aria-pressed", String(b === button)));
      }),
    );
    root.querySelectorAll<HTMLButtonElement>("[data-step]").forEach((button) =>
      button.addEventListener("click", () => {
        quantity = Math.min(20, Math.max(1, quantity + Number(button.dataset.step)));
        if (qtyEl) qtyEl.textContent = String(quantity);
      }),
    );
    root.querySelector("[data-add]")?.addEventListener("click", () => {
      const lines = readBasket();
      const slug = root.dataset.product!;
      const existing = lines.find((l) => l.slug === slug && l.option === option);
      if (existing) existing.quantity += quantity;
      else
        lines.push({
          slug,
          name: root.dataset.name ?? slug,
          option,
          quantity,
          priceKobo: root.dataset.price ? Number(root.dataset.price) : null,
        });
      writeBasket(lines);
      const price = root.dataset.price ? Number(root.dataset.price) / 100 : undefined;
      track("add_to_cart", {
        currency: "NGN",
        value: price === undefined ? undefined : price * quantity,
        items: [{ item_id: slug, item_name: root.dataset.name ?? slug, item_variant: option ?? undefined, price, quantity }],
      });
      toast(`Added to your basket.`);
    });
  });
}

/* ---------- boot ---------- */

updateBasketCount();
initConsent();
initApiForms();
initVideo();
initRecipeActions();
initRating();
initProductForms();
