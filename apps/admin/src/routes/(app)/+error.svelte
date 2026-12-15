<script lang="ts">
	import { page } from "$app/state";
</script>

{#if page.status === 404}
	<p class="empty">{page.error?.message && page.error.message !== "Not Found" ? page.error.message : "This page doesn’t exist."}</p>
{:else}
	<div class="panel panel--pad">
		<h1 class="page-title">Can’t reach the studio</h1>
		<p class="error-text">{page.error?.message}</p>
	</div>
{/if}
