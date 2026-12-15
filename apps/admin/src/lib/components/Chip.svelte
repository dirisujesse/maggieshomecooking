<script lang="ts">
	let { label, tone = "" }: { label: string; tone?: string } = $props();
</script>

<span class="chip {tone}">{label}</span>
