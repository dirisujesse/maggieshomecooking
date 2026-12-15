import type { Recipe } from "@maggies/core";

export const emptyRecipe = (): Recipe => ({
	prepMinutes: null,
	cookMinutes: null,
	serves: null,
	shoppingList: true,
	ingredients: [{ amount: "", item: "" }],
	steps: [{ text: "", at: null }],
});

/** A recipe with nothing filled in is stored as "no recipe", so the post shows as needing one. */
export function recipeOrNull(r: Recipe): Recipe | null {
	const ingredients = r.ingredients.filter((i) => i.amount.trim() || i.item.trim());
	const steps = r.steps.filter((s) => s.text.trim());
	const empty = !ingredients.length && !steps.length && r.prepMinutes == null && r.cookMinutes == null && r.serves == null;
	return empty ? null : { ...r, ingredients, steps };
}

export function move<T>(list: T[], from: number, to: number): T[] {
	if (to < 0 || to >= list.length || from === to) return list;
	const next = [...list];
	const [item] = next.splice(from, 1);
	next.splice(to, 0, item!);
	return next;
}
