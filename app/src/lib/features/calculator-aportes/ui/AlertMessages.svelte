<script lang="ts">
	import { formatCOP } from '$lib/features/calculator-aportes/utils/calculation';
	import { socialSecurityData2026 } from '$lib/features/calculator-aportes/data/social-security-data';
	import type { AportesBreakdown } from '$lib/features/calculator-aportes/types';

	let {
		breakdown
	}: {
		breakdown: AportesBreakdown;
	} = $props();

	const data = socialSecurityData2026;
</script>

{#if breakdown.isBelowMin}
	<div class="rounded-xl border border-[#ffb4aa]/20 bg-[#d2010f]/10 p-4">
		<p class="text-xs text-[#ffb4aa]">
			<strong>Nota:</strong> Tu IBC ({formatCOP(breakdown.ibc)}) es menor a 1 SMMLV, así que los
			aportes se calculan sobre el mínimo legal de {formatCOP(data.ibcMinimo)}.
		</p>
	</div>
{/if}

{#if breakdown.isAboveMax}
	<div class="rounded-xl border border-[#ffb4aa]/20 bg-[#d2010f]/10 p-4">
		<p class="text-xs text-[#ffb4aa]">
			<strong>Nota:</strong> El IBC máximo es 25 SMMLV ({formatCOP(data.ibcMaximo)}). Todos los
			aportes se calculan con este tope.
		</p>
	</div>
{/if}

{#if breakdown.fspAmount > 0}
	<div class="rounded-xl border border-[#1e4fc2]/30 bg-[#1e4fc2]/10 p-4">
		<p class="text-xs text-[#ced6f0]">
			<strong>Fondo de Solidaridad Pensional:</strong> con IBC desde 4 SMMLV se aporta un
			{breakdown.fspRate}% adicional a pensión (Ley 797 de 2003).
		</p>
	</div>
{/if}

{#if breakdown.hasInput}
	<div class="rounded-xl border border-white/10 bg-[#1d2022]/50 p-4">
		<p class="text-xs leading-relaxed text-[#999077]">
			{data.notaArl}
			{data.notaCCF}
		</p>
	</div>
{/if}

{#if !breakdown.hasInput}
	<div class="rounded-xl border border-dashed border-white/10 bg-[#1d2022]/50 p-5 text-center">
		<p class="text-sm text-[#999077]">
			Ingresa tu ingreso o IBC para ver la distribución de aportes.
		</p>
	</div>
{/if}
