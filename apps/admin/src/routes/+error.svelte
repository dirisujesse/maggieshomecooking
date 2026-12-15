<script lang="ts">
	import { page } from "$app/state";
</script>

<main class="auth">
	<div class="panel panel--pad auth__card">
		<h1 class="page-title page-title--sm">{page.status === 404 ? "This page doesn’t exist" : "Can’t reach the studio"}</h1>
		{#if page.status !== 404}<p class="error-text">{page.error?.message}</p>{/if}
		<p><a class="btn btn--md btn--primary" href="/">Back to the studio</a></p>
	</div>
</main>
