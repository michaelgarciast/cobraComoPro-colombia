import type { SocialSecurityData } from '$lib/features/calculator-aportes/types';
import { LEGAL_2026, ibcMaximo, ibcMinimo, toPercent } from '$lib/shared/legal/colombia-2026';

const { seguridadSocial } = LEGAL_2026;

export const socialSecurityData2026: SocialSecurityData = {
	salud: {
		name: 'Salud (EPS)',
		percentage: toPercent(seguridadSocial.salud),
		description: 'Aporte al régimen contributivo de salud'
	},
	pension: {
		name: 'Pensión',
		percentage: toPercent(seguridadSocial.pension),
		description: 'Aporte al fondo de pensiones obligatorio'
	},
	// Decreto 1772 de 1994: tarifas mínimas por clase de riesgo
	arl: [
		{
			id: 1,
			label: 'Clase I — Oficina / Desarrollo',
			percentage: 0.522,
			examples: 'Desarrollo de software, diseño, consultoría'
		},
		{
			id: 2,
			label: 'Clase II — Comercio y servicios',
			percentage: 1.044,
			examples: 'Retail, logística menor, educación'
		},
		{
			id: 3,
			label: 'Clase III — Manufactura ligera',
			percentage: 2.436,
			examples: 'Ensamble, textiles, alimentos procesados'
		},
		{
			id: 4,
			label: 'Clase IV — Construcción y minería',
			percentage: 4.35,
			examples: 'Construcción, extracción minera menor'
		},
		{
			id: 5,
			label: 'Clase V — Explosivos y manejo de asbestos',
			percentage: 6.96,
			examples: 'Demolición, manejo de asbestos'
		}
	],
	ccf: {
		name: 'Caja de Compensación Familiar (CCF)',
		percentage: 2,
		description: 'Aporte a caja de compensación familiar',
		voluntary: true
	},
	ibcPorcentajeIngreso: toPercent(seguridadSocial.ibcPorcentajeIngreso),
	ibcMinimo: ibcMinimo(),
	ibcMaximo: ibcMaximo(),
	notaCCF:
		'Para independientes la caja de compensación es voluntaria y la paga el propio independiente (2% del IBC).',
	notaArl:
		'Con contrato de prestación de servicios mayor a un mes la ARL es obligatoria: la paga el contratista en riesgos I, II y III, y el contratante en riesgos IV y V (Ley 1562 de 2012).'
};
