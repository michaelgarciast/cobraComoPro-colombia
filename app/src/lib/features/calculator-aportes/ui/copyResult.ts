import type { AportesBreakdown } from '$lib/features/calculator-aportes/types';

function formatCOP(value: number): string {
	return new Intl.NumberFormat('es-CO', {
		style: 'currency',
		currency: 'COP',
		minimumFractionDigits: 0
	}).format(value);
}

interface CopyParams {
	breakdown: AportesBreakdown;
	includeCcf: boolean;
	esContratoPrestacion: boolean;
}

export async function copyResult({
	breakdown,
	includeCcf,
	esContratoPrestacion
}: CopyParams): Promise<void> {
	const b = breakdown;
	const lines: string[] = [
		'🧮 COTIZACIÓN DE APORTES — CobraComoPro',
		'',
		`📌 IBC calculado: ${formatCOP(b.ibc)}`,
		`📌 IBC usado: ${formatCOP(b.effectiveIbc)}`,
		`📌 ARL: ${b.arlLabel || 'No incluida'} (${b.arlRate}%)`,
		`📌 Modo: ${esContratoPrestacion ? 'Contrato de prestación de servicios' : 'Independiente'}`,
		`📌 CCF: ${includeCcf ? 'Incluido (2%)' : 'No incluido'}`,
		'',
		'📊 DISTRIBUCIÓN DE APORTES:',
		`  • Salud (EPS): ${formatCOP(b.saludAmount)}`,
		`  • Pensión: ${formatCOP(b.pensionAmount)}`
	];

	if (b.fspAmount > 0) {
		lines.push(`  • Fondo de Solidaridad Pensional (${b.fspRate}%): ${formatCOP(b.fspAmount)}`);
	}
	lines.push(`  • ARL: ${formatCOP(b.arlAmount)}`);
	if (includeCcf) lines.push(`  • CCF: ${formatCOP(b.ccfAmount)}`);

	lines.push('');

	if (esContratoPrestacion) {
		lines.push(`👤 Paga el independiente: ${formatCOP(b.independienteAmount)}`);
		lines.push(`🏢 Paga el contratante: ${formatCOP(b.contratanteAmount)}`);
	}
	lines.push(`💰 Total planilla PILA: ${formatCOP(b.totalPila)}`);

	lines.push('');
	lines.push('Calculado con tarifas oficiales Colombia 2026 · cobracomopro.com');

	await navigator.clipboard.writeText(lines.join('\n'));
}
