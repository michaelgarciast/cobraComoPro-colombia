import type { LaborData2026 } from '$lib/features/home/types';
import { LEGAL_2026 } from '$lib/shared/legal/colombia-2026';

const { smmlv, auxilioTransporte, jornada } = LEGAL_2026;

export const laborData2026: LaborData2026 = {
	salarioMinimo: {
		mensual: smmlv,
		diario: Math.round(smmlv / 30),
		hora: Math.round(smmlv / jornada.divisorHoraOrdinaria),
		incremento: '23%'
	},
	auxilioTransporte: {
		mensual: auxilioTransporte,
		diario: Math.round(auxilioTransporte / 30),
		salarioVital: 2_000_000,
		incremento: '24.5%'
	},
	jornadaLaboral: {
		anterior: {
			horasSemanales: jornada.horasSemanalesAnterior,
			vigenteHasta: jornada.vigenteHastaAnterior
		},
		vigente: {
			horasSemanales: jornada.horasSemanales,
			vigenteDesde: jornada.vigenteDesde
		},
		ley: jornada.ley
	},
	sectores: [
		{
			nombre: 'Primario',
			descripcion: 'Agricultura, ganadería, pesca y silvicultura',
			porcentajePibAprox: '7%'
		},
		{
			nombre: 'Secundario',
			descripcion: 'Industria manufacturera, construcción y minería',
			porcentajePibAprox: '22%'
		},
		{
			nombre: 'Terciario',
			descripcion: 'Comercio, transporte, turismo y servicios básicos',
			porcentajePibAprox: '40%'
		},
		{
			nombre: 'Cuaternario',
			descripcion: 'Tecnología, educación, investigación y finanzas',
			porcentajePibAprox: '24%'
		},
		{
			nombre: 'Quinario',
			descripcion: 'Alta dirección, gobierno y servicios de alto nivel',
			porcentajePibAprox: '7%'
		}
	]
};
