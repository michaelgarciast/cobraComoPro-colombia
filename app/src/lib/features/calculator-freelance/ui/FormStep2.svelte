<script lang="ts">
	import { formData, activeStep } from '$lib/features/calculator-freelance/stores/calculator-store';
	import { Input, Chip, Button, InfoTip } from '$lib/shared/ui/components';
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
			label: 'Me retienen el 10% (lo más común)',
			hint: '10% (11% si el contrato supera 3.300 UVT). La aplican si imputas costos y gastos o tienes 2+ trabajadores.'
		},
		{
			id: 'tablaArt383',
			label: 'Pedí que me retengan menos (art. 383)',
			hint: 'Pagos mensualizados menos aportes y 25% exento. Suele ser menor; pídela por escrito a tu cliente.'
		}
	];

	const DURATION_UNITS = [
		{ id: 'hours', label: 'Horas', singular: 'hora', plural: 'horas' },
		{ id: 'days', label: 'Días', singular: 'día', plural: 'días' },
		{ id: 'weeks', label: 'Semanas', singular: 'semana', plural: 'semanas' }
	] as const;

	const EXTRA_PRESETS = [
		{ label: '10%', value: 10, hint: 'Mínimo' },
		{ label: '20%', value: 20, hint: 'Recomendado' },
		{ label: '30%', value: 30, hint: 'Conservador' },
		{ label: '50%', value: 50, hint: 'Con margen' }
	];

	let isCustomMargin = $derived(!EXTRA_PRESETS.some((p) => p.value === $formData.extraPercentage));
	let showCustomMargin = $state(false);

	let durationHint = $derived(() => {
		const v = $formData.durationValue;
		if ($formData.durationUnit === 'hours') return `${v} hora${v !== 1 ? 's' : ''} totales`;
		if ($formData.durationUnit === 'days')
			return `${v * HOURS_PER_DAY} horas (${Math.ceil(v / 5)} sem. aprox.)`;
		return `${v * HOURS_PER_WEEK} horas · jornada legal de ${HOURS_PER_WEEK} h/semana`;
	});

	let currentUnit = $derived(
		DURATION_UNITS.find((u) => u.id === $formData.durationUnit) ?? DURATION_UNITS[2]
	);

	let stepperLabel = $derived(
		`${$formData.durationValue} ${$formData.durationValue === 1 ? currentUnit.singular : currentUnit.plural}`
	);

	function changeDuration(delta: number) {
		formData.setField('durationValue', Math.max(1, $formData.durationValue + delta));
	}

	function handleUnitKeydown(e: KeyboardEvent, index: number) {
		if (!['ArrowRight', 'ArrowLeft', 'ArrowUp', 'ArrowDown'].includes(e.key)) return;
		e.preventDefault();
		const dir = e.key === 'ArrowRight' || e.key === 'ArrowDown' ? 1 : -1;
		const next = (index + dir + DURATION_UNITS.length) % DURATION_UNITS.length;
		const nextId = DURATION_UNITS[next].id;
		formData.setField('durationUnit', nextId);
		document.getElementById(`unit-${nextId}`)?.focus();
	}

	function handleRetencionKeydown(e: KeyboardEvent, index: number) {
		if (!['ArrowRight', 'ArrowLeft', 'ArrowUp', 'ArrowDown'].includes(e.key)) return;
		e.preventDefault();
		const dir = e.key === 'ArrowRight' || e.key === 'ArrowDown' ? 1 : -1;
		const next = (index + dir + RETENCION_OPTIONS.length) % RETENCION_OPTIONS.length;
		const nextId = RETENCION_OPTIONS[next].id;
		formData.setField('retencionMetodo', nextId);
		document.getElementById(`retencion-${nextId}`)?.focus();
	}

	let taxSummary = $derived(
		`Usando valores comunes: retención ${$formData.retencionMetodo === 'tarifaFija' ? '10%' : 'art. 383'} · ICA ${$formData.icaPorMil}‰ · ${$formData.responsableIva ? 'con IVA' : 'sin IVA'}`
	);
</script>

<div class="space-y-7">
	<div>
		<h2 class="font-[Montserrat] text-lg font-semibold text-white">Detalles del proyecto</h2>
		<p class="mt-1 text-sm text-[#e0e3e5]">Define el alcance y ajustes de tu cotización</p>
	</div>

	<!-- Duración -->
	<div>
		<span id="duration-label" class="mb-3 block text-sm font-medium text-[#e0e3e5]">
			Duración del proyecto <span class="text-[#ffb4aa]">*</span>
		</span>
		<!-- Selector de unidad -->
		<div
			class="mb-3 flex rounded-lg border border-white/10 bg-[#191c1e] p-1"
			role="radiogroup"
			aria-label="Unidad de duración"
		>
			{#each DURATION_UNITS as unit, i (unit.id)}
				<button
					type="button"
					id="unit-{unit.id}"
					role="radio"
					aria-checked={$formData.durationUnit === unit.id}
					tabindex={$formData.durationUnit === unit.id ? 0 : -1}
					onclick={() => formData.setField('durationUnit', unit.id)}
					onkeydown={(e) => handleUnitKeydown(e, i)}
					class="flex-1 rounded-lg py-2.5 text-sm font-medium transition-all duration-150
						{$formData.durationUnit === unit.id
						? 'bg-[#ffd200] text-[#3b2f00] shadow-sm'
						: 'text-[#999077] hover:text-white'}"
				>
					{unit.label}
				</button>
			{/each}
		</div>
		<!-- Stepper de cantidad -->
		<div
			class="flex items-stretch overflow-hidden rounded-lg border border-white/10 bg-[#191c1e]"
			aria-labelledby="duration-label"
		>
			<button
				type="button"
				aria-label="Disminuir duración"
				disabled={$formData.durationValue <= 1}
				onclick={() => changeDuration(-1)}
				class="w-14 text-xl font-bold text-[#999077] transition-colors hover:bg-[#272a2c] hover:text-white disabled:opacity-30 disabled:hover:bg-transparent"
			>
				−
			</button>
			<div
				class="flex flex-1 items-center justify-center py-3.5 text-center text-sm font-semibold text-white select-none"
				aria-live="polite"
			>
				{stepperLabel}
			</div>
			<button
				type="button"
				aria-label="Aumentar duración"
				onclick={() => changeDuration(1)}
				class="w-14 text-xl font-bold text-[#999077] transition-colors hover:bg-[#272a2c] hover:text-white"
			>
				+
			</button>
		</div>
		<p class="mt-2 text-xs text-[#999077]">= {durationHint()}</p>
	</div>

	<!-- Margen del proyecto -->
	<div>
		<div class="mb-3 flex items-center justify-between">
			<span class="text-sm font-medium text-[#e0e3e5]">
				Margen del proyecto
				<InfoTip
					text="Un porcentaje extra sobre el valor del trabajo para cubrir imprevistos, cambios de alcance y gastos del proyecto. Es distinto del colchón por meses sin proyectos, que ya está incluido en tu tarifa por hora."
				/>
			</span>
			<span class="text-xs text-[#999077]">imprevistos · cambios de alcance</span>
		</div>

		<div class="flex flex-wrap gap-2">
			{#each EXTRA_PRESETS as preset (preset.value)}
				<Chip
					label={preset.label}
					hint={preset.hint}
					active={$formData.extraPercentage === preset.value}
					onclick={() => {
						showCustomMargin = false;
						formData.setField('extraPercentage', preset.value);
					}}
					colorScheme="primary"
				/>
			{/each}
			<Chip
				label="Otro"
				active={isCustomMargin || showCustomMargin}
				onclick={() => (showCustomMargin = true)}
				colorScheme="primary"
			/>
		</div>

		{#if showCustomMargin || isCustomMargin}
			<div class="mt-3">
				<Input
					id="extra"
					type="number"
					min="0"
					max="100"
					suffix="%"
					aria-label="Margen del proyecto personalizado"
					value={$formData.extraPercentage}
					oninput={(e) => {
						const v = parseInt((e.target as HTMLInputElement).value) || 0;
						formData.setField('extraPercentage', Math.min(100, Math.max(0, v)));
					}}
				/>
			</div>
		{/if}
	</div>

	<!-- Impuestos y retenciones (opcional) -->
	<details class="group rounded-xl border border-white/10 bg-[#14181a]/80">
		<summary
			class="flex cursor-pointer flex-col gap-1 p-4 transition-colors hover:text-white sm:flex-row sm:items-center sm:justify-between"
		>
			<span class="flex items-center gap-2 text-sm font-medium text-[#e0e3e5]">
				Impuestos y retenciones (opcional)
				<svg
					class="h-4 w-4 text-[#999077] transition-transform duration-200 group-open:rotate-180"
					viewBox="0 0 24 24"
					fill="none"
					stroke="currentColor"
					stroke-width="2"
				>
					<path d="M6 9l6 6 6-6" />
				</svg>
			</span>
			<span class="text-xs text-[#999077] group-open:hidden">{taxSummary}</span>
		</summary>

		<div class="space-y-5 border-t border-white/10 p-4">
			<!-- Retención -->
			<div>
				<div class="mb-3 flex items-center">
					<span id="retencion-label" class="text-sm font-medium text-[#e0e3e5]">
						¿Cuánto te retiene el cliente?
						<InfoTip
							text="La retención en la fuente es un anticipo del impuesto de renta que tu cliente te descuenta del pago y entrega a la DIAN en tu nombre. No es plata perdida: la descuentas en tu declaración anual."
						/>
					</span>
				</div>
				<div
					class="flex flex-col gap-1 rounded-lg border border-white/10 bg-[#191c1e] p-1"
					role="radiogroup"
					aria-labelledby="retencion-label"
				>
					{#each RETENCION_OPTIONS as option, i (option.id)}
						<button
							type="button"
							id="retencion-{option.id}"
							role="radio"
							aria-checked={$formData.retencionMetodo === option.id}
							tabindex={$formData.retencionMetodo === option.id ? 0 : -1}
							onclick={() => formData.setField('retencionMetodo', option.id)}
							onkeydown={(e) => handleRetencionKeydown(e, i)}
							class="rounded-lg px-3 py-2.5 text-left text-sm font-medium transition-all duration-150
								{$formData.retencionMetodo === option.id
								? 'bg-[#ffd200] text-[#3b2f00] shadow-sm'
								: 'text-[#999077] hover:text-white'}"
						>
							{option.label}
						</button>
					{/each}
				</div>
				<p class="mt-2 text-xs leading-relaxed text-[#999077]">
					{RETENCION_OPTIONS.find((o) => o.id === $formData.retencionMetodo)?.hint}
				</p>
			</div>

			<!-- ICA -->
			<div>
				<label for="ica" class="mb-2 block text-sm font-medium text-[#e0e3e5]">
					Impuesto municipal (ICA)
					<InfoTip
						text="El ICA es un impuesto que cobra tu municipio por la actividad económica. Algunos clientes (agentes de reteICA) te lo descuentan del pago. La tarifa se mide en 'por mil' (‰): 9,66‰ significa $9,66 por cada $1.000."
					/>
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
					Por defecto {LEGAL_2026.ica.tarifaPorMilDefault}‰ ({LEGAL_2026.ica.referenciaDefault}).
					Usa 0 si tu cliente no te descuenta ICA.
				</p>
			</div>

			<!-- IVA -->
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
					<span class="block text-sm font-medium text-[#e0e3e5]">
						Cobro IVA (facturo más de {formatCOP(umbralIvaPesos())} al año)
						<InfoTip
							text={`Si tus ingresos brutos del año llegan a ${LEGAL_2026.iva.topeNoResponsableUvt.toLocaleString('es-CO')} UVT, eres "responsable de IVA": debes sumar el ${toPercent(LEGAL_2026.iva.tarifaGeneral)}% a tu factura y declararlo a la DIAN.`}
						/>
					</span>
					<span class="block text-xs text-[#999077]">
						Se suma IVA del {toPercent(LEGAL_2026.iva.tarifaGeneral)}% a la cotización.
					</span>
				</span>
			</label>
		</div>
	</details>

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
