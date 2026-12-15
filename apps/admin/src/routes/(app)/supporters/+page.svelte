<script lang="ts">
	import Sponsorships from "../sponsorships/Sponsorships.svelte";

	let { data } = $props();
</script>

<Sponsorships {data} focus="support" />
