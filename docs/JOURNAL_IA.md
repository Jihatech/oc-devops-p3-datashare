# Journal de l'IA — Projet DataShare

> Trace de l'utilisation de l'IA générative dans le développement, conformément à la mission
> (pilotage d'un copilote IA : assignation de tâches, supervision, revue du code produit).
> Ce journal alimente la section 8 de la documentation technique.

## Outil et cadre

- **Copilote** : Claude Code (Anthropic), piloté depuis VS Code.
- **Cadre** : la conception (architecture 3 tiers, modèle de données, contrat d'interface)
  a été définie et validée **avant** toute génération de code. Les spécifications OC
  (User Stories, contraintes techniques) servaient de référentiel d'acceptation à chaque revue.

## Tâches assignées à l'IA (exemples représentatifs)

| Tâche assignée | Consigne donnée | Livré par l'IA |
|---|---|---|
| Service de téléchargement public (US02) | « Implémente le service : validité du lien (404/410), vérification du mot de passe bcrypt, décompte, envoi en flux » | `download.service.ts`, `download.controller.ts` |
| Configuration Multer (US01) | « Stockage disque sous nom UUID, limite 1 Go, filtre d'extensions interdites » | `multer.config.ts` |
| DTO et validations | « DTO class-validator pour register/login/upload avec messages en français » | `dto/*.ts` |
| Tests d'intégration | « Couvre auth, fichiers, download, purge — y compris cas d'erreur et isolation » | `test/*.e2e-spec.ts` |
| Alignement UI sur les maquettes Figma | « Reproduis fidèlement les 10 écrans décrits dans docs/maquettes-figma.md » | pages React + styles |

## Supervision : problèmes détectés en revue et correctifs

1. **Mot de passe en query string** — une première version transmettait le mot de passe de
   téléchargement en paramètre d'URL. **Correctif** : déplacé dans le corps d'une requête
   POST (`POST /api/download/:token`) — un secret ne doit jamais apparaître dans une URL ni dans les logs.
2. **Énumération de comptes possible** — le temps de réponse de la connexion différait selon
   que l'e-mail existait ou non. **Correctif** : comparaison bcrypt factice pour un temps
   constant + message d'erreur unique.
3. **Fuite de détails d'erreur** — les erreurs Multer remontaient brutes au client.
   **Correctif** : filtre d'exceptions global, mapping 413/400, aucune stack trace exposée.
4. **Isolation à prouver** — la règle « un utilisateur ne voit que ses fichiers » était
   implémentée mais non testée. **Correctif** : tests dédiés (accès au fichier d'un tiers → 404).

## Rôle humain vs rôle de l'IA

- **IA** : gain de vitesse sur le code répétitif (DTO, configuration, squelettes de tests, CSS).
- **Humain** : architecture, choix de sécurité, conformité aux specs, revue de chaque module,
  validation finale. Aucune décision structurante n'a été déléguée.

## Traçabilité

Historique Git en conventional commits (voir `git log`) ; le détail des choix techniques
est consigné dans `docs/COMPTE_RENDU_TECHNIQUE.md` et la documentation technique (livrable 1).
