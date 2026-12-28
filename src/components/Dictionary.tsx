import { useEffect, useMemo, useState, type FormEvent } from 'react';
import AudioButton from './AudioButton';
import { buildDictionary, searchDictionary } from '../engine/dictionary';
import { audioUrl, loadPack } from '../engine/packLoader';
import type { Pack } from '../schema/pack';
import { validateParcours, type Parcours } from '../schema/parcours';
import { useBackHandler } from '../engine/navigation';

interface Props {
  lang: string;
  onExit: () => void;
}

const POS_LABELS: Record<Pack['lexemes'][number]['pos'], string> = {
  SUBST: 'nom',
  VRB: 'verbe',
  ADJ: 'adjectif',
  ADV: 'adverbe',
  PRON: 'pronom',
  CONJ: 'conjonction',
  PREP: 'préposition',
  NB: 'nombre',
  INTERJ: 'interjection',
  PART: 'particule',
  ART: 'article',
};

export default function Dictionary({ lang, onExit }: Props) {
  const [pack, setPack] = useState<Pack | null>(null);
  const [parcours, setParcours] = useState<Parcours | null>(null);
  const [query, setQuery] = useState('');
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useBackHandler(() => {
    if (selectedId) {
      setSelectedId(null);
      return true;
    }
    if (query) {
      setQuery('');
      return true;
    }
    return false;
  }, [selectedId, query]);

  useEffect(() => {
    let alive = true;
    setPack(null);
    setParcours(null);
    setQuery('');
    setSelectedId(null);
    setError(null);
    setLoading(true);

    void (async () => {
      try {
        const loadedPack = await loadPack(lang);
        let loadedParcours: Parcours | null = null;
        try {
          const response = await fetch(`${import.meta.env.BASE_URL}packs/${lang}-fr/parcours.json`);
          if (response.ok) loadedParcours = validateParcours(await response.json());
        } catch {
          loadedParcours = null;
        }
        if (!alive) return;
        setPack(loadedPack);
        setParcours(loadedParcours);
      } catch (cause) {
        if (alive) setError(cause instanceof Error ? cause.message : String(cause));
      } finally {
        if (alive) setLoading(false);
      }
    })();

    return () => {
      alive = false;
    };
  }, [lang]);

  const entries = useMemo(
    () => (pack ? buildDictionary(pack, parcours) : []),
    [pack, parcours],
  );
  const results = useMemo(() => searchDictionary(entries, query), [entries, query]);

  function updateQuery(value: string) {
    setQuery(value);
    setSelectedId(null);
  }

  function submit(event: FormEvent) {
    event.preventDefault();
    const first = results[0];
    if (first) setSelectedId(first.lexeme.id);
  }

  if (loading) return <section className="panel"><p>Chargement du dictionnaire…</p></section>;
  if (error || !pack) {
    return (
      <section className="panel">
        <p className="error">{error ?? 'Dictionnaire indisponible.'}</p>
        <button className="link" onClick={onExit}>Retour</button>
      </section>
    );
  }

  return (
    <section className="panel dictionary">
      <div className="dashboard-head">
        <h2>Dictionnaire</h2>
        <button className="link" onClick={onExit}>Fermer</button>
      </div>
      <p className="info">Cherche un mot dans la langue apprise ou en français. Pour un verbe, ouvre le résultat pour voir sa conjugaison disponible hors ligne.</p>

      <form className="dictionary-search-form" role="search" onSubmit={submit}>
        <label className="sr-only" htmlFor="dictionary-query">Rechercher un mot ou un verbe</label>
        <input
          id="dictionary-query"
          className="dictionary-search-input"
          type="search"
          value={query}
          onChange={(event) => updateQuery(event.target.value)}
          placeholder="Ex. sinn, être, bass…"
          autoComplete="off"
          autoFocus
        />
        <button className="primary" type="submit" disabled={!query.trim() || results.length === 0}>
          Voir le premier résultat
        </button>
      </form>

      {query.trim() && results.length === 0 && (
        <p className="dictionary-empty">Aucun mot trouvé. Essaie une autre orthographe ou un autre sens.</p>
      )}

      <p className="sr-only" aria-live="polite">
        {query.trim() ? `${results.length} résultat${results.length > 1 ? 's' : ''}` : ''}
      </p>
      <div className="dictionary-results">
        {results.map((entry) => {
          const { lexeme } = entry;
          const selected = selectedId === lexeme.id;
          const detailId = `dictionary-detail-${lexeme.id}`;
          const audio = audioUrl(pack, lexeme.audio?.file ?? null);
          return (
            <article className="dictionary-result-item" key={lexeme.id}>
              <button
                type="button"
                className="dictionary-result"
                onClick={() => setSelectedId(selected ? null : lexeme.id)}
                aria-expanded={selected}
                aria-controls={detailId}
              >
                <span className="dictionary-result-head">
                  <strong>{lexeme.lemma}</strong>
                  <span className="level-badge">{POS_LABELS[lexeme.pos]}</span>
                  {lexeme.cefr && <span className="level-badge">{lexeme.cefr}</span>}
                </span>
                <span className="dictionary-translation">
                  {lexeme.senses.map((sense) => sense.gloss_fr).join(' · ')}
                </span>
                {entry.conjugations.length > 0 && (
                  <span className="dictionary-conjugation-hint">Conjugaison disponible</span>
                )}
              </button>

              {selected && (
                <div className="dictionary-detail" id={detailId}>
                  <div className="dictionary-detail-head">
                    <div>
                      <h3>{lexeme.lemma}</h3>
                      {lexeme.ipa && <p className="ipa">{lexeme.ipa}</p>}
                    </div>
                    {audio && <AudioButton url={audio} label={`Écouter ${lexeme.lemma}`} />}
                  </div>

                  <h4>Traduction</h4>
                  <ul className="dictionary-senses">
                    {lexeme.senses.map((sense, index) => (
                      <li key={`${sense.gloss_fr}-${index}`}>
                        {sense.gloss_fr}
                        {sense.register && <span className="info"> — {sense.register}</span>}
                      </li>
                    ))}
                  </ul>

                  {lexeme.forms.length > 0 && (
                    <p className="info">Autres formes : {lexeme.forms.map((form) => form.form).join(', ')}</p>
                  )}

                  {lexeme.pos === 'VRB' && (
                    <section className="dictionary-conjugations">
                      <h4>Conjugaison</h4>
                      {entry.conjugations.length === 0 ? (
                        <p className="info">La conjugaison de ce verbe n’est pas encore disponible dans les données hors ligne.</p>
                      ) : (
                        entry.conjugations.map((table) => (
                          <div className="conjugation-table-block" key={table.id}>
                            <h5>{table.title}</h5>
                            <p className="info">{table.verbLabel}</p>
                            <table className="conjugation-table">
                              <thead>
                                <tr><th scope="col">Personne</th><th scope="col">Forme</th></tr>
                              </thead>
                              <tbody>
                                {table.rows.map((row, index) => (
                                  <tr key={`${row.pronoun}-${index}`}>
                                    <th scope="row">{row.pronoun}</th>
                                    <td>{row.form}</td>
                                  </tr>
                                ))}
                              </tbody>
                            </table>
                          </div>
                        ))
                      )}
                    </section>
                  )}
                </div>
              )}
            </article>
          );
        })}
      </div>
    </section>
  );
}
