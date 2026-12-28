import { z } from 'zod';

// Schémas zod de validation des paquets importés/générés.
// Alignés sur src/schema/pack.schema.json.

const posSchema = z.enum([
  'SUBST',
  'VRB',
  'ADJ',
  'ADV',
  'PRON',
  'CONJ',
  'PREP',
  'NB',
  'INTERJ',
  'PART',
  'ART',
]);

const senseSchema = z.object({
  gloss_fr: z.string().min(1),
  register: z.string().nullable(),
});

const formSchema = z.object({
  form: z.string().min(1),
  features: z.record(z.union([z.string(), z.number(), z.boolean()])),
});

const freqSchema = z.object({
  rank: z.number().int().min(1),
  zipf: z.number().nullable(),
  corpus: z.string().nullable(),
});

const exampleSchema = z.object({
  text: z.string().min(1),
  fr: z.string(), // vide tant que la traduction n'est pas relue (fr_status = draft)
  fr_status: z.enum(['draft', 'validated']),
  audio: z.string().nullable(),
  note: z.string().optional(), // explication pédagogique (mot clé, grammaire, décomposition)
});

const audioSchema = z.object({
  file: z.string().min(1),
  kind: z.enum(['native', 'synthetic']),
});

const provenanceSchema = z.object({
  source: z.string().min(1),
  license: z.string().min(1),
  url: z.string().url().nullable(),
});

export const lexemeSchema = z.object({
  id: z.string().min(1),
  lang: z.string().regex(/^[a-z]{2,3}$/),
  lemma: z.string().min(1),
  pos: posSchema,
  senses: z.array(senseSchema).min(1),
  ipa: z.string().nullable(),
  cefr: z.string().nullable(),
  forms: z.array(formSchema),
  freq: freqSchema,
  tier: z.number().int().min(1),
  examples: z.array(exampleSchema),
  accepted_answers: z.array(z.string()).optional(),
  audio: audioSchema.nullable(),
  provenance: provenanceSchema,
  status: z.enum(['draft', 'validated']),
});

const normalizationSchema = z.object({
  lowercase: z.boolean(),
  fold_diacritics: z.record(z.string()),
  punctuation: z.string(),
  accepted_without_diacritics: z.boolean(),
});

export const packSchema = z.object({
  schema_version: z.literal(1),
  lang: z.string().regex(/^[a-z]{2,3}$/),
  source_lang: z.string().regex(/^[a-z]{2,3}$/),
  name: z.string().min(1),
  built_at: z.string().datetime().optional(),
  lexemes: z.array(lexemeSchema),
  normalization: normalizationSchema,
});

export type PackInput = z.input<typeof packSchema>;
export type PackValidated = z.infer<typeof packSchema>;
export type Pack = PackValidated;
export type Lexeme = z.infer<typeof lexemeSchema>;

export function validatePack(data: unknown): PackValidated {
  return packSchema.parse(data);
}
