export function Etapes({ etapes, courante, compact = false }: { etapes: string[]; courante: number; compact?: boolean }) {
  return (
    <ol className={`etapes-modernes${compact ? ' compact' : ''}`} aria-label="Étapes du formulaire">
      {etapes.map((titre, i) => {
        const etat = i < courante ? 'fait' : i === courante ? 'encours' : '';
        return (
          <li key={titre} className={etat} aria-current={i === courante ? 'step' : undefined}>
            <span className="puce" aria-hidden="true">{i < courante ? '✓' : i + 1}</span>
            <span className="libelle">{titre}</span>
          </li>
        );
      })}
    </ol>
  );
}
