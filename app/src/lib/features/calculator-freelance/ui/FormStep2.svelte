<script lang="ts">
	import { formData, activeStep } from '$lib/features/calculator-freelance/stores/calculator-store';
	import { Input, Chip, Button } from '$lib/shared/ui/components';
	import {
		HOURS_PER_DAY,
		HOURS_PER_WEEK,
		formatCOP
	} from '$lib/features/calculator-freelance/utils/calculation';
	import { LEGAL_2026, toPercent, umbralIvaPesos } from '$lib/shared/legal/colombia-2026';
	import type { RetencionMetodo } from '$lib/features/calculator-freelance/types';

	const RETENCION_OPTIONS: { id: RetencionMetodo; label: string; hint: string }[] = [
		{
			id: 'tarifaFija',
			label: 'Tarifa fija',
			hint: '10% (11% si el contrato supera 3.300 UVT). La aplican si imputas costos y gastos o tienes 2+ trabajadores.'
		},
		{
			id: 'tablaArt383',
			label: 'Tabla art. 383',
			hint: 'Pagos mensualizados menos aportes y 25% exento. Suele ser menor; pídela por escrito a tu cliente.'
		}
	];

	const IVA_HINT = `Aplica si tus ingresos brutos del año anterior o del año en curso llegan a ${LEGAL_2026.iva.topeNoResponsableUvt.toLocaleString('es-CO')} UVT (${formatCOP(umbralIvaPesos())}). Se suma IVA del ${toPercent(LEGAL_2026.iva.tarifaGeneral)}% a la cotización.`;

	const EXTRA_PRESETS = [
		{ label: '10%', value: 10, hint: 'Mínimo' },
		{ label: '20%', value: 20, hint: 'Recomendado' },
		{ label: '30%', value: 30, hint: 'Conservador' },
		{ label: '50%', value: 50, hint: 'Con margen' }
	];

	let durationHint = $derived(() => {
		const v = $formData.durationValue;
		if ($formData.durationUnit === 'hours') return `${v} hora${v !== 1 ? 's' : ''} totales`;
		if ($formData.durationUnit === 'days')
			return `${v * HOURS_PER_DAY} horas (${Math.ceil(v / 5)} sem. aprox.)`;
		return `${v * HOURS_PER_WEEK} horas · jornada legal de ${HOURS_PER_WEEK} h/semana`;
	});
</script>

<div class="space-y-7">
	<div>
		<h2 class="font-[Montserrat] text-lg font-semibold text-white">Detalles del proyecto</h2>
		<p class="mt-1 text-sm text-[#e0e3e5]/70">Define el alcance y ajustes de tu cotización</p>
	</div>

	<!-- Duración -->
	<div>
		<label for="duration" class="mb-3 block text-sm font-medium text-[#e0e3e5]/80">
			Duración del proyecto <span class="text-[#ffb4aa]">*</span>
		</label>
		<!-- Selector de unidad -->
		<div class="mb-3 flex rounded-lg border border-white/10 bg-[#191c1e] p-1">
			{#each [{ id: 'hours', label: 'Horas' }, { id: 'days', label: 'Días' }, { id: 'weeks', label: 'Semanas' }] as unit (unit.id)}
				<button
					type="button"
					onclick={() => formData.setField('durationUnit', unit.id as 'hours' | 'days' | 'weeks')}
					class="flex-1 rounded-lg py-2.5 text-sm font-medium transition-all duration-150
						{$formData.durationUnit === unit.id
						? 'bg-[#ffd200] text-[#3b2f00] shadow-sm'
						: 'text-[#999077] hover:text-white'}"
				>
					{unit.label}
				</button>
			{/each}
		</div>
		<!-- Cantidad -->
		<Input
			id="duration"
			type="number"
			min="1"
			value={$formData.durationValue || ''}
			class="text-center"
			oninput={(e) => {
				const v = parseInt((e.target as HTMLInputElement).value) || 0;
				formData.setField('durationValue', Math.max(0, v));
			}}
		/>
		<p class="mt-2 text-xs text-[#999077]">= {durationHint()}</p>
	</div>

	<!-- Porcentaje extra -->
	<div>
		<div class="mb-3 flex items-center justify-between">
			<label for="extra" class="text-sm font-medium text-[#e0e3e5]/80"
				>Margen para imprevistos</label
			>
			<span class="text-xs text-[#999077]">imprevistos · gastos · margen</span>
		</div>

		<div class="mb-3 flex gap-2">
			{#each EXTRA_PRESETS as preset (preset.value)}
				<Chip
					label={preset.label}
					hint={preset.hint}
					active={$formData.extraPercentage === preset.value}
					onclick={() => formData.setField('extraPercentage', preset.value)}
					colorScheme="primary"
				/>
			{/each}
		</div>

		<div class="relative">
			<Input
				id="extra"
				type="number"
				min="0"
				max="100"
				suffix="%"
				value={$formData.extraPercentage}
				oninput={(e) => {
					const v = parseInt((e.target as HTMLInputElement).value) || 0;
					formData.setField('extraPercentage', Math.min(100, Math.max(0, v)));
				}}
			/>
		</div>
		<input
			type="range"
			min="0"
			max="100"
			value={$formData.extraPercentage}
			oninput={(e) =>
				formData.setField('extraPercentage', parseInt((e.target as HTMLInputElement).value))}
			class="mt-3 w-full cursor-pointer accent-[#ffd200]"
		/>
		<div class="mt-1 flex justify-between px-0.5 text-[10px] text-[#999077]/60">
			<span>0%</span><span>25%</span><span>50%</span><span>75%</span><span>100%</span>
		</div>
	</div>

	<!-- Impuestos -->
	<div class="space-y-4">
		<div class="flex items-center justify-between">
			<span class="text-sm font-medium text-[#e0e3e5]/80">Retención en la fuente</span>
			<span class="text-xs text-[#999077]">honorarios · persona natural</span>
		</div>
		<div class="flex rounded-lg border border-white/10 bg-[#191c1e] p-1">
			{#each RETENCION_OPTIONS as option (option.id)}
				<button
					type="button"
					onclick={() => formData.setField('retencionMetodo', option.id)}
					class="flex-1 rounded-lg py-2.5 text-sm font-medium transition-all duration-150
						{$formData.retencionMetodo === option.id
						? 'bg-[#ffd200] text-[#3b2f00] shadow-sm'
						: 'text-[#999077] hover:text-white'}"
				>
					{option.label}
				</button>
			{/each}
		</div>
		<p class="text-xs text-[#999077]">
			{RETENCION_OPTIONS.find((o) => o.id === $formData.retencionMetodo)?.hint}
		</p>

		<div>
			<label for="ica" class="mb-2 block text-sm font-medium text-[#e0e3e5]/80">
				Tarifa ICA de tu municipio
			</label>
			<Input
				id="ica"
				type="number"
				min="0"
				max="15"
				step="0.01"
				suffix="‰"
				value={$formData.icaPorMil}
				oninput={(e) => {
					const v = parseFloat((e.target as HTMLInputElement).value) || 0;
					formData.setField('icaPorMil', Math.min(15, Math.max(0, v)));
				}}
			/>
			<p class="mt-2 text-xs text-[#999077]">
				Por defecto {LEGAL_2026.ica.tarifaPorMilDefault}‰ ({LEGAL_2026.ica.referenciaDefault}). Usa
				0 si tu cliente no es agente de reteICA.
			</p>
		</div>

		<label
			class="flex cursor-pointer items-start gap-3 rounded-lg border border-white/10 bg-[#191c1e] px-4 py-3"
		>
			<input
				type="checkbox"
				checked={$formData.responsableIva}
				onchange={(e) =>
					formData.setField('responsableIva', (e.target as HTMLInputElement).checked)}
				class="mt-0.5 h-4 w-4 accent-[#ffd200]"
			/>
			<span>
				<span class="block text-sm font-medium text-[#e0e3e5]">Soy responsable de IVA</span>
				<span class="block text-xs text-[#999077]">{IVA_HINT}</span>
			</span>
		</label>
	</div>

	<Button
		as="button"
		variant="ghost"
		size="md"
		class="w-full border border-white/10"
		onclick={() => activeStep.set(1)}
	>
		← Volver al perfil
	</Button>
</div>
