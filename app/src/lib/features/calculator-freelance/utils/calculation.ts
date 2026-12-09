import type {
	CalculatorFormData,
	CalculationBreakdown,
	DurationUnit,
	ExperienceLevelOption,
	Retenciones
} from '../types';
import {
	LEGAL_2026,
	clampIbc,
	retencionTablaArt383,
	tarifaFondoSolidaridad
} from '$lib/shared/legal/colombia-2026';

export const EXPERIENCE_LEVELS: ExperienceLevelOption[] = [
	{
		id: 'junior',
		label: 'Junior',
		years: '0 – 2 años',
		description: 'Conocimientos básicos, requiere guía',
		multiplier: 1.2,
		marketSalaryRef: 2_500_000
	},
	{
		id: 'semi-senior',
		label: 'Semi-senior',
		years: '2 – 4 años',
		description: 'Trabaja con autonomía en tareas definidas',
		multiplier: 1.5,
		marketSalaryRef: 4_500_000
	},
	{
		id: 'senior',
		label: 'Senior',
		years: '5 – 8 años',
		description: 'Lidera proyectos y toma decisiones técnicas',
		multiplier: 1.8,
		marketSalaryRef: 7_500_000
	},
	{
		id: 'expert',
		label: 'Experto',
		years: '8+ años',
		description: 'Referente, consultor estratégico o especialista',
		multiplier: 2.2,
		marketSalaryRef: 12_000_000
	}
];

// Jornada legal vigente (Ley 2101 de 2021): horas efectivas trabajadas al mes = 42 h × 52 sem ÷ 12
export const HOURS_PER_WEEK = LEGAL_2026.jornada.horasSemanales;
export const HOURS_PER_DAY = 8;
export const MONTHLY_HOURS = Math.round((HOURS_PER_WEEK * 52) / 12);

// Factor freelance (cubre prestaciones, vacaciones, imprevistos)
export const FREELANCE_FACTOR = 1.7;

// Factor de riesgo / overhead
export const RISK_FACTOR = 1.2;

export function toTotalHours(value: number, unit: DurationUnit): number {
	if (unit === 'hours') return value;
	if (unit === 'days') return value * HOURS_PER_DAY;
	return value * HOURS_PER_WEEK;
}

type TaxOptions = Pick<CalculatorFormData, 'retencionMetodo' | 'icaPorMil'>;

/**
 * Retención en la fuente por honorarios de persona natural:
 *  - Tarifa fija (art. 392 ET, art. 1.2.4.3.1 DUR 1625/2016): 10 %, u 11 % si el contrato supera
 *    3.300 UVT en el año.
 *  - Tabla art. 383 ET (par. 2, Ley 2277 de 2022): pagos mensualizados. Al valor mensual se le restan
 *    los aportes obligatorios a salud y pensión (IBC = 40 %) y la renta exenta del 25 %
 *    (tope 790 UVT/año); la base se ubica en la tabla.
 * ICA: tarifa por mil del municipio; solo aplica si el cliente es agente de reteICA.
 */
function calcularRetenciones(total: number, totalHours: number, opts: TaxOptions): Retenciones {
	const { retencion, uvt, seguridadSocial } = LEGAL_2026;
	let retencionFuente: number;
	let detalleFuente: string;
	let meses = 1;

	if (opts.retencionMetodo === 'tablaArt383') {
		meses = Math.max(1, Math.ceil(totalHours / MONTHLY_HOURS));
		const mensual = total / meses;
		const ibc = clampIbc(mensual * seguridadSocial.ibcPorcentajeIngreso);
		const aportes =
			ibc * (seguridadSocial.salud + seguridadSocial.pension + tarifaFondoSolidaridad(ibc));
		const baseNeta = Math.max(0, mensual - aportes);
		const exenta = Math.min(
			baseNeta * retencion.rentaExentaPorcentaje,
			(retencion.rentaExentaTopeAnualUvt / 12) * uvt
		);
		retencionFuente = Math.round(retencionTablaArt383(baseNeta - exenta) * meses);
		detalleFuente = `Tabla art. 383 ET · ${meses} ${meses === 1 ? 'mes' : 'meses'}`;
	} else {
		const tarifa =
			total > retencion.umbralHonorariosAltaUvt * uvt
				? retencion.honorariosPersonaNaturalAlta
				: retencion.honorariosPersonaNatural;
		retencionFuente = Math.round(total * tarifa);
		detalleFuente = `${Math.round(tarifa * 100)}% · Art. 392 ET`;
	}

	const ica = Math.round(total * (opts.icaPorMil / 1000));
	const totalRetenido = retencionFuente + ica;
	const pct = (value: number) => (total > 0 ? parseFloat(((value / total) * 100).toFixed(2)) : 0);
	return {
		metodo: opts.retencionMetodo,
		retencionFuente,
		tarifaFuente: pct(retencionFuente),
		detalleFuente,
		meses,
		ica,
		icaPorMil: opts.icaPorMil,
		totalRetenido,
		porcentajeTotal: pct(totalRetenido)
	};
}

/**
 * Fórmula tarifa/hora:
 *   sueldo / horas mensuales × 1.7 × experienceMultiplier × 1.2
 */
export function calcularTarifa(data: CalculatorFormData): CalculationBreakdown | null {
	if (!data.monthlySalary || data.monthlySalary <= 0 || !data.experienceLevel) return null;

	const level = EXPERIENCE_LEVELS.find((l) => l.id === data.experienceLevel);
	if (!level) return null;

	const hourlyBase = data.monthlySalary / MONTHLY_HOURS;
	const withFreelanceFactor = hourlyBase * FREELANCE_FACTOR;
	const withExperienceFactor = withFreelanceFactor * level.multiplier;
	const withRiskFactor = withExperienceFactor * RISK_FACTOR;
	const hourlyRate = Math.round(withRiskFactor);

	const totalHours = toTotalHours(data.durationValue, data.durationUnit);

	const subtotal = Math.round(hourlyRate * totalHours);
	const extraAmount = Math.round(subtotal * (data.extraPercentage / 100));
	const total = subtotal + extraAmount;

	// IVA: no hace parte de la base de retención en la fuente ni del ingreso del prestador
	const iva = data.responsableIva ? Math.round(total * LEGAL_2026.iva.tarifaGeneral) : 0;

	// Retenciones sobre el total a cobrar
	const retenciones = calcularRetenciones(total, totalHours, data);
	const netoRecibir = total - retenciones.totalRetenido;

	// Cuánto cobrar para que, después de retenciones, quede el `total` original como neto.
	// La tabla del art. 383 no es lineal, así que se resuelve por aproximaciones sucesivas.
	let totalSugerido = total;
	for (let i = 0; i < 20; i++) {
		const next = total + calcularRetenciones(totalSugerido, totalHours, data).totalRetenido;
		if (Math.abs(next - totalSugerido) < 1) break;
		totalSugerido = next;
	}
	totalSugerido = Math.round(totalSugerido);
	const diferenciaSugerida = totalSugerido - total;

	return {
		monthlySalary: data.monthlySalary,
		hourlyBase: Math.round(hourlyBase),
		withFreelanceFactor: Math.round(withFreelanceFactor),
		withExperienceFactor: Math.round(withExperienceFactor),
		withRiskFactor: Math.round(withRiskFactor),
		hourlyRate,
		totalHours,
		subtotal,
		extraAmount,
		total,
		iva,
		totalConIva: total + iva,
		retenciones,
		netoRecibir,
		totalSugerido,
		diferenciaSugerida
	};
}

export function formatCOP(amount: number): string {
	return new Intl.NumberFormat('es-CO', {
		style: 'currency',
		currency: 'COP',
		minimumFractionDigits: 0,
		maximumFractionDigits: 0
	}).format(amount);
}

export function parseCOPInput(value: string): number {
	return parseInt(value.replace(/\D/g, '')) || 0;
}

export function formatCOPInput(value: number): string {
	return value > 0 ? new Intl.NumberFormat('es-CO').format(value) : '';
}
