<script lang="ts">
	import AuthCard from "./AuthCard.svelte";

	let { data, form } = $props();

	const step = $derived(form?.step ?? "email");
	// An invitation link fills in the address it was sent to.
	const email = $derived(form?.email ?? data.invitedEmail ?? "");
	const next = $derived(form?.next ?? data.next);
	const expired = $derived(Boolean(form && "expired" in form && form.expired));
</script>

<AuthCard title={step === "code" ? "Check your email" : "Sign in to the studio"}>
	{#if step === "code"}
		<p class="auth__lead">
			{#if form?.sent}We’ve emailed a six-digit code to <strong>{email}</strong>. It works for ten minutes.
			{:else}Enter the code we emailed to <strong>{email}</strong>.{/if}
		</p>
		{#if form?.error}<p class="error-text" role="alert">{form.error}</p>{/if}
		{#if !expired}
			<form method="POST" action="?/verify" class="auth__form">
				<input type="hidden" name="email" value={email} />
				<input type="hidden" name="next" value={next} />
				<label class="label" for="code">Code</label>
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
		{/if}
		<form method="POST" action="?/send" class="auth__links">
			<input type="hidden" name="email" value={email} />
			<input type="hidden" name="next" value={next} />
			<button class="btn btn--link" type="submit">Send a new code</button>
			<a class="btn btn--link" href={`/login${next === "/" ? "" : `?next=${encodeURIComponent(next)}`}`}>Use a different email</a>
		</form>
	{:else}
		<p class="auth__lead">
			We’ll email you a code{data.domain ? ` at your @${data.domain} address, or the address you were invited with` : ""}. No password needed.
		</p>
		{#if data.notice && !form}<p class="notice">{data.notice}</p>{/if}
		{#if form?.error}<p class="error-text" role="alert">{form.error}</p>{/if}
		<form method="POST" action="?/send" class="auth__form">
			<input type="hidden" name="next" value={next} />
			<label class="label" for="email">Email</label>
			<!-- svelte-ignore a11y_autofocus -->
			<input
				id="email"
				name="email"
				type="email"
				class="input input--lg"
				autocomplete="email"
				placeholder={data.domain ? `you@${data.domain}` : ""}
				defaultValue={email}
				required
				autofocus
			/>
			<button class="btn btn--md btn--primary" type="submit">Email me a code</button>
		</form>
	{/if}
</AuthCard>
