import { z } from 'zod';

// Schéma des thèmes-scénarios (dialogues, phrases clés) d'un paquet de langue.

export const dialogueChoiceSchema = z.object({
  text_lb: z.string().min(1),
  text_fr: z.string().min(1),
});

export const dialogueNodeSchema = z.object({
  id: z.string().min(1),
  speaker: z.string().min(1),
  text_lb: z.string().min(1),
  text_fr: z.string().min(1),
  choices: z.array(dialogueChoiceSchema).nullable(),
});

export const keyPhraseSchema = z.object({
  lb: z.string().min(1),
  fr: z.string().min(1),
});

export const themeSchema = z.object({
  id: z.string().min(1),
  category: z.string().min(1),
  title: z.string().min(1),
  context: z.string(),
  grammar: z.string().nullable().optional(),
  cefr: z.string().min(1),
  word_ids: z.array(z.string()),
  key_phrases: z.array(keyPhraseSchema),
  dialogue: z.object({ nodes: z.array(dialogueNodeSchema) }),
  provenance: z.object({
    source: z.string().min(1),
    license: z.string().min(1),
    url: z.string().url().nullable(),
  }),
  status: z.enum(['draft', 'validated']),
});

export const themePackSchema = z.object({
  schema_version: z.literal(1),
  lang: z.string().regex(/^[a-z]{2,3}$/),
  source_lang: z.string().regex(/^[a-z]{2,3}$/),
  themes: z.array(themeSchema),
});

export type ThemePack = z.infer<typeof themePackSchema>;
export type Theme = z.infer<typeof themeSchema>;
export type DialogueNode = z.infer<typeof dialogueNodeSchema>;

export function validateThemePack(data: unknown): ThemePack {
  return themePackSchema.parse(data);
}
