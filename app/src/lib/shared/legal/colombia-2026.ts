/**
 * Parámetros legales vigentes en Colombia para 2026.
 *
 * Única fuente de verdad para cifras que cambian por ley o decreto. Al iniciar un nuevo año
 * (salario mínimo, UVT) o cuando entre en vigencia una reforma, actualiza solo este archivo.
 *
 * Solo incluye normas vigentes. Los proyectos de ley en trámite (p. ej. la Ley de Rescate
 * Económico, PL 477/2026C – 328/2026S) no se aplican hasta que sean ley.
 */

export const SMMLV = 1_750_905;
export const UVT = 52_374;

export const LEGAL_2026 = {
	anio: 2026,
	ultimaRevision: '2026-12-09',
	smmlv: SMMLV,
	auxilioTransporte: 249_095,
	uvt: UVT,

	jornada: {
		horasSemanales: 42,
		vigenteDesde: '15 de julio de 2026',
		horasSemanalesAnterior: 44,
		vigenteHastaAnterior: '14 de julio de 2026',
		// Divisor legal para el valor de la hora ordinaria con jornada de 42 h (42 ÷ 6 × 30)
		divisorHoraOrdinaria: 210,
		ley: 'Ley 2101 de 2021 - Reducción progresiva de jornada'
	},

	retencion: {
		// Art. 392 ET y art. 1.2.4.3.1 del DUR 1625 de 2016
		honorariosPersonaNatural: 0.1,
		honorariosPersonaNaturalAlta: 0.11,
		umbralHonorariosAltaUvt: 3_300,
		// Art. 206 num. 10 ET: renta exenta del 25 % con tope anual de 790 UVT
		rentaExentaPorcentaje: 0.25,
		rentaExentaTopeAnualUvt: 790,
		// Art. 383 ET (tabla modificada por la Ley 2010 de 2019). Rangos en UVT mensuales.
		tablaArt383: [
			{ desde: 0, hasta: 95, tarifa: 0, base: 0 },
			{ desde: 95, hasta: 150, tarifa: 0.19, base: 0 },
			{ desde: 150, hasta: 360, tarifa: 0.28, base: 10 },
			{ desde: 360, hasta: 640, tarifa: 0.33, base: 69 },
			{ desde: 640, hasta: 945, tarifa: 0.35, base: 162 },
			{ desde: 945, hasta: 2_300, tarifa: 0.37, base: 268 },
			{ desde: 2_300, hasta: Infinity, tarifa: 0.39, base: 770 }
		]
	},

	ica: {
		// Bogotá, actividades de consultoría profesional (código 304): 9,66 por mil
		tarifaPorMilDefault: 9.66,
		referenciaDefault: 'Bogotá · consultoría profesional'
	},

	iva: {
		tarifaGeneral: 0.19,
		// Art. 437 par. 3 ET: tope de ingresos para no ser responsable de IVA
		topeNoResponsableUvt: 3_500
	},

	seguridadSocial: {
		// Ley 1753 de 2015 art. 135: IBC del independiente = 40 % del valor mensualizado
		ibcPorcentajeIngreso: 0.4,
		ibcMinimoSmmlv: 1,
		ibcMaximoSmmlv: 25,
		salud: 0.125,
		pension: 0.16,
		// Ley 797 de 2003 art. 8: Fondo de Solidaridad Pensional (rangos en SMMLV de IBC)
		fondoSolidaridad: [
			{ desde: 0, tarifa: 0 },
			{ desde: 4, tarifa: 0.01 },
			{ desde: 16, tarifa: 0.012 },
			{ desde: 17, tarifa: 0.014 },
			{ desde: 18, tarifa: 0.016 },
			{ desde: 19, tarifa: 0.018 }
		]
	},

	fuentes: [
		'Decreto del Gobierno Nacional que fija el salario mínimo y el auxilio de transporte 2026',
		'Resolución DIAN 000238 de 2025 (UVT 2026)',
		'Ley 2101 de 2021 (jornada de 42 horas desde el 15 de julio de 2026)',
		'Estatuto Tributario arts. 206, 383, 392 y 437; DUR 1625 de 2016 art. 1.2.4.3.1',
		'Ley 100 de 1993, Ley 797 de 2003, Ley 1753 de 2015 art. 135, Ley 1562 de 2012'
	]
} as const;

export const ibcMinimo = () => LEGAL_2026.smmlv * LEGAL_2026.seguridadSocial.ibcMinimoSmmlv;
export const ibcMaximo = () => LEGAL_2026.smmlv * LEGAL_2026.seguridadSocial.ibcMaximoSmmlv;

/** Limita un IBC al rango legal [1 SMMLV, 25 SMMLV]. */
export function clampIbc(ibc: number): number {
	return Math.min(Math.max(ibc, ibcMinimo()), ibcMaximo());
}

/** Tarifa del Fondo de Solidaridad Pensional según el IBC (más de 20 SMMLV paga el 2 %). */
export function tarifaFondoSolidaridad(ibc: number): number {
	const enSmmlv = ibc / LEGAL_2026.smmlv;
	if (enSmmlv > 20) return 0.02;
	const tramo = LEGAL_2026.seguridadSocial.fondoSolidaridad.findLast((t) => enSmmlv >= t.desde);
	return tramo?.tarifa ?? 0;
}

/** Impuesto mensual en pesos según la tabla del art. 383 ET para una base depurada en pesos. */
export function retencionTablaArt383(baseDepurada: number): number {
	const { uvt, retencion } = LEGAL_2026;
	const baseUvt = baseDepurada / uvt;
	const tramo = retencion.tablaArt383.find((t) => baseUvt > t.desde && baseUvt <= t.hasta);
	if (!tramo) return 0;
	return ((baseUvt - tramo.desde) * tramo.tarifa + tramo.base) * uvt;
}

/** Convierte una tarifa decimal a porcentaje sin errores de punto flotante (0.014 → 1.4). */
export const toPercent = (tarifa: number) => Math.round(tarifa * 10_000) / 100;

export const umbralIvaPesos = () => LEGAL_2026.iva.topeNoResponsableUvt * LEGAL_2026.uvt;
