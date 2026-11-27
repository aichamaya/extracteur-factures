import { test } from 'node:test';
import assert from 'node:assert/strict';
import { verifierFacture } from './verification.js';

const factureValide = {
  fournisseur: 'Quincaillerie Fictive inc.',
  date: '2026-11-03',
  sous_total: 1000,
  taxes: 149.75,
  total: 1149.75,
  confiance: 'haute',
};

test('une facture cohérente ne produit aucun avertissement', () => {
  assert.deepEqual(verifierFacture(factureValide), []);
});

test('détecte un total qui ne correspond pas au sous-total + taxes', () => {
  const av = verifierFacture({ ...factureValide, total: 1200 });
  assert.equal(av.length, 1);
  assert.match(av[0], /Incohérence/);
});

test('détecte une date au mauvais format', () => {
  const av = verifierFacture({ ...factureValide, date: '03/11/2026' });
  assert.match(av[0], /Date invalide/);
});

test('signale les champs manquants', () => {
  const av = verifierFacture({ fournisseur: '', date: null, total: null });
  assert.equal(av.length, 3);
});

test('signale une confiance basse', () => {
  const av = verifierFacture({ ...factureValide, confiance: 'basse' });
  assert.match(av[0], /confiance basse/);
});
