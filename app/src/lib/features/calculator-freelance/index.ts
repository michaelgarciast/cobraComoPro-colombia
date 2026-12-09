// UI Components
export { FormStep1, FormStep2, ResultsPanel } from './ui';
export { QuotePreview, QuoteDownloadButton } from './quote/ui';

// Types
export type {
	CalculatorFormData,
	CalculationBreakdown,
	ExperienceLevel,
	ExperienceLevelOption,
	DurationUnit
} from './types';

// Store
export {
	formData,
	activeStep,
	isStep1Valid,
	isStep2Valid,
	step1Missing,
	calculationResult,
	resetCalculator
} from './stores/calculator-store';

// Utils
export {
	calcularTarifa,
	formatCOP,
	parseCOPInput,
	formatCOPInput,
	EXPERIENCE_LEVELS
} from './utils/calculation';
