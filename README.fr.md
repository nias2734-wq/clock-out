<!-- scripts/readme-i18n.py 가 만든 파일 · 고칠 때는 스크립트를 고치고 다시 실행 -->
<p align="center">
  <img src="app/resources/icon.png" width="128" height="128" alt="clock-out icône">
</p>

<h1 align="center">clock-out</h1>

<p align="center"><b>Quittez le travail. Vos tâches planifiées Claude Code continuent de tourner, et vous choisissez quand l'usage est réinitialisé.</b></p>

<p align="center">
  <a href="LICENSE"><img src="https://img.shields.io/badge/license-MIT-blue.svg" alt="License: MIT"></a>
  <a href="https://github.com/nias2734-wq/clock-out/releases/latest"><img src="https://img.shields.io/github/v/release/nias2734-wq/clock-out?sort=semver&label=release" alt="release"></a>
  <img src="https://img.shields.io/badge/platform-Windows%2010%20%7C%2011-0078D6?logo=windows" alt="Windows 10 | 11">
  <img src="https://img.shields.io/badge/Claude%20Code-plugin%20%2B%20desktop%20app-7c3aed" alt="Claude Code plugin + desktop app">
</p>

<p align="center"><a href="README.md">English</a> · <a href="README.ko.md">한국어</a> · <a href="README.ja.md">日本語</a> · <a href="README.zh-CN.md">简体中文</a> · <a href="README.es.md">Español</a> · <a href="README.pt-BR.md">Português</a> · <a href="README.de.md">Deutsch</a> · <b>Français</b></p>

<p align="center"><a href="https://github.com/nias2734-wq/clock-out/releases/latest">Télécharger</a> · <a href="CHANGELOG.md">Nouveautés</a></p>

<p align="center"><img src="docs/demo.gif" width="800" alt="clock-out demo"></p>

> Cette page est une introduction. La documentation complète se trouve dans le <a href="README.md">README</a> en anglais.

Vous utilisez Claude Code dans un terminal, VS Code, JetBrains ou Cursor ? Une tâche planifiée là (« compile chaque soir à 21 h ») ne vit que dans cette session : fermez la fenêtre et elle s'arrête sans bruit, et l'app Claude ne l'affiche jamais.

clock-out fait deux choses pour vous :

- **Vos tâches tournent après votre départ.** Il rassemble les tâches de toutes les sessions au même endroit et réveille une session arrêtée juste avant l'heure de sa tâche.
- **Vous choisissez quand l'usage sur 5 heures est réinitialisé.** La fenêtre d'usage de 5 heures de Claude démarre avec votre premier message de la journée : la réinitialisation tombe donc à une heure différente chaque jour, souvent en plein après-midi, au moment où vous en avez besoin. Fixez les heures (par exemple 13:00 après le déjeuner et 18:00 au départ) et clock-out s'en charge : l'après-midi commence à 0 %, et les tâches de nuit disposent de leurs propres 5 heures neuves.

![barre d'état](docs/screenshots/statusbar.png)

![panneau des tâches](docs/screenshots/schedule.png)

## Choisissez quand l'usage est réinitialisé

L'usage de Claude s'accumule par fenêtres de 5 heures. Une fenêtre s'ouvre à l'heure pile du premier appel et se réinitialise 5 heures plus tard. Sans plan, la réinitialisation tombe là où votre journée a commencé.

| Votre journée | Fenêtre ouverte par | Réinitialisation |
| --- | --- | --- |
| Premier message à 09:20 | 09:20 | **14:00** — limite atteinte en fin de matinée, attente jusqu'à l'après-midi |
| clock-out, horaires par défaut | ping à 08:05 | **13:00** (fin du déjeuner) et **18:00** (fin de journée) |

**Fonctionnement** — pour chaque heure de réinitialisation voulue, l'app envoie un tout petit appel (`claude -p ok --model haiku`, le *ping d'alignement*) 5 heures avant, à l'heure et cinq. Cet appel ouvre la fenêtre à cette heure-là, qui se termine donc exactement à l'heure choisie. Le ping ne consomme presque rien.

**Vous choisissez les heures** — dans **Settings → Work hours and token resets** :

- **Auto** — la fin du déjeuner et 5 heures plus tard (13:00 et 18:00 avec 09:00–18:00 et déjeuner 12:00–13:00 ; pings à 08:05 et 13:05).
- **Choose** — prenez les heures pleines que vous voulez. Une réinitialisation à moins de 5 heures de la précédente est impossible et apparaît barrée.

**Protège le plan** — une frise de 24 heures montre les fenêtres, les réinitialisations, les pings (⚡) et vos tâches. Les heures où une tâche décalerait votre réinitialisation sont en rouge, et le plugin refuse une fois une nouvelle tâche à ces heures, en donnant la raison et les heures sans effet (redemander dans les 30 minutes la crée).

![horaires et réinitialisations des tokens](docs/screenshots/settings-timeline.png)

Le PC doit être allumé à l'heure du ping (le bouton **Turn sleep off** du setup check aide).

## Fonctionnalités

- **Les tâches de toutes les sessions dans une seule fenêtre** — prochaine exécution, jours avant l'expiration de 7 jours et dernier résultat (✓/✗)
- **Réveille les sessions arrêtées** — 10 minutes avant une tâche, la session reprend en arrière-plan (`claude --bg --resume`)
- **Renouvelle avant l'expiration de 7 jours** — les tâches récurrentes expirent au bout de 7 jours ; elles sont recréées 24 heures avant
- **Mode d'exécution** — silencieux · notification · ouvrir à l'écran, par tâche
- **Barre d'état toujours au premier plan** — usage et prochaine tâche sur une ligne ; déplaçable, repliable, masquable dans la zone de notification
- **Session de tâches à distance** — après le travail, consultez vos tâches et donnez des instructions depuis l'app mobile Claude ou claude.ai/code

## Démarrage rapide

1. Téléchargez `clock-out-setup-x.y.z.exe` depuis [Releases](https://github.com/nias2734-wq/clock-out/releases/latest) et lancez-le.
2. Dans la **setup check** qui s'ouvre, cliquez sur le bouton de chaque élément en rouge ; en général **Install plugin** suffit.
3. Ouvrez une nouvelle session Claude Code et planifiez comme d'habitude, par exemple `"pull develop tous les jours à 21:03"`. Fermez la session : l'app la réveille avant la tâche.
4. Ouvrez **Settings → Work hours and token resets**, saisissez vos horaires et gardez **Auto** ou utilisez **Choose** pour choisir vos heures. Dès le lendemain, l'usage se réinitialise à ces heures.

L'installateur n'est pas signé : Windows SmartScreen avertit une fois. Choisissez **Informations complémentaires (More info) → Exécuter quand même (Run anyway)**.

## Prérequis

- **Windows 10 · 11**
- **Claude Code CLI** installé et connecté (version native, `claude.exe`)
- Pour les fonctions à distance, un abonnement Claude qui permet Remote Control sur claude.ai.

## Licence

[MIT](LICENSE)
