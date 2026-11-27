// Vérifications faites APRÈS l'IA : on ne fait pas confiance aveuglément au modèle.
// Chaque avertissement est affiché à l'utilisateur, qui corrige avant de valider.

export function verifierFacture(f) {
  const avertissements = [];

  if (!f.fournisseur || f.fournisseur.trim() === '') {
    avertissements.push('Fournisseur introuvable.');
  }

  if (f.date === null || f.date === undefined) {
    avertissements.push('Date introuvable.');
  } else if (!/^\d{4}-\d{2}-\d{2}$/.test(f.date) || isNaN(Date.parse(f.date))) {
    avertissements.push(`Date invalide : « ${f.date} » (format attendu AAAA-MM-JJ).`);
  }

  if (typeof f.total !== 'number') {
    avertissements.push('Montant total introuvable.');
  } else if (f.total <= 0) {
    avertissements.push('Le montant total devrait être positif.');
  }

  // Contrôle arithmétique : sous-total + taxes doit donner le total (à 2 cents près)
  if (typeof f.sous_total === 'number' && typeof f.taxes === 'number' && typeof f.total === 'number') {
    const ecart = Math.abs(f.sous_total + f.taxes - f.total);
    if (ecart > 0.02) {
      avertissements.push(
        `Incohérence : sous-total (${f.sous_total}) + taxes (${f.taxes}) ≠ total (${f.total}).`
      );
    }
  }

  if (f.confiance === 'basse') {
    avertissements.push("L'IA indique une confiance basse : vérifiez chaque champ.");
  }

  return avertissements;
}
