<script lang="ts">
	import { QuotePreview } from '$lib/features/calculator-freelance';
	import { resolveQuoteTemplate } from '$lib/features/calculator-freelance/quote/data/quote-templates';
	import { createQuoteStore } from '$lib/features/calculator-freelance/quote/stores/quote-store';
	import {
		formData,
		calculationResult,
		resetCalculator,
		activeStep
	} from '$lib/features/calculator-freelance/stores/calculator-store';
	import {
		EXPERIENCE_LEVELS,
		FREELANCE_FACTOR,
		MONTHLY_HOURS,
		RISK_FACTOR,
		formatCOP,
		toTotalHours
	} from '$lib/features/calculator-freelance/utils/calculation';
	import { Button, Modal } from '$lib/shared/ui/components';
	import { LEGAL_2026 } from '$lib/shared/legal/colombia-2026';
	import ProfileSummary from './ProfileSummary.svelte';
	import ProjectSummary from './ProjectSummary.svelte';
	import { copyResult } from './copyResult';

	let result = $derived($calculationResult);
	let level = $derived(EXPERIENCE_LEVELS.find((l) => l.id === $formData.experienceLevel));
	let currentStep = $derived($activeStep);

	let profileReady = $derived(
		$formData.monthlySalary > 0 ||
			!!$formData.experienceLevel ||
			!!$formData.specialty ||
			$formData.serviceType.trim().length > 0
	);
	let projectReady = $derived($formData.durationValue > 0);

	let totalHours = $derived(toTotalHours($formData.durationValue, $formData.durationUnit));

	let formulaSteps = $derived(
		result
			? [
					{
						op: `÷ ${MONTHLY_HOURS}`,
						label: 'Base por hora',
						hint: 'Horas trabajadas en un mes con la jornada legal de 42 h',
						value: result.hourlyBase
					},
					{
						op: `× ${FREELANCE_FACTOR}`,
						label: 'Factor freelance',
						hint: 'Cubre prestaciones y aportes que como empleado no pagas',
						value: result.withFreelanceFactor
					},
					{
						op: `× ${level?.multiplier ?? '—'}`,
						label: 'Nivel elegido',
						hint: 'Ajuste por tu experiencia',
						value: result.withExperienceFactor
					},
					{
						op: `× ${RISK_FACTOR}`,
						label: 'Meses sin proyectos',
						hint: 'Colchón para los meses en que no tienes clientes',
						value: result.withRiskFactor
					}
				]
			: []
	);

	let durationLabel = $derived(
		(() => {
			const v = $formData.durationValue;
			const u = $formData.durationUnit;
			if (!projectReady) return '';
			if (u === 'hours') return `${v} hora${v !== 1 ? 's' : ''}`;
			if (u === 'days') return `${v} día${v !== 1 ? 's' : ''} · ${totalHours} horas`;
			return `${v} semana${v !== 1 ? 's' : ''} · ${totalHours} horas`;
		})()
	);

	let copied = $state(false);
	let breakdownOpen = $state(false);
	let quoteModalOpen = $state(false);
	let quote = createQuoteStore();
	let template = $derived(resolveQuoteTemplate($formData.specialty));

	// Confirmación de "Nueva cotización": primer clic arma, segundo confirma
	let resetArmed = $state(false);
	let resetTimer: ReturnType<typeof setTimeout> | null = null;

	function handleReset() {
		if (!resetArmed) {
			resetArmed = true;
			resetTimer = setTimeout(() => (resetArmed = false), 5000);
			return;
		}
		if (resetTimer) clearTimeout(resetTimer);
		resetArmed = false;
		resetCalculator();
	}

	function handlePrint() {
		const quotePaper = document.querySelector('.quote-paper');
		if (!quotePaper) return;

		const iframe = document.createElement('iframe');
		iframe.style.position = 'fixed';
		iframe.style.right = '0';
		iframe.style.bottom = '0';
		iframe.style.width = '0';
		iframe.style.height = '0';
		iframe.style.border = '0';
		document.body.appendChild(iframe);

		const doc = iframe.contentWindow!.document;
		doc.open();

		let stylesHtml = '';
		for (const link of document.querySelectorAll('link[rel="stylesheet"]')) {
			stylesHtml += link.outerHTML;
		}
		for (const style of document.querySelectorAll('style')) {
			stylesHtml += style.outerHTML;
		}

		doc.write(`
			<html>
				<head>
					${stylesHtml}
					<style>
						body { margin: 0; padding: 0; background: white !important; }
					</style>
				</head>
				<body>
					${quotePaper.outerHTML}
				</body>
			</html>
		`);
		doc.close();

		setTimeout(() => {
			iframe.contentWindow!.focus();
			iframe.contentWindow!.print();
			setTimeout(() => {
				document.body.removeChild(iframe);
			}, 1000);
		}, 300);
	}

	async function handleCopy() {
		if (!result) return;
		await copyResult({
			result,
			level,
			serviceType: $formData.serviceType,
			extraPercentage: $formData.extraPercentage,
			durationLabel
		});
		copied = true;
		setTimeout(() => (copied = false), 2000);
	}
</script>

<div class="flex h-full flex-col">
	<div class="flex-1 space-y-5">
		<!-- Hero: un solo número protagonista -->
		<section
			aria-live="polite"
			class="rounded-2xl border border-[#ffd200]/30 bg-[#ffd200]/5 p-5 sm:p-6"
		>
			{#if currentStep === 2 && result}
				<p class="text-sm font-medium text-[#e0e3e5]">Lo que debes cobrar</p>
				<p class="font-[Montserrat] text-4xl font-bold break-words text-[#ffd200] sm:text-5xl">
					Cobra {formatCOP(result.totalSugerido)}
				</p>
				<p class="mt-2 text-sm text-[#e0e3e5]">
					Después de retenciones recibirás <strong class="text-[#22C55E]"
						>{formatCOP(result.netoRecibir)}</strong
					>
				</p>
			{:else if result}
				<p class="text-sm font-medium text-[#e0e3e5]">Tu hora vale</p>
				<p class="font-[Montserrat] text-4xl font-bold break-words text-[#ffd200] sm:text-5xl">
					{formatCOP(result.hourlyRate)}
				</p>
				<p class="mt-2 text-sm text-[#e0e3e5]">
					COP por hora según tu perfil. Define el proyecto para saber cuánto cobrar en total.
				</p>
			{:else}
				<p class="text-sm font-medium text-[#e0e3e5]">Tu tarifa aparecerá aquí</p>
				<p class="mt-2 text-sm text-[#999077]">
					Completa tu nivel de experiencia y sueldo para ver cuánto vale tu hora.
				</p>
			{/if}
		</section>

		<ProfileSummary {currentStep} {profileReady} {level} {result} {copied} onCopy={handleCopy} />

		{#if result}
			<details class="group rounded-2xl border border-white/10 bg-[#14181a]/80">
				<summary
					class="flex cursor-pointer items-center justify-between p-5 text-sm font-medium text-[#e0e3e5] transition-colors hover:text-white sm:px-6"
				>
					¿Cómo lo calculamos?
					<svg
						class="h-4 w-4 text-[#999077] transition-transform duration-200 group-open:rotate-180"
						viewBox="0 0 24 24"
						fill="none"
						stroke="currentColor"
						stroke-width="2"
					>
						<path d="M6 9l6 6 6-6" />
					</svg>
				</summary>
				<div class="grid gap-3 px-5 pb-5 sm:grid-cols-2 sm:px-6">
					{#each formulaSteps as step, i (i)}
						<div
							class="flex items-center justify-between rounded-xl border border-[#ffd200]/10 bg-[#201f16]/60 p-3"
						>
							<div>
								<p class="font-mono text-xs text-[#ffd200]">{step.op}</p>
								<p class="text-xs text-[#b7aa7a]">{step.label}</p>
								<p class="text-xs leading-snug text-[#999077]">{step.hint}</p>
							</div>
							<span class="text-sm font-semibold text-[#fff2d1]">{formatCOP(step.value)}</span>
						</div>
					{/each}
					<p class="text-xs leading-relaxed text-[#999077] sm:col-span-2">
						Fórmula: sueldo ÷ {MONTHLY_HOURS} horas (jornada legal) × {FREELANCE_FACTOR} × nivel × {RISK_FACTOR}
						= tarifa por hora. Valores 2026, revisados el {LEGAL_2026.ultimaRevision}.
					</p>
				</div>
			</details>
		{/if}

		{#if currentStep === 2}
			<ProjectSummary {projectReady} {result} {durationLabel} />

			{#if result}
				<section class="rounded-2xl border border-white/10 bg-[#14181a]/80 p-5 sm:p-6">
					<div class="grid grid-cols-1 gap-3 sm:grid-cols-2">
						<Button
							as="button"
							variant="outline"
							size="md"
							class="w-full"
							onclick={() => (breakdownOpen = true)}
						>
							Ver desglose
						</Button>
						<Button
							as="button"
							variant="primary"
							size="md"
							class="w-full"
							onclick={() => (quoteModalOpen = true)}
						>
							Ver cotización formal
						</Button>
					</div>
				</section>
			{/if}
		{/if}
	</div>

	<Button
		as="button"
		variant="ghost"
		size="md"
		class="mt-5 w-full border {resetArmed
			? 'border-[#ffb4aa]/50 text-[#ffb4aa]'
			: 'border-white/10'}"
		onclick={handleReset}
	>
		{#if resetArmed}
			¿Borrar todos los datos? Toca de nuevo para confirmar
		{:else}
			↺ Nueva cotización
		{/if}
	</Button>
</div>

<Modal open={breakdownOpen} onclose={() => (breakdownOpen = false)} title="Desglose">
	{#if result}
		<div class="space-y-6">
			<!-- Sección: totales -->
			<div class="space-y-4">
				<h4 class="text-sm font-semibold tracking-wide text-white uppercase">Totales</h4>
				<div class="flex justify-between text-sm">
					<span class="text-[#e0e3e5]">Subtotal</span>
					<span class="font-medium text-white">{formatCOP(result.subtotal)}</span>
				</div>
				<div class="flex justify-between text-sm">
					<span class="text-[#e0e3e5]">Margen del proyecto ({$formData.extraPercentage}%)</span>
					<span class="font-medium text-white">+{formatCOP(result.extraAmount)}</span>
				</div>
				<div class="flex justify-between border-t border-white/10 pt-3 text-base">
					<span class="font-medium text-white">Valor del trabajo (antes de retenciones)</span>
					<span class="font-bold text-white">{formatCOP(result.total)}</span>
				</div>
				{#if result.iva > 0}
					<div class="flex justify-between text-sm">
						<span class="text-[#e0e3e5]">IVA 19%</span>
						<span class="font-medium text-white">+{formatCOP(result.iva)}</span>
					</div>
					<div class="flex justify-between text-sm">
						<span class="text-[#e0e3e5]">Total factura con IVA</span>
						<span class="font-medium text-white">{formatCOP(result.totalConIva)}</span>
					</div>
				{/if}
			</div>

			<!-- Sección: retenciones -->
			<div class="space-y-4">
				<h4 class="text-sm font-semibold tracking-wide text-white uppercase">
					Retenciones legales
				</h4>
				<div class="flex justify-between text-sm">
					<span class="text-[#e0e3e5]">
						Retención en la fuente
						<span class="text-xs text-[#999077]">({result.retenciones.detalleFuente})</span>
					</span>
					<span class="font-medium text-[#ffb4aa]"
						>−{formatCOP(result.retenciones.retencionFuente)}</span
					>
				</div>
				<div class="flex justify-between text-sm">
					<span class="text-[#e0e3e5]">
						ICA <span class="text-xs text-[#999077]">({result.retenciones.icaPorMil}‰)</span>
					</span>
					<span class="font-medium text-[#ffb4aa]">−{formatCOP(result.retenciones.ica)}</span>
				</div>
				<div class="flex justify-between border-t border-white/10 pt-3 text-sm">
					<span class="text-[#ffb4aa]"
						>Retenciones estimadas ({result.retenciones.porcentajeTotal}%)</span
					>
					<span class="font-medium text-[#ffb4aa]"
						>−{formatCOP(result.retenciones.totalRetenido)}</span
					>
				</div>
				<div class="flex justify-between text-base">
					<span class="font-medium text-white">Lo que recibes</span>
					<span class="font-bold text-[#22C55E]">{formatCOP(result.netoRecibir)}</span>
				</div>
				<div class="rounded-xl border border-[#ffd200]/20 bg-[#ffd200]/5 p-3">
					<div class="flex justify-between text-sm">
						<span class="text-[#fff2d1]">Lo que debes cobrar</span>
						<span class="font-semibold text-[#ffd200]">{formatCOP(result.totalSugerido)}</span>
					</div>
				</div>
			</div>

			<p class="text-xs leading-relaxed text-[#999077]">
				El cliente retiene estos valores y los paga a la DIAN y al municipio en tu nombre. Puedes
				descontarlos en tu declaración de renta anual. Si cobras el valor sugerido, después de las
				retenciones recibirás el neto que esperas; de lo contrario, el dinero retenido sale de tu
				bolsillo. Valores 2026 con UVT de {formatCOP(LEGAL_2026.uvt)}.
				{#if result.retenciones.metodo === 'tablaArt383'}
					Con la tabla del art. 383 se mensualiza el contrato, se restan tus aportes obligatorios a
					salud y pensión (IBC = 40%) y el 25% de renta exenta.
				{/if}
			</p>
		</div>
	{/if}
</Modal>

<Modal
	open={quoteModalOpen}
	onclose={() => (quoteModalOpen = false)}
	title="Cotización formal"
	className="max-w-5xl"
>
	{#if result}
		<QuotePreview {quote} {result} form={$formData} {template} />

		<div class="mt-6 flex flex-col-reverse gap-3 sm:flex-row sm:justify-end print:hidden">
			<Button
				as="button"
				variant="ghost"
				size="md"
				class="border border-white/10"
				onclick={() => (quoteModalOpen = false)}
			>
				Editar datos
			</Button>
			<Button as="button" variant="primary" size="md" onclick={handlePrint}>
				Descargar / Imprimir
			</Button>
		</div>
	{/if}
</Modal>
