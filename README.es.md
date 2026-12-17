<!-- scripts/readme-i18n.py 가 만든 파일 · 고칠 때는 스크립트를 고치고 다시 실행 -->
<p align="center">
  <img src="app/resources/icon.png" width="128" height="128" alt="clock-out icono">
</p>

<h1 align="center">clock-out</h1>

<p align="center"><b>Termina tu jornada. Tus tareas programadas de Claude Code siguen funcionando, y tú eliges cuándo se reinicia el uso.</b></p>

<p align="center">
  <a href="LICENSE"><img src="https://img.shields.io/badge/license-MIT-blue.svg" alt="License: MIT"></a>
  <a href="https://github.com/nias2734-wq/clock-out/releases/latest"><img src="https://img.shields.io/github/v/release/nias2734-wq/clock-out?sort=semver&label=release" alt="release"></a>
  <img src="https://img.shields.io/badge/platform-Windows%2010%20%7C%2011-0078D6?logo=windows" alt="Windows 10 | 11">
  <img src="https://img.shields.io/badge/Claude%20Code-plugin%20%2B%20desktop%20app-7c3aed" alt="Claude Code plugin + desktop app">
</p>

<p align="center"><a href="README.md">English</a> · <a href="README.ko.md">한국어</a> · <a href="README.ja.md">日本語</a> · <a href="README.zh-CN.md">简体中文</a> · <b>Español</b> · <a href="README.pt-BR.md">Português</a> · <a href="README.de.md">Deutsch</a> · <a href="README.fr.md">Français</a></p>

<p align="center"><a href="https://github.com/nias2734-wq/clock-out/releases/latest">Descargar</a> · <a href="CHANGELOG.md">Cambios</a></p>

<p align="center"><img src="docs/demo.gif" width="800" alt="clock-out demo"></p>

> Esta página es una introducción. La documentación completa está en el <a href="README.md">README</a> en inglés.

¿Usas Claude Code en una terminal, VS Code, JetBrains o Cursor? Una tarea que programas ahí ("compila cada noche a las 9") solo vive dentro de esa sesión: cierras la ventana y se detiene en silencio, y la app de Claude nunca la muestra.

clock-out hace dos cosas por ti:

- **Tus tareas se ejecutan cuando ya te has ido.** Reúne las tareas de todas las sesiones en un solo lugar y despierta una sesión detenida justo antes de que toque su tarea.
- **Tú eliges cuándo se reinicia el uso de 5 horas.** La ventana de uso de 5 horas de Claude empieza con tu primer mensaje del día, así que el reinicio cae a una hora distinta cada día, a menudo a media tarde, justo cuando más lo necesitas. Elige las horas (por ejemplo 13:00 tras la comida y 18:00 al salir) y clock-out hace que ocurra: empiezas la tarde al 0 % y las tareas nocturnas tienen sus propias 5 horas nuevas.

![barra de estado](docs/screenshots/statusbar.png)

![panel de tareas](docs/screenshots/schedule.png)

## Elige cuándo se reinicia el uso

El uso de Claude se acumula en ventanas de 5 horas. Una ventana se abre en la hora en punto de la primera llamada y se reinicia 5 horas después. Sin un plan, el reinicio cae donde empezó tu día.

| Tu día | Ventana abierta por | Reinicio |
| --- | --- | --- |
| Primer mensaje a las 09:20 | 09:20 | **14:00** — límite alcanzado a media mañana y espera hasta la tarde |
| clock-out, horario por defecto | ping a las 08:05 | **13:00** (fin de la comida) y **18:00** (fin de la jornada) |

**Cómo funciona** — por cada hora de reinicio que quieras, la app envía una llamada mínima (`claude -p ok --model haiku`, el *ping de alineación*) 5 horas antes, a y cinco. Esa llamada abre la ventana en esa hora, así que termina justo a la hora elegida. El ping apenas consume uso.

**Tú eliges las horas** — en **Settings → Work hours and token resets**:

- **Auto** — el fin de la comida y 5 horas después (13:00 y 18:00 con 09:00–18:00 y comida 12:00–13:00; pings a las 08:05 y 13:05).
- **Choose** — escoge las horas en punto que quieras. Un reinicio a menos de 5 horas del anterior no puede ocurrir y aparece tachado.

**Protege el plan** — una línea de tiempo de 24 horas dibuja las ventanas, los reinicios, los pings (⚡) y tus tareas. Las horas en que una tarea movería tu reinicio aparecen en rojo, y el plugin rechaza una vez una tarea nueva en esas horas, explicando el motivo y qué horas son seguras (si lo pides de nuevo en 30 minutos, se crea).

![horario y reinicios de tokens](docs/screenshots/settings-timeline.png)

El PC debe estar encendido a la hora del ping (el botón **Turn sleep off** del setup check ayuda).

## Funciones

- **Las tareas de todas las sesiones en una ventana** — próxima ejecución, días hasta la caducidad de 7 días y último resultado (✓/✗)
- **Despierta sesiones detenidas** — 10 minutos antes de una tarea, la reanuda en segundo plano (`claude --bg --resume`)
- **Renueva antes de la caducidad de 7 días** — las tareas recurrentes caducan a los 7 días; se vuelven a crear 24 horas antes
- **Modo de ejecución** — Quiet · Notify · Open on screen, por tarea
- **Barra de estado siempre visible** — uso y próxima tarea en una línea; se puede arrastrar, plegar u ocultar en la bandeja
- **Sesión remota de tareas** — tras la jornada, revisa y da instrucciones a tus tareas desde la app móvil de Claude o claude.ai/code

## Inicio rápido

1. Descarga `clock-out-setup-x.y.z.exe` de [Releases](https://github.com/nias2734-wq/clock-out/releases/latest) y ejecútalo.
2. En la **setup check** que se abre, pulsa el botón de cada elemento en rojo; normalmente basta con **Install plugin**.
3. Abre una nueva sesión de Claude Code y programa como siempre, por ejemplo `"haz pull de develop cada día a las 21:03"`. Cierra la sesión: la app la despierta antes de la tarea.
4. Abre **Settings → Work hours and token resets**, introduce tu horario y deja **Auto** o usa **Choose** para elegir tus horas de reinicio. Desde el día siguiente, el uso se reinicia a esas horas.

El instalador no está firmado, así que Windows SmartScreen avisa una vez: elige **Más información (More info) → Ejecutar de todas formas (Run anyway)**.

## Requisitos

- **Windows 10 · 11**
- **Claude Code CLI** instalado y con sesión iniciada (versión nativa, `claude.exe`)
- Para las funciones remotas, una suscripción de Claude que permita Remote Control en claude.ai.

## Licencia

[MIT](LICENSE)
