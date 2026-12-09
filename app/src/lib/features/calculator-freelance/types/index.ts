export type ExperienceLevel = 'junior' | 'semi-senior' | 'senior' | 'expert';
export type DurationUnit = 'hours' | 'days' | 'weeks';
export type RetencionMetodo = 'tarifaFija' | 'tablaArt383';

export interface CalculatorFormData {
	// Formulario 1
	monthlySalary: number; // Último sueldo o promedio mercado
	experienceLevel: ExperienceLevel | null;
	specialty: string | null; // Especialidad seleccionada del dataset
	serviceType: string; // Texto libre
	// Formulario 2
	durationValue: number;
	durationUnit: DurationUnit;
	extraPercentage: number;
	// Impuestos
	retencionMetodo: RetencionMetodo;
	icaPorMil: number; // Tarifa ICA del municipio, en por mil (0 si el cliente no retiene ICA)
	responsableIva: boolean;
}

export interface Retenciones {
	metodo: RetencionMetodo;
	retencionFuente: number;
	tarifaFuente: number; // Tarifa efectiva de retención en la fuente (%)
	detalleFuente: string; // Norma o forma de cálculo aplicada
	meses: number; // Meses usados para mensualizar (tabla art. 383)
	ica: number;
	icaPorMil: number;
	totalRetenido: number;
	porcentajeTotal: number;
}

export interface CalculationBreakdown {
	monthlySalary: number;
	hourlyBase: number;
	withFreelanceFactor: number;
	withExperienceFactor: number;
	withRiskFactor: number;
	hourlyRate: number;
	totalHours: number;
	subtotal: number;
	extraAmount: number;
	total: number;
	// IVA (solo si el prestador es responsable)
	iva: number;
	totalConIva: number;
	// Retenciones
	retenciones: Retenciones;
	netoRecibir: number; // total - retenido
	totalSugerido: number; // cuánto cobrar para recibir `total` neto
	diferenciaSugerida: number; // totalSugerido - total
}

export interface ExperienceLevelOption {
	id: ExperienceLevel;
	label: string;
	years: string;
	description: string;
	multiplier: number;
	marketSalaryRef: number; // referencia sueldo mensual COP
}
