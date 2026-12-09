import { useState, type DragEvent, type KeyboardEvent } from "react";
import { formatTimestamp, parseTimestamp, type Ingredient, type MethodStep, type Recipe } from "@maggies/core";
import { Icon } from "../components/Icon";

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

function move<T>(list: T[], from: number, to: number): T[] {
  if (to < 0 || to >= list.length || from === to) return list;
  const next = [...list];
  const [item] = next.splice(from, 1);
  next.splice(to, 0, item!);
  return next;
}

const minutes = (v: string) => (v === "" ? null : Math.max(0, Math.round(Number(v)) || 0));

export function RecipeFields({ recipe, onChange, hasVideo }: { recipe: Recipe; onChange: (r: Recipe) => void; hasVideo: boolean }) {
  const [dragging, setDragging] = useState<number | null>(null);
  const set = (changes: Partial<Recipe>) => onChange({ ...recipe, ...changes });
  const setIngredient = (i: number, changes: Partial<Ingredient>) =>
    set({ ingredients: recipe.ingredients.map((row, j) => (j === i ? { ...row, ...changes } : row)) });
  const setStep = (i: number, changes: Partial<MethodStep>) =>
    set({ steps: recipe.steps.map((row, j) => (j === i ? { ...row, ...changes } : row)) });

  const dragProps = (i: number) => ({
    onDragOver: (e: DragEvent) => {
      if (dragging === null) return;
      e.preventDefault();
      if (dragging !== i) {
        set({ ingredients: move(recipe.ingredients, dragging, i) });
        setDragging(i);
      }
    },
    onDrop: (e: DragEvent) => e.preventDefault(),
  });

  const handleKeys = (i: number) => (e: KeyboardEvent) => {
    if (e.key === "ArrowUp" || e.key === "ArrowDown") {
      e.preventDefault();
      set({ ingredients: move(recipe.ingredients, i, i + (e.key === "ArrowUp" ? -1 : 1)) });
    }
  };

  return (
    <section className="panel panel--editor recipe-fields" aria-labelledby="recipe-title">
      <div className="panel__head">
        <h2 id="recipe-title" className="panel-title">
          Recipe card
        </h2>
        <label className="check">
          <input type="checkbox" checked={recipe.shoppingList} onChange={(e) => set({ shoppingList: e.target.checked })} />
          Make a shopping list from the ingredients
        </label>
      </div>

      <div className="field-grid">
        <label className="label">
          Prep (min)
          <input
            className="input input--lg"
            type="number"
            min={0}
            inputMode="numeric"
            value={recipe.prepMinutes ?? ""}
            onChange={(e) => set({ prepMinutes: minutes(e.target.value) })}
          />
        </label>
        <label className="label">
          Cook (min)
          <input
            className="input input--lg"
            type="number"
            min={0}
            inputMode="numeric"
            value={recipe.cookMinutes ?? ""}
            onChange={(e) => set({ cookMinutes: minutes(e.target.value) })}
          />
        </label>
        <label className="label">
          Serves
          <input
            className="input input--lg"
            type="number"
            min={0}
            inputMode="numeric"
            value={recipe.serves ?? ""}
            onChange={(e) => set({ serves: minutes(e.target.value) })}
          />
        </label>
      </div>

      <fieldset className="recipe-list">
        <legend className="label">Ingredients</legend>
        {recipe.ingredients.map((row, i) => (
          <div key={i} className={`ingredient${dragging === i ? " is-dragging" : ""}`} {...dragProps(i)}>
            <button
              type="button"
              className="drag-handle"
              draggable
              aria-label={`Move ingredient ${i + 1} (arrow keys)`}
              onDragStart={(e) => {
                e.dataTransfer.effectAllowed = "move";
                setDragging(i);
              }}
              onDragEnd={() => setDragging(null)}
              onKeyDown={handleKeys(i)}
            >
              ⋮⋮
            </button>
            <input
              className="input amount"
              aria-label="Amount"
              placeholder="1 cup"
              value={row.amount}
              onChange={(e) => setIngredient(i, { amount: e.target.value })}
            />
            <input
              className="input grow"
              aria-label="Ingredient"
              placeholder="Ingredient"
              value={row.item}
              onChange={(e) => setIngredient(i, { item: e.target.value })}
              onKeyDown={(e) => {
                if (e.key === "Enter") {
                  e.preventDefault();
                  set({ ingredients: [...recipe.ingredients.slice(0, i + 1), { amount: "", item: "" }, ...recipe.ingredients.slice(i + 1)] });
                }
              }}
            />
            <button
              type="button"
              className="icon-btn"
              aria-label={`Remove ${row.item || "ingredient"}`}
              onClick={() => set({ ingredients: recipe.ingredients.filter((_, j) => j !== i) })}
            >
              <Icon name="close" size={16} />
            </button>
          </div>
        ))}
        <button type="button" className="btn btn--link add-row" onClick={() => set({ ingredients: [...recipe.ingredients, { amount: "", item: "" }] })}>
          + Add ingredient
        </button>
      </fieldset>

      <fieldset className="recipe-list">
        <legend className="label">Method</legend>
        {recipe.steps.map((step, i) => (
          <div key={i} className="step">
            <span className="step__number" aria-hidden="true">
              {i + 1}
            </span>
            <textarea
              className="textarea grow"
              aria-label={`Step ${i + 1}`}
              rows={2}
              value={step.text}
              onChange={(e) => setStep(i, { text: e.target.value })}
            />
            {hasVideo && <StepTime at={step.at} onChange={(at) => setStep(i, { at })} />}
            <span className="step__tools">
              <button type="button" className="icon-btn" aria-label={`Move step ${i + 1} up`} disabled={i === 0} onClick={() => set({ steps: move(recipe.steps, i, i - 1) })}>
                <Icon name="up" size={16} />
              </button>
              <button
                type="button"
                className="icon-btn"
                aria-label={`Remove step ${i + 1}`}
                onClick={() => set({ steps: recipe.steps.filter((_, j) => j !== i) })}
              >
                <Icon name="close" size={16} />
              </button>
            </span>
          </div>
        ))}
        <button type="button" className="btn btn--link add-row" onClick={() => set({ steps: [...recipe.steps, { text: "", at: null }] })}>
          + Add step
        </button>
      </fieldset>
    </section>
  );
}

/** "At 2:15" — where in the video this step is shown. Click to type a time. */
function StepTime({ at, onChange }: { at: number | null; onChange: (at: number | null) => void }) {
  const [editing, setEditing] = useState(false);
  const [text, setText] = useState("");
  if (editing)
    return (
      <input
        className="input step__time"
        aria-label="Time in the video (m:ss)"
        autoFocus
        placeholder="0:00"
        value={text}
        onChange={(e) => setText(e.target.value)}
        onKeyDown={(e) => {
          if (e.key === "Enter") {
            e.preventDefault();
            (e.target as HTMLInputElement).blur();
          }
          if (e.key === "Escape") setEditing(false);
        }}
        onBlur={() => {
          onChange(text.trim() ? parseTimestamp(text) : null);
          setEditing(false);
        }}
      />
    );
  return (
    <button
      type="button"
      className={`step__time${at == null ? " step__time--empty" : ""}`}
      title="Where this step happens in the video"
      onClick={() => {
        setText(at != null ? formatTimestamp(at) : "");
        setEditing(true);
      }}
    >
      At {at != null ? formatTimestamp(at) : "0:00"}
    </button>
  );
}
