export interface ArlClass {
	id: number;
	label: string;
	percentage: number;
	examples: string;
}

export interface SocialSecurityRate {
	name: string;
	percentage: number;
	description: string;
}

export interface CcfRate {
	name: string;
	percentage: number;
	description: string;
	voluntary: boolean;
}

export interface SocialSecurityData {
	salud: SocialSecurityRate;
	pension: SocialSecurityRate;
	arl: ArlClass[];
	ccf: CcfRate;
	ibcPorcentajeIngreso: number;
	ibcMinimo: number;
	ibcMaximo: number;
	notaCCF: string;
	notaArl: string;
}

export type AportesInputMode = 'ingreso' | 'ibc';

export interface AportesFormData {
	inputMode: AportesInputMode;
	rawMonto: string;
	selectedArlId: number;
	esContratoPrestacion: boolean;
	includeCcf: boolean;
}

export interface AportesBreakdown {
	monto: number;
	ibc: number; // IBC antes de aplicar mínimo y máximo
	hasInput: boolean;
	effectiveIbc: number; // IBC usado para todos los subsistemas
	saludAmount: number;
	pensionAmount: number;
	fspRate: number; // Fondo de Solidaridad Pensional (%)
	fspAmount: number;
	arlRate: number;
	arlLabel: string;
	arlAmount: number;
	arlPagaContratante: boolean;
	ccfAmount: number;
	independienteAmount: number;
	contratanteAmount: number;
	totalPila: number;
	isBelowMin: boolean;
	isAboveMax: boolean;
}

export interface BreakdownRow {
	concepto: string;
	ibc: number;
	tarifa: string;
	valor: number;
	paga: string;
	color: string;
}
