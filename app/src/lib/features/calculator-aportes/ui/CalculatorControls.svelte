<script lang="ts">
	import {
		formData,
		aportesBreakdown
	} from '$lib/features/calculator-aportes/stores/calculator-aportes-store';
	import type { AportesInputMode } from '$lib/features/calculator-aportes/types';
	import { socialSecurityData2026 } from '$lib/features/calculator-aportes/data/social-security-data';
	import {
		formatCOP,
		formatCOPInput,
		parseCOPInput
	} from '$lib/features/calculator-aportes/utils/calculation';

	let selectedArl = $derived(
		socialSecurityData2026.arl.find((c) => c.id === $formData.selectedArlId)
	);

	const INPUT_MODES: { id: AportesInputMode; label: string }[] = [
		{ id: 'ingreso', label: 'Ingreso mensual' },
		{ id: 'ibc', label: 'Ya conozco mi IBC' }
	];

	function handleMontoInput(e: Event) {
		const raw = parseCOPInput((e.target as HTMLInputElement).value);
		formData.setField('rawMonto', formatCOPInput(raw));
	}
</script>

<div class="space-y-4">
	<!-- Ingreso / IBC -->
	<div>
		<div class="mb-3 flex rounded-lg border border-white/10 bg-[#191c1e] p-1">
			{#each INPUT_MODES as mode (mode.id)}
				<button
					type="button"
					onclick={() => formData.setField('inputMode', mode.id)}
					class="flex-1 rounded-lg py-2.5 text-sm font-medium transition-all duration-150
						{$formData.inputMode === mode.id
						? 'bg-[#ffd200] text-[#3b2f00] shadow-sm'
						: 'text-[#999077] hover:text-white'}"
				>
					{mode.label}
				</button>
			{/each}
		</div>
		<label for="monto" class="mb-2 block text-sm font-medium text-[#e0e3e5]/80">
			{$formData.inputMode === 'ingreso'
				? 'Ingreso bruto mensual (valor mensualizado del contrato)'
				: 'Ingreso Base de Cotización (IBC) mensual'}
		</label>
		<div class="relative">
			<span
				class="absolute top-1/2 left-3.5 -translate-y-1/2 text-sm font-medium text-[#999077] select-none"
				>$</span
			>
			<input
				id="monto"
				type="text"
				inputmode="numeric"
				value={$formData.rawMonto}
				oninput={handleMontoInput}
				placeholder="Ej: 5.000.000"
				class="w-full rounded-lg border border-white/10 bg-[#191c1e] px-4 py-3.5 pl-8 text-[#e0e3e5] placeholder-[#999077]/50 transition-all duration-200 focus:border-[#ffd200]/60 focus:ring-2 focus:ring-[#ffd200]/15 focus:outline-none"
			/>
		</div>
		<p class="mt-1.5 text-xs text-[#999077]/70">
			{#if $formData.inputMode === 'ingreso'}
				IBC = {socialSecurityData2026.ibcPorcentajeIngreso}% del ingreso{$aportesBreakdown.hasInput
					? ` → ${formatCOP($aportesBreakdown.ibc)}`
					: ''} · mínimo {formatCOP(socialSecurityData2026.ibcMinimo)} (1 SMMLV)
			{:else}
				Mínimo {formatCOP(socialSecurityData2026.ibcMinimo)} (1 SMMLV) · máximo {formatCOP(
					socialSecurityData2026.ibcMaximo
				)} (25 SMMLV)
			{/if}
		</p>
	</div>

	<!-- ARL Select -->
	<div>
		<label for="arl" class="mb-2 block text-sm font-medium text-[#e0e3e5]/80">
			Clase de riesgo ARL
		</label>
		<div class="relative">
			<select
				id="arl"
				value={$formData.selectedArlId}
				onchange={(e) =>
					formData.setField('selectedArlId', Number((e.target as HTMLSelectElement).value))}
				class="w-full appearance-none rounded-lg border border-white/10 bg-[#191c1e] px-4 py-3.5 pr-10 text-[#e0e3e5] transition-all duration-200 focus:border-[#ffd200]/60 focus:ring-2 focus:ring-[#ffd200]/15 focus:outline-none"
			>
				<option value={0}>Selecciona un tipo de riesgo ARL</option>
				{#each socialSecurityData2026.arl as clase (clase.id)}
					<option value={clase.id}>{clase.label} — {clase.percentage}%</option>
				{/each}
			</select>
			<span class="pointer-events-none absolute top-1/2 right-3.5 -translate-y-1/2 text-[#999077]">
				<svg class="h-4 w-4" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24">
					<path stroke-linecap="round" stroke-linejoin="round" d="M19 9l-7 7-7-7" />
				</svg>
			</span>
		</div>
		<p class="mt-1.5 text-xs text-[#999077]/70">
			{selectedArl?.examples ?? ''}
		</p>
	</div>

	<!-- Toggle: Contratista -->
	<div
		class="flex items-center justify-between rounded-lg border border-white/10 bg-[#191c1e] px-4 py-3"
	>
		<div>
			<p class="text-sm font-medium text-[#e0e3e5]">Contrato de prestación de servicios</p>
			<p class="text-xs text-[#999077]/70">
				El contratante paga la ARL si el riesgo es IV o V; en riesgos I a III la pagas tú
			</p>
		</div>
		<button
			type="button"
			aria-label="Activar contrato de prestación de servicios"
			onclick={() => formData.setField('esContratoPrestacion', !$formData.esContratoPrestacion)}
			class="relative inline-flex h-6 w-11 items-center rounded-full transition-colors duration-200 focus:ring-2 focus:ring-[#ffd200]/40 focus:outline-none {$formData.esContratoPrestacion
				? 'bg-[#ffd200]'
				: 'bg-[#3a3f42]'}"
		>
			<span
				class="inline-block h-4 w-4 transform rounded-full bg-white transition-transform duration-200 {$formData.esContratoPrestacion
					? 'translate-x-6'
					: 'translate-x-1'}"
			></span>
		</button>
	</div>

	<!-- Toggle: CCF -->
	<div
		class="flex items-center justify-between rounded-lg border border-white/10 bg-[#191c1e] px-4 py-3"
	>
		<div>
			<p class="text-sm font-medium text-[#e0e3e5]">
				Incluir Caja de Compensación Familiar (CCF) (voluntario)
			</p>
			<p class="text-xs text-[#999077]/70">{socialSecurityData2026.ccf.percentage}% sobre IBC</p>
		</div>
		<button
			type="button"
			aria-label="Incluir CCF en el cálculo"
			onclick={() => formData.setField('includeCcf', !$formData.includeCcf)}
			class="relative inline-flex h-6 w-11 items-center rounded-full transition-colors duration-200 focus:ring-2 focus:ring-[#ffd200]/40 focus:outline-none {$formData.includeCcf
				? 'bg-[#ffd200]'
				: 'bg-[#3a3f42]'}"
		>
			<span
				class="inline-block h-4 w-4 transform rounded-full bg-white transition-transform duration-200 {$formData.includeCcf
					? 'translate-x-6'
					: 'translate-x-1'}"
			></span>
		</button>
	</div>
</div>
