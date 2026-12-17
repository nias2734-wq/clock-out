<!-- scripts/readme-i18n.py 가 만든 파일 · 고칠 때는 스크립트를 고치고 다시 실행 -->
<p align="center">
  <img src="app/resources/icon.png" width="128" height="128" alt="clock-out ícone">
</p>

<h1 align="center">clock-out</h1>

<p align="center"><b>Encerre o expediente. Suas tarefas agendadas do Claude Code continuam rodando, e você escolhe quando o uso é zerado.</b></p>

<p align="center">
  <a href="LICENSE"><img src="https://img.shields.io/badge/license-MIT-blue.svg" alt="License: MIT"></a>
  <a href="https://github.com/nias2734-wq/clock-out/releases/latest"><img src="https://img.shields.io/github/v/release/nias2734-wq/clock-out?sort=semver&label=release" alt="release"></a>
  <img src="https://img.shields.io/badge/platform-Windows%2010%20%7C%2011-0078D6?logo=windows" alt="Windows 10 | 11">
  <img src="https://img.shields.io/badge/Claude%20Code-plugin%20%2B%20desktop%20app-7c3aed" alt="Claude Code plugin + desktop app">
</p>

<p align="center"><a href="README.md">English</a> · <a href="README.ko.md">한국어</a> · <a href="README.ja.md">日本語</a> · <a href="README.zh-CN.md">简体中文</a> · <a href="README.es.md">Español</a> · <b>Português</b> · <a href="README.de.md">Deutsch</a> · <a href="README.fr.md">Français</a></p>

<p align="center"><a href="https://github.com/nias2734-wq/clock-out/releases/latest">Baixar</a> · <a href="CHANGELOG.md">Mudanças</a></p>

<p align="center"><img src="docs/demo.gif" width="800" alt="clock-out demo"></p>

> Esta página é uma introdução. A documentação completa está no <a href="README.md">README</a> em inglês.

Usa o Claude Code no terminal, VS Code, JetBrains ou Cursor? Uma tarefa agendada ali ("compile toda noite às 9") só existe dentro daquela sessão: feche a janela e ela para em silêncio, e o app do Claude nunca a mostra.

O clock-out faz duas coisas por você:

- **Suas tarefas rodam depois que você sai.** Ele reúne as tarefas de todas as sessões em um só lugar e acorda uma sessão parada pouco antes da hora da tarefa.
- **Você escolhe quando o uso de 5 horas é zerado.** A janela de uso de 5 horas do Claude começa com a sua primeira mensagem do dia, então o reset cai num horário diferente todo dia, muitas vezes no meio da tarde, justo quando você precisa. Escolha os horários (por exemplo 13:00 depois do almoço e 18:00 na saída) e o clock-out faz acontecer: a tarde começa em 0 % e as tarefas noturnas ganham 5 horas novas só para elas.

![barra de status](docs/screenshots/statusbar.png)

![painel de tarefas](docs/screenshots/schedule.png)

## Escolha quando o uso é zerado

O uso do Claude se acumula em janelas de 5 horas. Uma janela abre na hora cheia da primeira chamada e é zerada 5 horas depois. Sem um plano, o reset cai onde o seu dia começou.

| Seu dia | Janela aberta por | Reset |
| --- | --- | --- |
| Primeira mensagem às 09:20 | 09:20 | **14:00** — limite atingido no fim da manhã, espera até a tarde |
| clock-out, horário padrão | ping às 08:05 | **13:00** (fim do almoço) e **18:00** (fim do expediente) |

**Como funciona** — para cada horário de reset desejado, o app envia uma chamada mínima (`claude -p ok --model haiku`, o *ping de alinhamento*) 5 horas antes, aos cinco minutos da hora. Essa chamada abre a janela naquela hora, então ela termina exatamente no horário escolhido. O ping quase não consome uso.

**Você escolhe os horários** — em **Settings → Work hours and token resets**:

- **Auto** — o fim do almoço e 5 horas depois (13:00 e 18:00 com 09:00–18:00 e almoço 12:00–13:00; pings às 08:05 e 13:05).
- **Choose** — escolha as horas cheias que quiser. Um reset a menos de 5 horas do anterior não pode acontecer e aparece riscado.

**Protege o plano** — uma linha do tempo de 24 horas mostra as janelas, os resets, os pings (⚡) e suas tarefas. Horários em que uma tarefa empurraria o reset aparecem em vermelho, e o plugin recusa uma vez uma nova tarefa nesses horários, explicando o motivo e quais horários são seguros (pedir de novo em 30 minutos cria a tarefa).

![horário de trabalho e resets de tokens](docs/screenshots/settings-timeline.png)

O PC precisa estar ligado na hora do ping (o botão **Turn sleep off** do setup check ajuda).

## Recursos

- **As tarefas de todas as sessões em uma janela** — próxima execução, dias até expirar em 7 dias e último resultado (✓/✗)
- **Acorda sessões paradas** — 10 minutos antes de uma tarefa, retoma a sessão em segundo plano (`claude --bg --resume`)
- **Renova antes de expirar em 7 dias** — tarefas recorrentes expiram em 7 dias; são recriadas 24 horas antes
- **Modo de execução** — Quiet · Notify · Open on screen, por tarefa
- **Barra de status sempre visível** — uso e próxima tarefa em uma linha; pode arrastar, recolher ou esconder na bandeja
- **Sessão remota de tarefas** — depois do expediente, veja e dê instruções às tarefas pelo app do Claude no celular ou em claude.ai/code

## Começo rápido

1. Baixe `clock-out-setup-x.y.z.exe` em [Releases](https://github.com/nias2734-wq/clock-out/releases/latest) e execute.
2. Na **setup check** que abre, clique no botão de cada item em vermelho; normalmente basta **Install plugin**.
3. Abra uma nova sessão do Claude Code e agende como sempre, por exemplo `"faça pull da develop todo dia às 21:03"`. Feche a sessão: o app a acorda antes da tarefa.
4. Abra **Settings → Work hours and token resets**, informe seu horário e mantenha **Auto** ou use **Choose** para escolher seus horários de reset. A partir do dia seguinte, o uso é zerado nesses horários.

O instalador não tem assinatura de código, então o Windows SmartScreen avisa uma vez: escolha **Mais informações (More info) → Executar assim mesmo (Run anyway)**.

## Requisitos

- **Windows 10 · 11**
- **Claude Code CLI** instalado e com login feito (versão nativa, `claude.exe`)
- Para os recursos remotos, uma assinatura do Claude que permita Remote Control em claude.ai.

## Licença

[MIT](LICENSE)
