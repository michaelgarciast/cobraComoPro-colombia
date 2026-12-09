<script lang="ts">
	import { formData, activeStep } from '$lib/features/calculator-freelance/stores/calculator-store';
	import { formatCOP } from '$lib/features/calculator-freelance/utils/calculation';
	import { Button, Card } from '$lib/shared/ui/components';
	import type {
		CalculationBreakdown,
		ExperienceLevelOption
	} from '$lib/features/calculator-freelance/types';

	let {
		currentStep,
		profileReady,
		level,
		result,
		copied,
		onCopy
	}: {
		currentStep: number;
		profileReady: boolean;
		level: ExperienceLevelOption | undefined;
		result: CalculationBreakdown | null;
		copied: boolean;
		onCopy: () => void;
	} = $props();
</script>

{#if profileReady}
	<section class="rounded-2xl border border-white/10 bg-[#14181a]/80 p-5 sm:p-6">
		<Card variant="outline" padding="sm">
			<div class="flex flex-wrap items-center gap-x-4 gap-y-1.5 text-sm">
				{#if $formData.monthlySalary > 0}
					<span class="text-[#999077]"
						>Sueldo: <span class="font-medium text-[#e0e3e5]"
							>{formatCOP($formData.monthlySalary)}</span
						></span
					>
				{/if}
				{#if level}
					<span class="text-[#999077]"
						>Nivel: <span class="font-medium text-[#ffd200]">{level.label}</span></span
					>
				{/if}
				{#if $formData.serviceType}
					<span class="text-[#999077]"
						>Servicio: <span class="font-medium text-[#e0e3e5]">{$formData.serviceType}</span></span
					>
				{/if}
				{#if currentStep !== 1}
					<button
						onclick={() => activeStep.set(1)}
						class="ml-auto text-sm text-[#999077] transition-colors hover:text-[#ffd200]"
					>
						Editar ↗
					</button>
				{/if}
			</div>
		</Card>

		{#if result}
			<div class="mt-4 flex justify-end">
				<Button
					as="button"
					variant="ghost"
					size="sm"
					class="border border-white/10"
					onclick={onCopy}
				>
					{#if copied}
						<svg
							class="h-3.5 w-3.5 text-[#22C55E]"
							viewBox="0 0 24 24"
							fill="none"
							stroke="currentColor"
							stroke-width="2.5"
						>
							<path d="M20 6L9 17l-5-5" />
						</svg>
						<span class="text-[#22C55E]">Copiado</span>
					{:else}
						<svg
							class="h-3.5 w-3.5"
							viewBox="0 0 24 24"
							fill="none"
							stroke="currentColor"
							stroke-width="2"
						>
							<rect x="9" y="9" width="13" height="13" rx="2" />
							<path d="M5 15H4a2 2 0 01-2-2V4a2 2 0 012-2h9a2 2 0 012 2v1" />
						</svg>
						Copiar resumen
					{/if}
				</Button>
			</div>
		{/if}
	</section>
{/if}
