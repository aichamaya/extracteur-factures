import 'dotenv/config';
import express from 'express';
import multer from 'multer';
import Anthropic from '@anthropic-ai/sdk';
import { verifierFacture } from './verification.js';

const app = express();
const PORT = process.env.PORT || 3000;
const MODELE = process.env.MODELE || 'claude-haiku-5-5';

// Le fichier reste en mémoire (pas écrit sur le disque) : PDF seulement, 10 Mo max.
const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 10 * 1024 * 1024 },
  fileFilter: (req, file, cb) => cb(null, file.mimetype === 'application/pdf'),
});

// Lit automatiquement ANTHROPIC_API_KEY dans le fichier .env
const client = new Anthropic();

// Prompt système : le rôle et les règles de l'IA
const PROMPT_SYSTEME = `Tu es un assistant qui lit des factures de fournisseurs pour une PME québécoise.
Extrais les informations demandées et appelle l'outil "enregistrer_facture".
Règles :
- N'invente jamais une valeur. Si une information est absente ou illisible, mets null.
- Les montants sont des nombres (ex. 1149.75), sans symbole $ ni espace.
- "taxes" = somme de toutes les taxes (TPS + TVQ, ou TVH).
- La date est au format AAAA-MM-JJ.
- Indique ta confiance (haute, moyenne ou basse) et explique tout doute dans "remarques".`;

// Outil = la forme exacte du JSON qu'on veut recevoir (réponse structurée)
const OUTIL_FACTURE = {
  name: 'enregistrer_facture',
  description: "Enregistre les données extraites d'une facture.",
  input_schema: {
    type: 'object',
    properties: {
      fournisseur: { type: 'string', description: "Nom de l'entreprise qui émet la facture" },
      numero_facture: { type: ['string', 'null'] },
      date: { type: ['string', 'null'], description: 'Date de la facture, AAAA-MM-JJ' },
      sous_total: { type: ['number', 'null'] },
      taxes: { type: ['number', 'null'] },
      total: { type: ['number', 'null'] },
      devise: { type: 'string', description: 'Ex. CAD' },
      confiance: { type: 'string', enum: ['haute', 'moyenne', 'basse'] },
      remarques: { type: 'string' },
    },
    required: ['fournisseur', 'date', 'total', 'devise', 'confiance'],
  },
};

app.use(express.static('public'));

app.post('/api/extraire', upload.single('facture'), async (req, res) => {
  if (!req.file) {
    return res.status(400).json({ erreur: 'Déposez un fichier PDF.' });
  }

  try {
    const reponse = await client.messages.create({
      model: MODELE,
      max_tokens: 1024,
      system: PROMPT_SYSTEME,
      tools: [OUTIL_FACTURE],
      // On oblige le modèle à répondre via l'outil → toujours du JSON valide
      tool_choice: { type: 'tool', name: 'enregistrer_facture' },
      messages: [
        {
          role: 'user',
          content: [
            {
              type: 'document',
              source: {
                type: 'base64',
                media_type: 'application/pdf',
                data: req.file.buffer.toString('base64'),
              },
            },
            { type: 'text', text: 'Extrais les données de cette facture.' },
          ],
        },
      ],
    });

    const appelOutil = reponse.content.find((bloc) => bloc.type === 'tool_use');
    if (!appelOutil) {
      return res.status(502).json({ erreur: "L'IA n'a pas renvoyé de données." });
    }

    const donnees = appelOutil.input;
    res.json({
      donnees,
      avertissements: verifierFacture(donnees),
      utilisation: {
        modele: MODELE,
        tokens_entree: reponse.usage.input_tokens,
        tokens_sortie: reponse.usage.output_tokens,
      },
    });
  } catch (err) {
    console.error(err);
    const message =
      err.status === 401
        ? 'Clé API invalide : vérifiez le fichier .env.'
        : `Erreur lors de l'appel à l'IA : ${err.message}`;
    res.status(500).json({ erreur: message });
  }
});

app.listen(PORT, () => {
  console.log(`Extracteur de factures prêt : http://localhost:${PORT}`);
});
