<script lang="ts">
	import { formData } from '$lib/features/calculator-freelance/stores/calculator-store';
	import { formatCOP } from '$lib/features/calculator-freelance/utils/calculation';
	import type { CalculationBreakdown } from '$lib/features/calculator-freelance/types';

	let {
		projectReady,
		result,
		durationLabel
	}: {
		projectReady: boolean;
		result: CalculationBreakdown | null;
		durationLabel: string;
	} = $props();
</script>

{#if projectReady && result}
	<section class="rounded-2xl border border-white/10 bg-[#14181a]/80 px-5 py-4 sm:px-6">
		<p class="text-sm text-[#e0e3e5]">
			{durationLabel} · margen {$formData.extraPercentage}%
		</p>
		<p class="mt-1 text-sm text-[#999077]">
			Valor del trabajo (antes de retenciones): <span class="font-medium text-white"
				>{formatCOP(result.total)}</span
			>
		</p>
	</section>
{/if}
