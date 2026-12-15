<script lang="ts">
	import PageHead from "#lib/components/PageHead.svelte";

	let { data, form } = $props();
</script>

<PageHead title="Sign-in & security" sub={`Signed in as ${data.email}${data.isSuper ? " · studio admin" : ""}`} />

{#if form?.message}<p class="notice" role="status">{form.message}</p>{/if}
{#if form?.error}<p class="error-text" role="alert">{form.error}</p>{/if}

<div class="settings">
	<section class="panel panel--pad settings__group">
		<h2 class="panel-title">Authenticator app</h2>
		{#if data.totpEnabled}
			<p><span class="chip chip--green">On</span> Signing in needs the emailed code and a code from your authenticator app.</p>
			<form method="POST" action="?/disable" class="input-row security-form">
				<label class="visually-hidden" for="disable-code">Code from your app</label>
				<input id="disable-code" name="code" class="input" inputmode="numeric" autocomplete="one-time-code" placeholder="Code from your app" maxlength="7" required />
				<button class="btn btn--md" type="submit">Turn off</button>
			</form>
			<p class="hint">To turn it off, enter the code showing in your app now.</p>
		{:else if data.setup}
			<p>
				<span class="chip">Off</span> For extra safety, ask for a code from an authenticator app too (Google Authenticator,
				Microsoft Authenticator, 1Password, Authy…). Then someone who gets into your email still can’t sign in.
			</p>
			<ol class="security-steps">
				<li>
					In your authenticator app, add an account and scan this QR code.
					<div class="security-qr">{@html data.setup.qrSvg}</div>
					<span class="hint">Can’t scan it? Type this key instead: <code class="security-key">{data.setup.secret}</code></span>
				</li>
				<li>
					Enter the six-digit code the app shows.
					<form method="POST" action="?/enable" class="input-row security-form">
						<label class="visually-hidden" for="enable-code">Code from your app</label>
						<input id="enable-code" name="code" class="input" inputmode="numeric" autocomplete="one-time-code" placeholder="123456" maxlength="7" required />
						<button class="btn btn--md btn--primary" type="submit">Turn on</button>
					</form>
				</li>
			</ol>
			<form method="POST" action="?/restart">
				<button class="btn btn--link" type="submit">Make a new QR code</button>
			</form>
		{/if}
	</section>

	<section class="panel panel--pad settings__group">
		<h2 class="panel-title">Where you’re signed in</h2>
		<p>
			For safety, you’re signed out after {data.idleHours} hours away from the studio, and {data.maxDays} days after you sign in
			{#if data.sessionEnds}(on this browser, by {data.sessionEnds} Lagos time){/if}.
			{#if data.otherSessions > 0}
				You’re also signed in on {data.otherSessions} other {data.otherSessions === 1 ? "browser" : "browsers"}.
			{:else}
				You aren’t signed in anywhere else.
			{/if}
		</p>
		<div class="actions">
			{#if data.otherSessions > 0}
				<form method="POST" action="?/signOutOthers"><button class="btn btn--md" type="submit">Sign out everywhere else</button></form>
			{/if}
			<form method="POST" action="/logout"><button class="btn btn--md" type="submit">Sign out</button></form>
		</div>
	</section>
</div>
