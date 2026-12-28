// Types du schéma pivot, alignés sur src/schema/pack.schema.json (source unique).
// Ne pas éditer à la main sans mettre à jour le JSON Schema.

export type SchemaVersion = 1;

export type Pos =
  | 'SUBST'
  | 'VRB'
  | 'ADJ'
  | 'ADV'
  | 'PRON'
  | 'CONJ'
  | 'PREP'
  | 'NB'
  | 'INTERJ'
  | 'PART'
  | 'ART';

export type LexemeStatus = 'draft' | 'validated';

export interface Sense {
  gloss_fr: string;
  register: string | null;
}

export interface LexemeForm {
  form: string;
  features: Record<string, string | number | boolean>;
}

export interface Frequency {
  rank: number;
  zipf: number | null;
  corpus: string | null;
}

export interface Example {
  text: string;
  fr: string;
  fr_status: 'draft' | 'validated';
  audio: string | null;
  note?: string;
}

export interface LexemeAudio {
  file: string;
  kind: 'native' | 'synthetic';
}

export interface Provenance {
  source: string;
  license: string;
  url: string | null;
}

export interface Lexeme {
  id: string;
  lang: string;
  lemma: string;
  pos: Pos;
  senses: Sense[];
  ipa: string | null;
  cefr: string | null;
  forms: LexemeForm[];
  freq: Frequency;
  tier: number;
  examples: Example[];
  accepted_answers?: string[];
  audio: LexemeAudio | null;
  provenance: Provenance;
  status: LexemeStatus;
}

export interface Normalization {
  lowercase: boolean;
  fold_diacritics: Record<string, string>;
  punctuation: string;
  accepted_without_diacritics: boolean;
}

export interface Pack {
  schema_version: SchemaVersion;
  lang: string;
  source_lang: string;
  name: string;
  built_at?: string;
  lexemes: Lexeme[];
  normalization: Normalization;
}
