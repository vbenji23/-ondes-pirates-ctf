# 📡 Ondes Pirates — CTF radio et SDR

> Presqu'île de Kervan, 02 h 47. Depuis trois semaines, un émetteur clandestin signé F0PIR pollue les ondes : balise Morse, tonalités sur les talkies, chiffres lus par une voix de synthèse… Tu es F4KRV, radioamateur du club local. Écoute, décode et trouve d'où il émet.

CTF jouable entièrement dans le navigateur, sur le thème de la **radio logicielle (SDR)** et de la sécurité des communications sans fil.

## Jouer

- En ligne : activer GitHub Pages sur la branche `main`, puis ouvrir https://vbenji23.github.io/-ondes-pirates-ctf/  site est en ligne sur https://vbenji23.github.io/-ondes-pirates-ctf/
- En local : ouvrir `index.html` dans un navigateur récent (ou `python3 -m http.server`)

## La station

| Application | Ce qu'on y trouve |
|---|---|
| 📻 Récepteur SDR | une cascade (waterfall), plusieurs modes de démodulation et des décodeurs |
| 📒 Carnet de trafic | les notes du radio-club, les fréquences surveillées, une capture SigMF |
| ⌨️ Terminal | quelques outils, dont la réémission d'un code de télécommande |
| 📞 Messagerie | le serveur vocal d'un opérateur fictif |
| 🧭 Radiogoniométrie | une carte pour croiser les relèvements de trois stations |
| 🚩 Drapeaux | validation des drapeaux et score |

## Les épreuves

10 drapeaux au format `OP{...}`, 1350 points au total.

| # | Épreuve | Catégorie | Points |
|---|---|---|---|
| 1 | La balise | Morse | 50 |
| 2 | Radiotexte B | Radiodiffusion | 100 |
| 3 | L'avion fantôme | Aviation | 150 |
| 4 | Portail du hangar | Sub-GHz | 150 |
| 5 | Peinture spectrale | Spectre | 100 |
| 6 | Deux tons par touche | Téléphonie | 150 |
| 7 | Ondine | Crypto | 200 |
| 8 | Métadonnées | Forensic | 50 |
| 9 | Télémétrie | Paquet | 100 |
| 10 | Chasse au renard | Final | 300 |

Chaque carte de la page Drapeaux donne un indice. Le son aide pour deux épreuves mais n'est jamais indispensable.

## Notions abordées

Lecture d'une cascade, modes de démodulation (WFM, NFM, AM, USB, LSB, CW), code Morse, RDS et radiotexte A/B, ADS-B (DF17, identification, alphabet 6 bits), télécommandes OOK à code fixe et attaque par rejeu, peinture spectrale, DTMF, stations de nombres et masque jetable, format SigMF, APRS et paquets de télémétrie, radiogoniométrie par triangulation, locator Maidenhead.

## Sous le capot

Site statique en HTML, CSS et JavaScript, sans dépendance. La cascade est dessinée en direct sur un canvas, le son est généré avec la Web Audio API et la synthèse vocale du navigateur. Les drapeaux sont vérifiés par empreinte SHA-256 et les contenus sensibles sont scellés dans `js/data.js` : lire le code ne donne pas directement les réponses.

## Avertissement

La presqu'île, les indicatifs, les stations et les personnes sont **fictifs**. Ce projet sert uniquement à l'apprentissage. Écouter certaines communications, émettre sans licence, brouiller ou rejouer le code d'un équipement qui ne t'appartient pas est interdit (en France : Code des postes et des communications électroniques, articles 226-15 et 323-1 du Code pénal).

---
Projet de Benjamin Vincenti — Guardia Cyber School
