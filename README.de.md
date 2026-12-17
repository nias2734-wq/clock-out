<!-- scripts/readme-i18n.py 가 만든 파일 · 고칠 때는 스크립트를 고치고 다시 실행 -->
<p align="center">
  <img src="app/resources/icon.png" width="128" height="128" alt="clock-out Symbol">
</p>

<h1 align="center">clock-out</h1>

<p align="center"><b>Feierabend. Deine geplanten Claude-Code-Jobs laufen weiter, und du bestimmst, wann die Nutzung zurückgesetzt wird.</b></p>

<p align="center">
  <a href="LICENSE"><img src="https://img.shields.io/badge/license-MIT-blue.svg" alt="License: MIT"></a>
  <a href="https://github.com/nias2734-wq/clock-out/releases/latest"><img src="https://img.shields.io/github/v/release/nias2734-wq/clock-out?sort=semver&label=release" alt="release"></a>
  <img src="https://img.shields.io/badge/platform-Windows%2010%20%7C%2011-0078D6?logo=windows" alt="Windows 10 | 11">
  <img src="https://img.shields.io/badge/Claude%20Code-plugin%20%2B%20desktop%20app-7c3aed" alt="Claude Code plugin + desktop app">
</p>

<p align="center"><a href="README.md">English</a> · <a href="README.ko.md">한국어</a> · <a href="README.ja.md">日本語</a> · <a href="README.zh-CN.md">简体中文</a> · <a href="README.es.md">Español</a> · <a href="README.pt-BR.md">Português</a> · <b>Deutsch</b> · <a href="README.fr.md">Français</a></p>

<p align="center"><a href="https://github.com/nias2734-wq/clock-out/releases/latest">Download</a> · <a href="CHANGELOG.md">Änderungen</a></p>

<p align="center"><img src="docs/demo.gif" width="800" alt="clock-out demo"></p>

> Diese Seite ist eine Einführung. Die vollständige Dokumentation steht im englischen <a href="README.md">README</a>.

Du nutzt Claude Code im Terminal, in VS Code, JetBrains oder Cursor? Ein dort geplanter Job („jede Nacht um 21 Uhr bauen") lebt nur in dieser Sitzung: Schließt du das Fenster, stoppt er still, und die Claude-App zeigt ihn nie an.

clock-out erledigt zwei Dinge für dich:

- **Deine Jobs laufen, wenn du schon weg bist.** Es sammelt die Jobs aller Sitzungen an einem Ort und weckt eine gestoppte Sitzung kurz bevor ihr Job fällig ist.
- **Du bestimmst, wann die 5-Stunden-Nutzung zurückgesetzt wird.** Claudes 5-Stunden-Fenster beginnt mit deiner ersten Nachricht des Tages, also fällt der Reset jeden Tag anders – oft mitten am Nachmittag, genau wenn du ihn brauchst. Lege die Zeiten fest (zum Beispiel 13:00 nach der Mittagspause und 18:00 zum Feierabend), und clock-out sorgt dafür: Der Nachmittag beginnt bei 0 %, und die nächtlichen Jobs bekommen ihre eigenen frischen 5 Stunden.

![Statusleiste](docs/screenshots/statusbar.png)

![Job-Panel](docs/screenshots/schedule.png)

## Bestimme, wann die Nutzung zurückgesetzt wird

Claudes Nutzung wird in 5-Stunden-Fenstern gezählt. Ein Fenster öffnet zur vollen Stunde des ersten Aufrufs und wird 5 Stunden später zurückgesetzt. Ohne Plan fällt der Reset dorthin, wo dein Tag zufällig begann.

| Dein Tag | Fenster geöffnet durch | Reset |
| --- | --- | --- |
| Erste Nachricht um 09:20 | 09:20 | **14:00** — Limit am späten Vormittag erreicht, Warten bis zum Nachmittag |
| clock-out, Standard-Arbeitszeit | Ping um 08:05 | **13:00** (Ende der Mittagspause) und **18:00** (Feierabend) |

**So funktioniert es** — für jede gewünschte Reset-Zeit sendet die App 5 Stunden vorher, fünf nach der vollen Stunde, einen winzigen Aufruf (`claude -p ok --model haiku`, den *Ausrichtungs-Ping*). Dieser Aufruf öffnet das Fenster zu dieser Stunde, sodass es genau zu deiner Zeit endet. Der Ping verbraucht kaum Nutzung.

**Du wählst die Zeiten** — unter **Settings → Work hours and token resets**:

- **Auto** — Ende der Mittagspause und 5 Stunden später (13:00 und 18:00 bei 09:00–18:00 und Pause 12:00–13:00; Pings um 08:05 und 13:05).
- **Choose** — beliebige volle Stunden selbst festlegen. Ein Reset weniger als 5 Stunden nach dem vorherigen ist nicht möglich und wird durchgestrichen.

**Schützt den Plan** — eine 24-Stunden-Zeitleiste zeigt Fenster, Resets, Pings (⚡) und deine Jobs. Stunden, in denen ein Job den Reset verschieben würde, sind rot; das Plugin lehnt einen neuen Job in diesen Stunden einmal ab und nennt den Grund und die unbedenklichen Stunden (eine erneute Anfrage innerhalb von 30 Minuten wird angenommen).

![Arbeitszeit und Token-Resets](docs/screenshots/settings-timeline.png)

Der PC muss zur Ping-Zeit eingeschaltet sein (die Schaltfläche **Turn sleep off** im setup check hilft).

## Funktionen

- **Die Jobs aller Sitzungen in einem Fenster** — nächster Lauf, Tage bis zum 7-Tage-Ablauf und letztes Ergebnis (✓/✗)
- **Weckt gestoppte Sitzungen** — 10 Minuten vor einem Job im Hintergrund fortgesetzt (`claude --bg --resume`)
- **Erneuert vor dem 7-Tage-Ablauf** — wiederkehrende Jobs laufen nach 7 Tagen ab; sie werden 24 Stunden vorher neu angelegt
- **Ausführungsart** — Quiet · Notify · Open on screen, pro Job
- **Statusleiste immer im Vordergrund** — Nutzung und nächster Job in einer Zeile; verschieben, einklappen oder in den Infobereich ausblenden
- **Remote-Jobsitzung** — nach Feierabend Jobs in der Claude-Mobile-App oder auf claude.ai/code ansehen und Anweisungen geben

## Schnellstart

1. Lade `clock-out-setup-x.y.z.exe` von [Releases](https://github.com/nias2734-wq/clock-out/releases/latest) herunter und starte es.
2. Klicke in der folgenden **setup check** auf die Schaltfläche jedes roten Eintrags – meist reicht **Install plugin**.
3. Öffne eine neue Claude-Code-Sitzung und plane wie gewohnt, z. B. `"jeden Tag um 21:03 develop pullen"`. Schließe die Sitzung – die App weckt sie vor dem Job.
4. Öffne **Settings → Work hours and token resets**, trage deine Arbeitszeit ein und lass **Auto** oder wähle mit **Choose** deine Reset-Zeiten. Ab dem nächsten Tag wird die Nutzung zu diesen Zeiten zurückgesetzt.

Das Installationsprogramm ist nicht signiert, daher warnt Windows SmartScreen einmal: **Weitere Informationen (More info) → Trotzdem ausführen (Run anyway)**.

## Voraussetzungen

- **Windows 10 · 11**
- **Claude Code CLI**, installiert und angemeldet (native Version, `claude.exe`)
- Für die Remote-Funktionen ein Claude-Abo, das Remote Control auf claude.ai nutzen kann.

## Lizenz

[MIT](LICENSE)
