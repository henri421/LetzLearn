interface Props {
  src: string;
  title: string;
  onBack: () => void;
  backLabel?: string;
}

export default function FicheViewer({ src, title, onBack, backLabel = 'Retour' }: Props) {
  return (
    <section className="panel fiche-viewer">
      <div className="dashboard-head">
        <h2>{title}</h2>
        <button type="button" className="link" onClick={onBack}>
          ← {backLabel}
        </button>
      </div>
      <iframe
        className="fiche-frame"
        src={src}
        title={title}
        sandbox="allow-same-origin"
      />
    </section>
  );
}
