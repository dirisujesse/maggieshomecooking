<script lang="ts">
	import type { Recipe } from "@maggies/core";
	import Icon from "../components/Icon.svelte";
	import { move } from "./recipe.ts";
	import StepTime from "./StepTime.svelte";

	let { recipe = $bindable(), hasVideo }: { recipe: Recipe; hasVideo: boolean } = $props();
	let dragging = $state<number | null>(null);

	const minutes = (v: string) => (v === "" ? null : Math.max(0, Math.round(Number(v)) || 0));

	function onIngredientKeys(i: number, e: KeyboardEvent) {
		if (e.key === "ArrowUp" || e.key === "ArrowDown") {
			e.preventDefault();
			recipe.ingredients = move(recipe.ingredients, i, i + (e.key === "ArrowUp" ? -1 : 1));
		}
	}
</script>

{#snippet number(label: string, key: "prepMinutes" | "cookMinutes" | "serves")}
	<label class="label">
		{label}
		<input
			class="input input--lg"
			type="number"
			min="0"
			inputmode="numeric"
			value={recipe[key] ?? ""}
			oninput={(e) => (recipe[key] = minutes(e.currentTarget.value))}
		/>
	</label>
{/snippet}

<section class="panel panel--editor recipe-fields" aria-labelledby="recipe-title">
	<div class="panel__head">
		<h2 id="recipe-title" class="panel-title">Recipe card</h2>
		<label class="check">
			<input type="checkbox" bind:checked={recipe.shoppingList} />
			Make a shopping list from the ingredients
		</label>
	</div>

	<div class="field-grid">
		{@render number("Prep (min)", "prepMinutes")}
		{@render number("Cook (min)", "cookMinutes")}
		{@render number("Serves", "serves")}
	</div>

	<fieldset class="recipe-list">
		<legend class="label">Ingredients</legend>
		{#each recipe.ingredients as row, i}
			<div
				class="ingredient"
				class:is-dragging={dragging === i}
				role="listitem"
				ondragover={(e) => {
					if (dragging === null) return;
					e.preventDefault();
					if (dragging !== i) {
						recipe.ingredients = move(recipe.ingredients, dragging, i);
						dragging = i;
					}
				}}
				ondrop={(e) => e.preventDefault()}
			>
				<button
					type="button"
					class="drag-handle"
					draggable="true"
					aria-label="Move ingredient {i + 1} (arrow keys)"
					ondragstart={(e) => {
						if (e.dataTransfer) e.dataTransfer.effectAllowed = "move";
						dragging = i;
					}}
					ondragend={() => (dragging = null)}
					onkeydown={(e) => onIngredientKeys(i, e)}
				>
					⋮⋮
				</button>
				<input class="input amount" aria-label="Amount" placeholder="1 cup" bind:value={row.amount} />
				<input
					class="input grow"
					aria-label="Ingredient"
					placeholder="Ingredient"
					bind:value={row.item}
					onkeydown={(e) => {
						if (e.key === "Enter") {
							e.preventDefault();
							recipe.ingredients.splice(i + 1, 0, { amount: "", item: "" });
						}
					}}
				/>
				<button
					type="button"
					class="icon-btn"
					aria-label="Remove {row.item || 'ingredient'}"
					onclick={() => recipe.ingredients.splice(i, 1)}
				>
					<Icon name="close" size={16} />
				</button>
			</div>
		{/each}
		<button type="button" class="btn btn--link add-row" onclick={() => recipe.ingredients.push({ amount: "", item: "" })}>
			+ Add ingredient
		</button>
	</fieldset>

	<fieldset class="recipe-list">
		<legend class="label">Method</legend>
		{#each recipe.steps as step, i}
			<div class="step">
				<span class="step__number" aria-hidden="true">{i + 1}</span>
				<textarea class="textarea grow" aria-label="Step {i + 1}" rows="2" bind:value={step.text}></textarea>
				{#if hasVideo}<StepTime bind:at={step.at} />{/if}
				<span class="step__tools">
					<button
						type="button"
						class="icon-btn"
						aria-label="Move step {i + 1} up"
						disabled={i === 0}
						onclick={() => (recipe.steps = move(recipe.steps, i, i - 1))}
					>
						<Icon name="up" size={16} />
					</button>
					<button type="button" class="icon-btn" aria-label="Remove step {i + 1}" onclick={() => recipe.steps.splice(i, 1)}>
						<Icon name="close" size={16} />
					</button>
				</span>
			</div>
		{/each}
		<button type="button" class="btn btn--link add-row" onclick={() => recipe.steps.push({ text: "", at: null })}>+ Add step</button>
	</fieldset>
</section>
