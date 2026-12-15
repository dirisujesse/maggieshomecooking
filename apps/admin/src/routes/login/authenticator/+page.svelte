<script lang="ts">
	import AuthCard from "../AuthCard.svelte";

	let { data, form } = $props();
</script>

<AuthCard title="One more step">
	<p class="auth__lead">Open your authenticator app and enter the six-digit code for <strong>{data.email}</strong>.</p>
	{#if form?.error}<p class="error-text" role="alert">{form.error}</p>{/if}
	<form method="POST" class="auth__form">
		<input type="hidden" name="next" value={data.next} />
		<label class="label" for="code">Authenticator code</label>
		<!-- svelte-ignore a11y_autofocus -->
		<input
			id="code"
			name="code"
			class="input input--lg auth__code"
			inputmode="numeric"
			autocomplete="one-time-code"
			pattern="[0-9 ]*"
			maxlength="7"
			required
			autofocus
		/>
		<button class="btn btn--md btn--primary" type="submit">Sign in</button>
	</form>
	<form method="POST" action="/logout" class="auth__links">
		<button class="btn btn--link" type="submit">Cancel and start again</button>
	</form>
	<p class="hint">Lost your phone? Ask a studio admin to reset your authenticator.</p>
</AuthCard>
