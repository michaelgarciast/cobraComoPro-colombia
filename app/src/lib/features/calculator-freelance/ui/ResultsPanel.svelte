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
						label: 'Base/hora',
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
						label: 'Factor riesgo',
						hint: 'Colchón por imprevistos y meses sin proyectos',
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
			if (u === 'days') return `${v} día${v !== 1 ? 's' : ''} · ${totalHours} hrs`;
			return `${v} semana${v !== 1 ? 's' : ''} · ${totalHours} hrs`;
		})()
	);

	let copied = $state(false);
	let modalOpen = $state(false);
	let modalView = $state<'totales' | 'retenciones'>('totales');
	let quoteModalOpen = $state(false);
	let quote = createQuoteStore();
	let template = $derived(resolveQuoteTemplate($formData.specialty));

	function openModal(view: 'totales' | 'retenciones') {
		modalView = view;
		modalOpen = true;
	}

	function closeModal() {
		modalOpen = false;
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
		<ProfileSummary
			{currentStep}
			{profileReady}
			{level}
			{result}
			{formulaSteps}
			{copied}
			onCopy={handleCopy}
		/>

		{#if currentStep === 2}
			<ProjectSummary {projectReady} {result} {durationLabel} {totalHours} />

			{#if result}
				<section class="rounded-2xl border border-[#ffd200]/30 bg-[#ffd200]/5 p-5 sm:p-6">
					<p class="text-[11px] tracking-[0.2em] text-[#ffd200]/70 uppercase">
						Para recibir {formatCOP(result.netoRecibir)} netos, cobra
					</p>
					<p class="font-[Montserrat] text-3xl font-bold text-[#ffd200] sm:text-4xl">
						{formatCOP(result.totalSugerido)}
					</p>
					<dl class="mt-4 space-y-2 text-sm">
						<div class="flex justify-between">
							<dt class="text-[#e0e3e5]/70">Total del proyecto</dt>
							<dd class="font-medium text-white">{formatCOP(result.total)}</dd>
						</div>
						<div class="flex justify-between">
							<dt class="text-[#e0e3e5]/70">Retenciones del cliente (DIAN + ICA)</dt>
							<dd class="font-medium text-[#ffb4aa]">
								−{formatCOP(result.retenciones.totalRetenido)}
							</dd>
						</div>
						<div class="flex justify-between border-t border-white/10 pt-2">
							<dt class="font-medium text-white">Neto que recibes</dt>
							<dd class="font-bold text-[#22C55E]">{formatCOP(result.netoRecibir)}</dd>
						</div>
						{#if result.iva > 0}
							<div class="flex justify-between text-xs">
								<dt class="text-[#e0e3e5]/60">+ IVA 19% a facturar (lo declaras a la DIAN)</dt>
								<dd class="text-[#e0e3e5]/80">{formatCOP(result.iva)}</dd>
							</div>
						{/if}
					</dl>
				</section>

				<section class="rounded-2xl border border-white/10 bg-[#14181a]/80 p-5 sm:p-6">
					<div class="mb-4">
						<p class="text-[11px] tracking-[0.2em] text-[#999077]/60 uppercase">
							Totales y retenciones
						</p>
						<h3 class="font-[Montserrat] text-lg font-semibold text-white">
							Lo que cobras vs. lo que recibes
						</h3>
					</div>
					<div class="grid grid-cols-2 gap-3">
						<Button
							as="button"
							variant="outline"
							size="md"
							class="w-full"
							onclick={() => openModal('totales')}
						>
							Ver totales
						</Button>
						<Button
							as="button"
							variant="secondary"
							size="md"
							class="w-full"
							onclick={() => openModal('retenciones')}
						>
							Ver retenciones legales
						</Button>
					</div>
					<Button
						as="button"
						variant="primary"
						size="md"
						class="mt-3 w-full"
						onclick={() => (quoteModalOpen = true)}
					>
						Ver cotización formal
					</Button>
				</section>
			{/if}
		{/if}
	</div>

	<Button
		as="button"
		variant="ghost"
		size="md"
		class="mt-5 w-full border border-white/10"
		onclick={resetCalculator}
	>
		↺ Nueva cotización
	</Button>
</div>

<Modal
	open={modalOpen}
	onclose={closeModal}
	title={modalView === 'totales' ? 'Desglose de totales' : 'Retenciones legales'}
>
	{#if modalView === 'totales'}
		<div class="space-y-4">
			<div class="flex justify-between text-sm">
				<span class="text-[#e0e3e5]/70">Subtotal</span>
				<span class="font-medium text-white">{formatCOP(result?.subtotal ?? 0)}</span>
			</div>
			<div class="flex justify-between text-sm">
				<span class="text-[#e0e3e5]/70">Extra ({$formData.extraPercentage}%)</span>
				<span class="font-medium text-white">+{formatCOP(result?.extraAmount ?? 0)}</span>
			</div>
			<div class="flex justify-between border-t border-white/10 pt-3 text-base">
				<span class="font-medium text-[#ffd200]">Total a cobrar</span>
				<span class="font-bold text-[#ffd200]">{formatCOP(result?.total ?? 0)}</span>
			</div>
			{#if result && result.iva > 0}
				<div class="flex justify-between text-sm">
					<span class="text-[#e0e3e5]/70">IVA 19%</span>
					<span class="font-medium text-white">+{formatCOP(result.iva)}</span>
				</div>
				<div class="flex justify-between text-sm">
					<span class="text-[#e0e3e5]/70">Total factura con IVA</span>
					<span class="font-medium text-white">{formatCOP(result.totalConIva)}</span>
				</div>
			{/if}
			<div class="flex justify-between border-t border-white/10 pt-3 text-sm">
				<span class="text-[#ffb4aa]/80">Retenciones estimadas</span>
				<span class="font-medium text-[#ffb4aa]"
					>−{formatCOP(result?.retenciones.totalRetenido ?? 0)}</span
				>
			</div>
			<div class="flex justify-between text-base">
				<span class="font-medium text-white">Neto que recibes</span>
				<span class="font-bold text-white">{formatCOP(result?.netoRecibir ?? 0)}</span>
			</div>
			<div class="mt-2 rounded-xl border border-[#ffd200]/20 bg-[#ffd200]/5 p-3">
				<div class="flex justify-between text-sm">
					<span class="text-[#fff2d1]">Para no verte afectado, cobra</span>
					<span class="font-semibold text-[#ffd200]">{formatCOP(result?.totalSugerido ?? 0)}</span>
				</div>
			</div>
			<p class="pt-1 text-xs leading-relaxed text-white/60">
				El cliente retiene aproximadamente el {result?.retenciones.porcentajeTotal ?? 0}% del valor
				total (retención en la fuente + ICA). Si cobras este monto, después de las retenciones
				recibirás el neto que esperas. De lo contrario, el dinero retenido sale de tu bolsillo.
			</p>
		</div>
	{:else}
		<div class="space-y-4">
			<div class="flex justify-between text-sm">
				<span class="text-[#e0e3e5]/70">
					Retención en la fuente
					<span class="text-xs text-[#999077]/60">({result?.retenciones.detalleFuente})</span>
				</span>
				<span class="font-medium text-[#ffb4aa]"
					>−{formatCOP(result?.retenciones.retencionFuente ?? 0)}</span
				>
			</div>
			<div class="flex justify-between text-sm">
				<span class="text-[#e0e3e5]/70">
					ICA <span class="text-xs text-[#999077]/60">({result?.retenciones.icaPorMil}‰)</span>
				</span>
				<span class="font-medium text-[#ffb4aa]">−{formatCOP(result?.retenciones.ica ?? 0)}</span>
			</div>
			<div class="flex justify-between border-t border-white/10 pt-3 text-base">
				<span class="font-medium text-[#ffb4aa]">Total retenido</span>
				<span class="font-bold text-[#ffb4aa]"
					>−{formatCOP(result?.retenciones.totalRetenido ?? 0)}</span
				>
			</div>
			<div class="flex justify-between border-t border-white/10 pt-3 text-base">
				<span class="font-medium text-white">Tú recibes neto</span>
				<span class="font-bold text-white">{formatCOP(result?.netoRecibir ?? 0)}</span>
			</div>
			<p class="pt-1 text-xs leading-relaxed text-white/60">
				El cliente retiene estos valores y los paga a la DIAN y al municipio en tu nombre. Puedes
				descontarlos en tu declaración de renta anual. Valores 2026 con UVT de
				{formatCOP(LEGAL_2026.uvt)}.
				{#if result?.retenciones.metodo === 'tablaArt383'}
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
