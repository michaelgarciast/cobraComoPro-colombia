import { z } from 'zod';

export const ExperienceLevelSchema = z.enum(['junior', 'semi-senior', 'senior', 'expert']);

export const DurationUnitSchema = z.enum(['hours', 'days', 'weeks']);

export const CalculatorFormSchema = z.object({
	monthlySalary: z.number().positive('El sueldo debe ser mayor a 0'),
	experienceLevel: ExperienceLevelSchema.nullable(),
	specialty: z.string().nullable(),
	serviceType: z.string().max(100),
	durationValue: z.number().int().positive('La duración debe ser mayor a 0'),
	durationUnit: DurationUnitSchema,
	extraPercentage: z.number().min(0, 'El porcentaje no puede ser negativo').max(500),
	retencionMetodo: z.enum(['tarifaFija', 'tablaArt383']),
	icaPorMil: z.number().min(0).max(15),
	responsableIva: z.boolean()
});

export type ValidatedCalculatorForm = z.infer<typeof CalculatorFormSchema>;
