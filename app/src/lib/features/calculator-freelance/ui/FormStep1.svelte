<script lang="ts">
	import { resolve } from '$app/paths';
	import {
		formData,
		activeStep,
		isStep1Valid,
		step1Missing
	} from '$lib/features/calculator-freelance/stores/calculator-store';
	import {
		EXPERIENCE_LEVELS,
		formatCOP,
		formatCOPInput,
		parseCOPInput
	} from '$lib/features/calculator-freelance/utils/calculation';
	import { Input, Chip, Button } from '$lib/shared/ui/components';
	import type { ExperienceLevel } from '$lib/features/calculator-freelance/types';

	interface Specialty {
		id: string;
		title: string;
		category: string;
		sector: string;
		services: string[];
		salaryAvg: number;
		freelanceRateAvg: number;
		freelanceRateUnit: string;
	}

	interface Props {
		specialties: Specialty[];
	}

	let { specialties }: Props = $props();

	let uniqueSpecialties = $derived(Array.from(new Map(specialties.map((s) => [s.id, s])).values()));

	let selectedSpecialty = $derived(uniqueSpecialties.find((s) => s.id === $formData.specialty));

	let availableServiceChips = $derived(Array.from(new Set(selectedSpecialty?.services ?? [])));

	let marketRef = $derived(
		$formData.experienceLevel
			? (EXPERIENCE_LEVELS.find((l) => l.id === $formData.experienceLevel)?.marketSalaryRef ?? 0)
			: 0
	);

	let suggestedSalary = $derived(marketRef > 0 ? marketRef : (selectedSpecialty?.salaryAvg ?? 0));

	let salaryDiff = $derived(
		marketRef > 0 && $formData.monthlySalary > 0 ? $formData.monthlySalary - marketRef : 0
	);

	// Aviso cuando el sueldo fue precargado con el promedio del mercado
	let salaryPrefilled = $state(false);

	function maybePrefillSalary() {
		if ($formData.monthlySalary > 0) return;
		const suggestion =
			marketRef > 0
				? marketRef
				: (uniqueSpecialties.find((s) => s.id === $formData.specialty)?.salaryAvg ?? 0);
		if (suggestion > 0) {
			formData.setField('monthlySalary', suggestion);
			salaryPrefilled = true;
		}
	}

	// Búsqueda de especialidad
	let searchQuery = $state('');
	let showDropdown = $state(false);
	let dropdownRef = $state<HTMLDivElement | null>(null);
	let inputRef = $state<HTMLInputElement | null>(null);
	let containerRef = $state<HTMLDivElement | null>(null);
	let activeIndex = $state(-1);

	$effect(() => {
		searchQuery = selectedSpecialty?.title ?? '';
	});

	let filteredList = $derived(() => {
		const q = searchQuery.trim().toLowerCase();
		if (!q) return uniqueSpecialties.slice(0, 20);
		return uniqueSpecialties.filter((s) => s.title.toLowerCase().includes(q)).slice(0, 8);
	});

	function clickOutside(node: HTMLElement) {
		function handleDocClick(e: MouseEvent) {
			if (!node.contains(e.target as Node)) {
				showDropdown = false;
				activeIndex = -1;
			}
		}
		document.addEventListener('mousedown', handleDocClick);
		return {
			destroy() {
				document.removeEventListener('mousedown', handleDocClick);
			}
		};
	}

	function selectSpecialty(id: string) {
		const spec = uniqueSpecialties.find((s) => s.id === id);
		if (!spec) return;
		searchQuery = spec.title;
		formData.setField('specialty', id);
		if (!spec.services.includes($formData.serviceType)) {
			formData.setField('serviceType', '');
		}
		maybePrefillSalary();
		showDropdown = false;
		activeIndex = -1;
	}

	function handleSearchInput(e: Event) {
		searchQuery = (e.target as HTMLInputElement).value;
		showDropdown = true;
		activeIndex = -1;
		if (selectedSpecialty && searchQuery.trim() !== selectedSpecialty.title) {
			formData.setField('specialty', null);
			formData.setField('serviceType', '');
		}
	}

	function handleSearchFocus() {
		showDropdown = true;
	}

	function handleSearchKeydown(e: KeyboardEvent) {
		const items = filteredList();

		if (e.key === 'ArrowDown') {
			e.preventDefault();
			if (!showDropdown || items.length === 0) {
				showDropdown = true;
			} else {
				activeIndex = activeIndex < 0 ? 0 : (activeIndex + 1) % items.length;
			}
			return;
		}

		if (e.key === 'ArrowUp') {
			e.preventDefault();
			if (!showDropdown || items.length === 0) {
				showDropdown = true;
			} else {
				activeIndex = activeIndex <= 0 ? items.length - 1 : activeIndex - 1;
			}
			return;
		}

		if (e.key === 'Enter') {
			e.preventDefault();
			if (showDropdown && activeIndex >= 0 && activeIndex < items.length) {
				selectSpecialty(items[activeIndex].id);
			} else if (!showDropdown && items.length > 0) {
				showDropdown = true;
				activeIndex = 0;
			}
			return;
		}

		if (e.key === 'Escape') {
			showDropdown = false;
			activeIndex = -1;
		}
	}

	// Nivel de experiencia: navegación con flechas (radiogroup)
	function handleLevelKeydown(e: KeyboardEvent, index: number) {
		if (
			e.key !== 'ArrowRight' &&
			e.key !== 'ArrowDown' &&
			e.key !== 'ArrowLeft' &&
			e.key !== 'ArrowUp'
		)
			return;
		e.preventDefault();
		const dir = e.key === 'ArrowRight' || e.key === 'ArrowDown' ? 1 : -1;
		const next = (index + dir + EXPERIENCE_LEVELS.length) % EXPERIENCE_LEVELS.length;
		const nextId = EXPERIENCE_LEVELS[next].id;
		formData.setField('experienceLevel', nextId as ExperienceLevel);
		maybePrefillSalary();
		const el = document.getElementById(`level-${nextId}`);
		el?.focus();
	}

	function selectLevel(id: ExperienceLevel) {
		formData.setField('experienceLevel', id);
		maybePrefillSalary();
	}

	function handleSalaryInput(e: Event) {
		const raw = parseCOPInput((e.target as HTMLInputElement).value);
		salaryPrefilled = false;
		formData.setField('monthlySalary', raw);
	}

	function handleContinue() {
		if ($isStep1Valid) activeStep.set(2);
	}
</script>

<div class="space-y-7">
	<div>
		<h2 class="font-[Montserrat] text-lg font-semibold text-white">Tu perfil profesional</h2>
		<p class="mt-1 text-sm text-[#e0e3e5]">Esta información define tu tarifa base por hora</p>
		<p class="mt-1 text-xs text-[#999077]">
			<span class="text-[#ffb4aa]">*</span> Campo obligatorio
		</p>
	</div>

	<!-- Especialidad -->
	<div class="relative" bind:this={containerRef} use:clickOutside>
		<label for="specialty-search" class="mb-2 block text-sm font-medium text-[#e0e3e5]">
			Especialidad <span class="text-xs font-normal text-[#999077]">(opcional)</span>
		</label>
		<input
			id="specialty-search"
			type="text"
			role="combobox"
			aria-expanded={showDropdown}
			aria-controls="specialty-listbox"
			aria-activedescendant={activeIndex >= 0 ? `specialty-option-${activeIndex}` : undefined}
			aria-autocomplete="list"
			bind:this={inputRef}
			value={searchQuery}
			oninput={handleSearchInput}
			onfocus={handleSearchFocus}
			onkeydown={handleSearchKeydown}
			placeholder="Escribe tu especialidad..."
			class="w-full rounded-lg border border-white/10 bg-[#191c1e] px-4 py-3 text-sm text-white placeholder-[#666f75] transition-colors outline-none focus:border-[#ffd200] focus:ring-1 focus:ring-[#ffd200]"
		/>
		{#if showDropdown && filteredList().length > 0}
			<div
				bind:this={dropdownRef}
				id="specialty-listbox"
				role="listbox"
				aria-label="Especialidades"
				class="absolute z-10 mt-1 max-h-60 w-full overflow-auto rounded-lg border border-white/10 bg-[#272a2c] shadow-lg"
			>
				{#each filteredList() as spec, i (spec.id)}
					{@const highlighted = i === activeIndex}
					<button
						type="button"
						role="option"
						id="specialty-option-{i}"
						aria-selected={highlighted}
						onmousedown={(e) => {
							e.preventDefault();
							selectSpecialty(spec.id);
						}}
						class="w-full px-4 py-2.5 text-left text-sm text-[#e0e3e5] transition-colors
							{highlighted ? 'bg-[#ffd200]/20 text-white' : 'hover:bg-[#323537]'}"
					>
						<span class="font-medium">{spec.title}</span>
						<span class="ml-2 text-xs text-[#999077]">{spec.category}</span>
					</button>
				{/each}
			</div>
		{/if}
		{#if selectedSpecialty}
			<div class="mt-2 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs">
				<span class="text-[#999077]">Referencia:</span>
				<span class="font-medium text-[#e0e3e5]">{formatCOP(selectedSpecialty.salaryAvg)}/mes</span>
				<span class="text-[#999077]">· Tarifa freelance:</span>
				<span class="font-medium text-[#ffd200]"
					>{formatCOP(
						selectedSpecialty.freelanceRateAvg
					)}/{selectedSpecialty.freelanceRateUnit}</span
				>
			</div>
		{/if}
	</div>

	<!-- Nivel de experiencia -->
	<div>
		<span id="level-label" class="mb-3 block text-sm font-medium text-[#e0e3e5]">
			Nivel de experiencia <span class="text-[#ffb4aa]">*</span>
		</span>
		<div class="grid grid-cols-2 gap-2" role="radiogroup" aria-labelledby="level-label">
			{#each EXPERIENCE_LEVELS as level, i (level.id)}
				{@const selected = $formData.experienceLevel === level.id}
				<button
					type="button"
					id="level-{level.id}"
					role="radio"
					aria-checked={selected}
					tabindex={selected || (!$formData.experienceLevel && i === 0) ? 0 : -1}
					onclick={() => selectLevel(level.id)}
					onkeydown={(e) => handleLevelKeydown(e, i)}
					class="group rounded-lg border p-3.5 text-left transition-all duration-150
						{selected
						? 'border-[#ffd200] bg-[#ffd200]/10 ring-1 ring-[#ffd200]'
						: 'border-white/10 bg-[#191c1e] hover:border-white/20 hover:bg-[#272a2c]'}"
				>
					<div class="flex items-start justify-between gap-2">
						<div class="min-w-0">
							<p class="text-sm leading-tight font-semibold text-white">{level.label}</p>
							<p class="mt-0.5 text-xs text-[#ffd200]">{level.years}</p>
							<p class="mt-1 text-xs leading-snug text-[#999077]">{level.description}</p>
						</div>
						<div class="mt-0.5 shrink-0">
							{#if selected}
								<span class="flex h-5 w-5 items-center justify-center rounded-full bg-[#ffd200]">
									<svg class="h-3 w-3 text-[#3b2f00]" viewBox="0 0 12 12" fill="currentColor">
										<path
											d="M10 3L5 8.5 2 5.5"
											stroke="currentColor"
											stroke-width="1.5"
											stroke-linecap="round"
											stroke-linejoin="round"
											fill="none"
										/>
									</svg>
								</span>
							{:else}
								<span
									class="flex h-5 w-5 items-center justify-center rounded-full border border-white/20 group-hover:border-white/40"
								></span>
							{/if}
						</div>
					</div>
				</button>
			{/each}
		</div>
	</div>

	<!-- Sueldo -->
	<div>
		<label for="salary" class="mb-2 block text-sm font-medium text-[#e0e3e5]">
			¿Cuánto ganarías como empleado al mes? <span class="text-[#ffb4aa]">*</span>
		</label>
		<Input
			id="salary"
			type="text"
			inputmode="numeric"
			placeholder="Ej: 5.000.000"
			prefix="$"
			suffix="COP/mes"
			aria-required="true"
			value={formatCOPInput($formData.monthlySalary)}
			oninput={handleSalaryInput}
		/>
		{#if salaryPrefilled && $formData.monthlySalary === suggestedSalary && suggestedSalary > 0}
			<p class="mt-2 text-xs text-[#ffd200]">Usamos el promedio del mercado, puedes cambiarlo.</p>
		{:else if suggestedSalary > 0 && $formData.monthlySalary !== suggestedSalary}
			<button
				type="button"
				onclick={() => {
					formData.setField('monthlySalary', suggestedSalary);
					salaryPrefilled = true;
				}}
				class="mt-2 rounded-lg border border-[#ffd200]/40 bg-[#ffd200]/10 px-3 py-1.5 text-xs font-medium text-[#ffd200] transition-colors hover:bg-[#ffd200]/20"
			>
				¿No lo sabes? Usar el promedio del mercado: {formatCOP(suggestedSalary)}
			</button>
		{/if}
		<div class="mt-2 flex items-center justify-between gap-2 text-xs">
			<div class="flex items-center gap-2">
				{#if marketRef > 0 && salaryDiff !== 0 && $formData.monthlySalary > 0}
					<span class="font-medium {salaryDiff >= 0 ? 'text-[#22C55E]' : 'text-[#ffd200]'}">
						{salaryDiff >= 0 ? '↑' : '↓'}
						{formatCOP(Math.abs(salaryDiff))} vs. mercado
					</span>
				{/if}
			</div>
			<a
				href={resolve('/consultar')}
				class="shrink-0 text-[#999077] underline decoration-dotted underline-offset-2 transition-colors hover:text-[#ffd200]"
			>
				Consultar salarios
			</a>
		</div>
	</div>

	<!-- Tipo de servicio -->
	<div>
		<label for="service" class="mb-2 block text-sm font-medium text-[#e0e3e5]">
			Tipo de servicio <span class="text-xs font-normal text-[#999077]"
				>(opcional · aparecerá en tu cotización)</span
			>
		</label>
		<div class="mb-3 flex flex-wrap gap-1.5">
			{#each availableServiceChips as chip (chip)}
				<Chip
					label={chip}
					active={$formData.serviceType === chip}
					onclick={() => formData.setField('serviceType', chip)}
				/>
			{/each}
		</div>
		<Input
			id="service"
			type="text"
			placeholder="O escribe el tuyo..."
			value={$formData.serviceType}
			oninput={(e) => formData.setField('serviceType', (e.target as HTMLInputElement).value)}
		/>
	</div>

	{#if !$isStep1Valid && $step1Missing.length > 0}
		<p class="text-sm text-[#999077]" aria-live="polite">
			Te falta: <span class="font-medium text-[#ffd200]">{$step1Missing.join(' y ')}</span>
		</p>
	{/if}

	<Button
		as="button"
		variant="primary"
		size="lg"
		class="w-full"
		onclick={handleContinue}
		disabled={!$isStep1Valid}
	>
		Continuar con el proyecto →
	</Button>
</div>
