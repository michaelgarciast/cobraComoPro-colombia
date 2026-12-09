<script lang="ts">
	let { text }: { text: string } = $props();

	let open = $state(false);
</script>

<span class="relative inline-flex items-center">
	<button
		type="button"
		onclick={() => (open = !open)}
		aria-expanded={open}
		class="ml-1 inline-flex h-4 w-4 items-center justify-center rounded-full border border-[#999077] text-[10px] font-bold text-[#999077] transition-colors hover:border-[#ffd200] hover:text-[#ffd200]"
	>
		<span class="sr-only">¿Qué es esto?</span>
		?
	</button>
	{#if open}
		<span
			role="tooltip"
			class="absolute bottom-full left-1/2 z-20 mb-2 w-56 -translate-x-1/2 rounded-lg border border-white/10 bg-[#272a2c] px-3 py-2 text-xs leading-relaxed font-normal text-[#e0e3e5] shadow-lg"
		>
			{text}
		</span>
	{/if}
</span>
