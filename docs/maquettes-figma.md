# Maquettes Figma DataShare — Spécification UI de référence

Source : fichier Figma officiel OC « DataShare »
https://www.figma.com/design/XEinfkoE7mXktCCfMs3E8c/DataShare
(4 sections : Login, Téléversement, Téléchargement, Mon espace — desktop 1440×1024 + mobile iPhone 16. Ce document décrit les frames desktop, à respecter fidèlement ; le mobile suit la même charte en colonne unique.)

## Charte graphique globale

| Élément | Valeur |
|---|---|
| Fond des pages publiques | Dégradé diagonal : pêche clair `#F6C29B` (haut gauche) → corail/terracotta `#CE6A57` (bas droite) |
| Logo | « DataShare » en gras, noir, haut gauche du header |
| Bouton header | Pill sombre `#1E1E1E`, texte blanc (« Se connecter », « Ajouter des fichiers », « Mon espace ») en haut à droite |
| Cartes | Blanches, coins arrondis (~12 px), ombre douce, centrées verticalement et horizontalement |
| Boutons d'action | Fond pêche très clair `#FBE8D8`, bordure fine corail `#D9805F`, texte corail — pleine largeur dans les cartes |
| Liens | Texte corail/orange centré (ex. « Créer un compte », « J'ai déjà un compte ») |
| Inputs | Fond blanc, bordure grise fine, coins arrondis (~8 px), placeholders gris italique |
| Footer | « Copyright DataShare® 2025 » petit, bas gauche |
| Bandeaux d'état | Info bleu clair, avertissement orange clair, erreur rouge clair — pleine largeur dans la carte, avec icône ⓘ/⚠ |

## Écran 1 — Accueil déconnecté (Login / Desktop-8)

Fond dégradé. Centré : titre « Tu veux partager un fichier ? » (noir, ~24 px), en dessous un grand bouton circulaire sombre (~90 px) avec icône nuage-upload blanche. Header : logo + « Se connecter ». Un clic sur le bouton d'upload sans session doit mener à la connexion.

## Écran 2 — Connexion (Login / Desktop-6)

Carte centrée (~400 px) : titre « Connexion » (gras, centré) ; label « Email » + input placeholder « Saisissez votre email... » ; label « Mot de passe » + input « Saisissez votre mot de passe... » ; lien centré corail « Créer un compte » ; bouton pleine largeur « Connexion ».

## Écran 3 — Créer un compte (Login / Desktop-7)

Même carte : titre « Créer un compte » ; champs Email, Mot de passe, « Verification du mot de passe » (placeholder « Saisissez le à nouveau ») ; lien « J'ai déjà un compte » ; bouton « Créer mon compte ».
⚠ La maquette impose un champ de confirmation du mot de passe (validation côté client : égalité des deux champs).

## Écran 4 — Accueil connecté (Téléversement / Desktop-2)

Identique à l'écran 1 (« Tu veux partager un fichier ? » + bouton circulaire), mais header avec « Mon espace » à la place de « Se connecter ». Le clic ouvre la modale d'upload.

## Écran 5 — Modale « Ajouter un fichier » (Téléversement / Desktop-1)

Carte centrée : titre « Ajouter un fichier » ; ligne fichier sélectionné : icône document + nom tronqué (« IMG_9210_12312313131... ») + taille (« 2,6 Mo ») + bouton outline corail « Changer » ; label « Mot de passe » + input placeholder « Optionnel » ; label « Expiration » + select (options de durée, ex. « Une journée » … jusqu'à 7 jours, défaut 7 jours) ; bouton « ⇧ Téléverser » (icône upload) aligné à droite.

## Écran 6 — Succès upload + lien (Téléversement / Desktop-3)

Carte : titre « Ajouter un fichier » ; ligne fichier (nom complet + taille) ; message « Félicitations, ton fichier sera conservé chez nous pendant une semaine ! » (adapter la durée à l'expiration choisie) ; champ grisé contenant l'URL courte du lien (ex. `https://datashare.fr/UhGyr` → en local `http://localhost:5173/d/<token>`) ; bouton « ⧉ Copier le lien » centré.

## Écran 7 — Téléchargement, fichier protégé (Téléchargement / Desktop-9)

Carte : titre « Télécharger un fichier » ; ligne fichier (nom + taille) ; bandeau info bleu clair « ⓘ Ce fichier expirera dans 3 jours. » ; label « Mot de passe » + input ; bouton « ⇩ Télécharger » **désactivé (gris)** tant que le mot de passe est vide. Desktop-10 : même écran avec mot de passe saisi (masqué ●●●) → bouton actif (style corail).

## Écran 8 — Téléchargement, fichier non protégé (Téléchargement / Desktop-11)

Carte : titre, ligne fichier, bandeau **orange** « ⚠ Ce fichier expirera demain. » (avertissement quand l'expiration est proche), bouton « Télécharger » actif directement (pas de champ mot de passe).

## Écran 9 — Lien expiré (Téléchargement / Desktop-12)

Carte réduite : titre « Télécharger un fichier » + unique bandeau rouge clair « ⓘ Ce fichier n'est plus disponible en téléchargement car il a expiré. ». Aucun bouton.

## Écran 10 — Mon espace (Mon espace / Desktop-4) — écran clé

Layout deux colonnes :
- **Sidebar gauche (~160 px)** : dégradé orange vertical, logo « DataShare » en haut, item de menu « Mes fichiers » sous forme de pill claire sélectionnée.
- **Contenu principal** : fond crème `#FAF6EF`. Header : bouton sombre « Ajouter des fichiers » + lien « ⇥ Déconnexion » en haut à droite.
- Titre « Mes fichiers ». Filtres en pills : « Tous » (actif : fond corail, texte blanc), « Actifs », « Expiré ».
- Liste de lignes-cartes blanches, chacune : icône document, **nom du fichier** (gras) + sous-ligne d'état :
  - « Expire dans 2 jours » (gris) — avec icône **cadenas** à droite si protégé par mot de passe
  - « Expire demain » (gris)
  - « Expiré » (rouge)
- Actions à droite de chaque ligne active : boutons outline corail « 🗑 Supprimer » et « Accéder → » (ouvre la page de téléchargement / copie du lien).
- Ligne expirée : pas de boutons, texte gris aligné à droite « Ce fichier a expiré, il n'est plus stocké chez nous ».

## Points d'attention pour l'implémentation

1. Champ « Verification du mot de passe » à l'inscription (écran 3) — présent dans la maquette, à ajouter si absent.
2. Le bouton Télécharger est désactivé tant que le mot de passe requis est vide (écran 7).
3. Les 3 filtres Tous/Actifs/Expiré dans Mon espace (écran 10) — les fichiers expirés restent listés avec leur état (cohérent avec US05).
4. Cadenas visible sur les fichiers protégés dans la liste.
5. Bandeaux d'état colorés selon l'urgence : bleu (>2 j), orange (expire demain), rouge (expiré).
6. L'upload se fait via une modale par-dessus l'écran « Tu veux partager un fichier ? », pas une page dédiée.
7. Accessibilité : ces couleurs corail sur fond clair doivent garder un contraste suffisant (foncer le texte corail si besoin), labels reliés aux inputs, boutons avec libellés explicites.
