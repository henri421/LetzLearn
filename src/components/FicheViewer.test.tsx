import { readFileSync } from 'node:fs';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it, vi } from 'vitest';
import FicheViewer from './FicheViewer';

describe('FicheViewer', () => {
  it('affiche la fiche dans un iframe intégré avec un bouton Retour', () => {
    const html = renderToStaticMarkup(
      <FicheViewer src="/fiches/a1-present.html" title="Le présent" onBack={() => undefined} backLabel="Retour à la leçon" />,
    );
    expect(html).toContain('<iframe');
    expect(html).toContain('src="/fiches/a1-present.html"');
    expect(html).toContain('sandbox="allow-same-origin"');
    expect(html).toContain('← Retour à la leçon');
    expect(html).not.toContain('target="_blank"');
  });

  it('appelle le callback de retour', () => {
    const onBack = vi.fn();
    const view = FicheViewer({ src: '/fiches/index.html', title: 'Fiches', onBack });
    const header = view.props.children[0];
    const backButton = header.props.children[1];
    backButton.props.onClick();
    expect(onBack).toHaveBeenCalledOnce();
  });
});

describe('navigation des fiches', () => {
  it.each(['Dashboard.tsx', 'Parcours.tsx'])('%s n’ouvre plus de nouvel onglet', (file) => {
    const source = readFileSync(`src/components/${file}`, 'utf8');
    expect(source).toContain('<FicheViewer');
    expect(source).not.toContain('target="_blank"');
  });
});
