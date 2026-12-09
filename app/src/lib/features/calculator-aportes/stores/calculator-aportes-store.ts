import { writable, derived } from 'svelte/store';
import type { AportesFormData, AportesBreakdown } from '../types';
import { socialSecurityData2026 } from '../data/social-security-data';
import { clampIbc, tarifaFondoSolidaridad, toPercent } from '$lib/shared/legal/colombia-2026';

const STORAGE_KEY = 'calculator-aportes-v2';

const initialState: AportesFormData = {
	inputMode: 'ingreso',
	rawMonto: '',
	selectedArlId: 0,
	esContratoPrestacion: false,
	includeCcf: false
};

function loadFromStorage(): AportesFormData {
	if (typeof sessionStorage === 'undefined') return initialState;
	try {
		const saved = sessionStorage.getItem(STORAGE_KEY);
		return saved ? { ...initialState, ...JSON.parse(saved) } : initialState;
	} catch {
		return initialState;
	}
}

function createFormStore() {
	const { subscribe, set, update } = writable<AportesFormData>(loadFromStorage());

	function persist(state: AportesFormData) {
		if (typeof sessionStorage !== 'undefined') {
			sessionStorage.setItem(STORAGE_KEY, JSON.stringify(state));
		}
		return state;
	}

	return {
		subscribe,
		setField: <K extends keyof AportesFormData>(field: K, value: AportesFormData[K]) => {
			update((s) => persist({ ...s, [field]: value }));
		},
		reset: () => {
			if (typeof sessionStorage !== 'undefined') sessionStorage.removeItem(STORAGE_KEY);
			set(initialState);
		}
	};
}

export const formData = createFormStore();

export const aportesBreakdown = derived(formData, ($f): AportesBreakdown => {
	const data = socialSecurityData2026;
	const monto = Math.max(0, Number($f.rawMonto.replace(/\D/g, '')) || 0);
	const hasInput = monto > 0;
	// Ley 1753 de 2015 art. 135: el IBC del independiente es el 40 % del ingreso mensual
	const ibc =
		$f.inputMode === 'ingreso' ? Math.round(monto * (data.ibcPorcentajeIngreso / 100)) : monto;
	// El IBC de todos los subsistemas está entre 1 y 25 SMMLV
	const effectiveIbc = hasInput ? clampIbc(ibc) : 0;

	const saludAmount = effectiveIbc * (data.salud.percentage / 100);
	const pensionAmount = effectiveIbc * (data.pension.percentage / 100);
	const fspRate = hasInput ? toPercent(tarifaFondoSolidaridad(effectiveIbc)) : 0;
	const fspAmount = effectiveIbc * (fspRate / 100);
	const arlClass = data.arl.find((c) => c.id === $f.selectedArlId);
	const arlRate = arlClass?.percentage ?? 0;
	const arlLabel = arlClass?.label ?? '';
	const arlAmount = effectiveIbc * (arlRate / 100);
	const ccfAmount = $f.includeCcf ? effectiveIbc * (data.ccf.percentage / 100) : 0;

	// Ley 1562 de 2012: en contratos de prestación de servicios el contratante paga la ARL
	// de riesgos IV y V; en los demás casos la paga el contratista.
	const arlPagaContratante = $f.esContratoPrestacion && (arlClass?.id ?? 0) >= 4;
	const contratanteAmount = arlPagaContratante ? arlAmount : 0;
	const totalPila = saludAmount + pensionAmount + fspAmount + arlAmount + ccfAmount;

	return {
		monto,
		ibc,
		hasInput,
		effectiveIbc,
		saludAmount,
		pensionAmount,
		fspRate,
		fspAmount,
		arlRate,
		arlLabel,
		arlAmount,
		arlPagaContratante,
		ccfAmount,
		independienteAmount: totalPila - contratanteAmount,
		contratanteAmount,
		totalPila,
		isBelowMin: hasInput && ibc < data.ibcMinimo,
		isAboveMax: hasInput && ibc > data.ibcMaximo
	};
});

export function resetCalculator() {
	formData.reset();
}
