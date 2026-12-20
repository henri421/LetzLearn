import { z } from 'zod';

// Schéma du parcours guidé (unités ordonnées, déblocage progressif).

export const unitSchema = z.object({
  id: z.string().min(1),
  kind: z.enum(['lesson', 'themes']),
  title: z.string().min(1),
  subtitle: z.string(),
  points: z.array(z.string()).optional(),
  table: z.object({ headers: z.array(z.string()), rows: z.array(z.array(z.string())) }).optional(),
  theme_category: z.string().optional(),
  quiz: z
    .array(
      z.object({
        q: z.string().min(1),
        options: z.array(z.string().min(1)).min(2),
        answer: z.number().int().min(0),
      }),
    )
    .optional(),
  cefr: z.string().min(1),
});

export const parcoursSchema = z.object({
  schema_version: z.literal(1),
  lang: z.string().regex(/^[a-z]{2,3}$/),
  source_lang: z.string().regex(/^[a-z]{2,3}$/),
  units: z.array(unitSchema),
});

export type Parcours = z.infer<typeof parcoursSchema>;
export type Unit = z.infer<typeof unitSchema>;

export function validateParcours(data: unknown): Parcours {
  return parcoursSchema.parse(data);
}
