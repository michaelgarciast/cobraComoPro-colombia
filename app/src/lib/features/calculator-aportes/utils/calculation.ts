import { socialSecurityData2026 } from '../data/social-security-data';
import type { AportesBreakdown, BreakdownRow } from '../types';

export function formatCOP(value: number): string {
	return new Intl.NumberFormat('es-CO', {
		style: 'currency',
		currency: 'COP',
		minimumFractionDigits: 0
	}).format(value);
}

export function parseCOPInput(value: string): number {
	return parseInt(value.replace(/\D/g, '')) || 0;
}

export function formatCOPInput(value: number): string {
	return value > 0 ? new Intl.NumberFormat('es-CO').format(value) : '';
}

export function displayValue(value: number, hasInput: boolean): string {
	return hasInput ? formatCOP(value) : '—';
}

export function computeBreakdownRows(
	breakdown: AportesBreakdown,
	includeCcf: boolean
): BreakdownRow[] {
	const data = socialSecurityData2026;
	const ibc = breakdown.effectiveIbc;
	const rows: BreakdownRow[] = [
		{
			concepto: 'Salud (EPS)',
			ibc,
			tarifa: `${data.salud.percentage}%`,
			valor: breakdown.saludAmount,
			paga: 'Independiente',
			color: 'text-rose-300'
		},
		{
			concepto: 'Pensión',
			ibc,
			tarifa: `${data.pension.percentage}%`,
			valor: breakdown.pensionAmount,
			paga: 'Independiente',
			color: 'text-sky-300'
		}
	];

	if (breakdown.fspAmount > 0) {
		rows.push({
			concepto: 'Fondo de Solidaridad Pensional',
			ibc,
			tarifa: `${breakdown.fspRate}%`,
			valor: breakdown.fspAmount,
			paga: 'Independiente',
			color: 'text-sky-200'
		});
	}

	if (breakdown.arlRate > 0) {
		rows.push({
			concepto: `ARL — ${breakdown.arlLabel}`,
			ibc,
			tarifa: `${breakdown.arlRate}%`,
			valor: breakdown.arlAmount,
			paga: breakdown.arlPagaContratante ? 'Contratante' : 'Independiente',
			color: 'text-amber-300'
		});
	}

	if (includeCcf) {
		rows.push({
			concepto: 'Caja de Compensación Familiar (CCF)',
			ibc,
			tarifa: `${data.ccf.percentage}%`,
			valor: breakdown.ccfAmount,
			paga: 'Independiente',
			color: 'text-emerald-300'
		});
	}

	return rows;
}
