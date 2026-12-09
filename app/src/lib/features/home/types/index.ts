export interface HeroStat {
	label: string;
	value: string;
}

export interface Offering {
	title: string;
	description: string;
	badge: string;
	icon: string;
	variant: 'amber' | 'emerald' | 'sky' | 'rose';
	href: '/calculadora-freelance' | '/consultar' | '/cotizar-aportes';
	linkLabel: string;
}

export interface ProposalFeature {
	text: string;
	color: 'yellow' | 'sky' | 'rose';
}

export interface SectorLaboral {
	nombre: string;
	descripcion: string;
	porcentajePibAprox: string;
}

export interface LaborData2026 {
	salarioMinimo: {
		mensual: number;
		diario: number;
		hora: number;
		incremento: string;
	};
	auxilioTransporte: {
		mensual: number;
		diario: number;
		salarioVital: number;
		incremento: string;
	};
	jornadaLaboral: {
		anterior: {
			horasSemanales: number;
			vigenteHasta: string;
		};
		vigente: {
			horasSemanales: number;
			vigenteDesde: string;
		};
		ley: string;
	};
	sectores: SectorLaboral[];
}
