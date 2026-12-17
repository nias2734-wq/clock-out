# 언어별 소개 README 를 만든다: python scripts/readme-i18n.py (저장소 루트에서)
# README.md(영어 전체) · README.ko.md(한국어 전체)는 손으로 쓰고, 나머지 언어는 이 스크립트의 문장으로 같은 틀을 채운다.
# 언어 전환 줄(LANGS)은 모든 README 맨 위에 같은 순서로 들어간다 → 언어를 늘리면 README.md · README.ko.md 의 전환 줄도 함께 고칠 것.
import os

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
REPO = 'https://github.com/nias2734-wq/clock-out'

# (파일, 표시 이름) — README.md · README.ko.md 의 전환 줄과 같은 순서
LANGS = [
    ('README.md', 'English'), ('README.ko.md', '한국어'), ('README.ja.md', '日本語'), ('README.zh-CN.md', '简体中文'),
    ('README.es.md', 'Español'), ('README.pt-BR.md', 'Português'), ('README.de.md', 'Deutsch'), ('README.fr.md', 'Français'),
]

T = {
    'ja': {
        'tagline': '退勤しましょう。Claude Code の予約ジョブは動き続け、使用量のリセット時刻は自分で決められます。',
        'note': 'このページは紹介です。詳しい説明は英語の <a href="README.md">README</a> にあります。',
        'download': 'ダウンロード', 'changelog': '変更履歴',
        'problem': 'ターミナル、VS Code、JetBrains、Cursor で Claude Code を使っていますか？そこで設定した予約（「毎晩 9 時にビルドして」）はそのセッションの中にしか存在しません。ウィンドウを閉じると黙って止まり、Claude アプリにも表示されません。',
        'two': 'clock-out がしてくれることは 2 つです。',
        'jobs': '**退勤後も予約が動きます。** すべてのセッションの予約を 1 か所に集め、止まったセッションを予約時刻の直前に起こします。',
        'reset': '**5 時間の使用量がリセットされる時刻を自分で決められます。** Claude の 5 時間の使用量ウィンドウは、その日の最初のメッセージの時刻で始まるため、リセット時刻は毎日ばらばらです。午後の忙しい時間に上限に達して待つことになりがちです。リセット時刻（例：昼休み明けの 13:00 と退勤の 18:00）を決めておけば、clock-out がその時刻にリセットされるよう合わせます。午後の仕事は 0 % から始まり、夜間の予約は別の新しい 5 時間を使えます。',
        'h_reset': '使用量のリセット時刻を決める',
        'reset_intro': 'Claude の使用量は 5 時間単位のウィンドウで積み上がります。ウィンドウは最初の呼び出しがあった時刻の正時に開き、5 時間後にリセットされます。何もしなければ、リセット時刻はその日の始まり方で決まります。',
        'th': ('1 日の始まり', 'ウィンドウを開いた呼び出し', 'リセット'),
        'row1': ('09:20 に最初のメッセージ', '09:20', '**14:00** — 午前中に上限に達すると午後 2 時まで待つ'),
        'row2': ('clock-out、標準の勤務時間', '08:05 の ping', '**13:00**（昼休み明け）· **18:00**（退勤）'),
        'how': '**仕組み** — 決めたリセット時刻ごとに、その 5 時間前の正時 5 分に、ごく小さな呼び出し（`claude -p ok --model haiku`、*整列 ping*）を 1 回送ります。この呼び出しがその正時にウィンドウを開くので、ウィンドウはちょうど決めた時刻に終わります。ping が使う使用量はごくわずかです。',
        'choose': '**時刻は自分で決めます** — **Settings → Work hours and token resets** で',
        'auto': '**Auto** — 昼休み明けとその 5 時間後（勤務 09:00–18:00、昼休み 12:00–13:00 なら 13:00 · 18:00、ping は 08:05 · 13:05）',
        'manual': '**Choose** — 好きな正時を選んで追加。前のリセットから 5 時間未満の時刻は起こり得ないため、取り消し線で表示されます。',
        'guard': '**計画を守ります** — 24 時間のタイムラインに 5 時間ウィンドウ、リセット時刻、ping（⚡）、予約が描かれます。リセットをずらしてしまう予約は赤く表示され、プラグインはその時間帯の新しい予約を一度だけ断り、理由と影響のない時間帯を伝えます（30 分以内にもう一度頼むと登録されます）。',
        'pc_on': 'ping の時刻に PC が起動している必要があります（setup check の **Turn sleep off** を使ってください）。',
        'h_features': '主な機能',
        'features': [
            '**全セッションの予約を 1 つの画面に** — 次の実行時刻、7 日の期限までの日数、直前の結果（✓/✗）',
            '**止まったセッションを起こす** — 予約の 10 分前にバックグラウンドで再開（`claude --bg --resume`）',
            '**7 日の期限前に更新** — 繰り返しの予約は作成から 7 日で消えるため、24 時間前に掛け直します',
            '**実行方法** — Quiet · Notify · Open on screen を予約ごとに選べます',
            '**常に最前面のステータスバー** — 使用量と次の予約を 1 行で。ドラッグ、折りたたみ、トレイに隠すことができます',
            '**リモート予約作業セッション** — 退勤後にスマホの Claude アプリや claude.ai/code から予約を確認し、指示できます',
        ],
        'h_quick': 'クイックスタート',
        'quick': [
            f'[Releases]({REPO}/releases/latest) から `clock-out-setup-x.y.z.exe` をダウンロードして実行します。',
            '続いて開く **setup check** で、赤い項目のボタンを押します。たいていは **Install plugin** だけです。',
            'Claude Code のセッションを新しく開き、いつもどおり予約します。例：`"毎日 21:03 に develop を pull して"`。セッションを閉じても、予約時刻の前にアプリが起こします。',
            '**Settings → Work hours and token resets** で勤務時間を入れ、**Auto** のままにするか、**Choose** でリセット時刻を選びます。翌日からその時刻に使用量がリセットされます。',
        ],
        'smartscreen': 'インストーラーにはコード署名がないため、Windows SmartScreen の警告が一度出ます。**詳細情報 (More info) → 実行 (Run anyway)** を選んでください。',
        'h_req': '動作環境',
        'req': [
            '**Windows 10 · 11**',
            '**Claude Code CLI**（インストールしてサインイン済み、ネイティブ版 `claude.exe`）',
            'リモート機能には、claude.ai の Remote Control が使える Claude のプランが必要です。',
        ],
        'h_license': 'ライセンス', 'license': '[MIT](LICENSE)',
        'alt': ('ステータスバー', '予約パネル', '勤務時間とトークンのリセット', 'アイコン'),
    },
    'zh-CN': {
        'tagline': '下班吧。Claude Code 的定时任务照常运行，用量重置时间由你决定。',
        'note': '本页是简介。完整文档请看英文 <a href="README.md">README</a>。',
        'download': '下载', 'changelog': '更新日志',
        'problem': '你在终端、VS Code、JetBrains 或 Cursor 里用 Claude Code 吗？在那里设置的定时任务（"每晚 9 点构建"）只存在于那个会话中：关掉窗口它就会悄悄停止，Claude 应用里也看不到。',
        'two': 'clock-out 为你做两件事：',
        'jobs': '**下班后任务照常运行。** 把所有会话的定时任务集中到一处，并在任务到点前唤醒已停止的会话。',
        'reset': '**5 小时用量的重置时间由你决定。** Claude 的 5 小时用量窗口从当天第一条消息的时间开始，所以每天的重置时间都不固定，常常在下午最忙的时候用完额度只能等待。设定好重置时间（例如午休结束的 13:00 和下班的 18:00），clock-out 会让用量恰好在那时重置：下午工作从 0 % 开始，夜间任务另用一段全新的 5 小时。',
        'h_reset': '自定义用量重置时间',
        'reset_intro': 'Claude 的用量按 5 小时窗口累计。窗口在第一次调用所在的整点开启，5 小时后重置。不加干预时，重置时间取决于你当天何时开始工作。',
        'th': ('一天的开始', '开启窗口的调用', '重置'),
        'row1': ('09:20 发出第一条消息', '09:20', '**14:00** — 上午用完额度，要等到下午 2 点'),
        'row2': ('clock-out，默认工作时间', '08:05 的 ping', '**13:00**（午休结束）· **18:00**（下班）'),
        'how': '**原理** — 对你设定的每个重置时间，在它之前 5 小时的整点过 5 分发送一次极小的调用（`claude -p ok --model haiku`，即*对齐 ping*）。这次调用在该整点开启窗口，于是窗口正好在你设定的时间结束。ping 几乎不消耗用量。',
        'choose': '**时间由你选择** — 在 **Settings → Work hours and token resets** 中：',
        'auto': '**Auto** — 午休结束及其 5 小时后（工作 09:00–18:00、午休 12:00–13:00 时为 13:00 · 18:00，ping 在 08:05 · 13:05）',
        'manual': '**Choose** — 自选整点添加。距上一次重置不足 5 小时的时间不可能发生，会以删除线显示。',
        'guard': '**守住计划** — 24 小时时间线上画出 5 小时窗口、重置时间、ping（⚡）和定时任务。会推迟重置的任务显示为红色；插件会拒绝一次在这些时段新建的任务，并说明原因和不受影响的时段（30 分钟内再次请求即可创建）。',
        'pc_on': 'ping 时电脑必须处于开机状态（可使用setup check 中的 **Turn sleep off**）。',
        'h_features': '主要功能',
        'features': [
            '**所有会话的定时任务一屏可见** — 下次运行时间、距 7 天过期的天数、上次结果（✓/✗）',
            '**唤醒已停止的会话** — 任务前 10 分钟在后台恢复（`claude --bg --resume`）',
            '**在 7 天过期前续期** — 循环任务创建 7 天后会失效，提前 24 小时自动重新创建',
            '**运行方式** — Quiet · Notify · Open on screen，可按任务选择',
            '**始终置顶的状态栏** — 一行显示用量和下一个任务，可拖动、折叠、隐藏到托盘',
            '**远程任务会话** — 下班后在手机 Claude 应用或 claude.ai/code 上查看任务并下达指令',
        ],
        'h_quick': '快速开始',
        'quick': [
            f'从 [Releases]({REPO}/releases/latest) 下载 `clock-out-setup-x.y.z.exe` 并运行。',
            '在随后打开的 **setup check** 中，点击红色项目的按钮，通常只需 **Install plugin**。',
            '新开一个 Claude Code 会话，照常创建定时任务，例如 `"每天 21:03 pull develop"`。关闭会话后，应用会在任务前唤醒它。',
            '在 **Settings → Work hours and token resets** 中填写工作时间，保留 **Auto**，或用 **Choose** 选择重置时间。从第二天起，用量会在这些时间重置。',
        ],
        'smartscreen': '安装程序没有代码签名，Windows SmartScreen 会提示一次，请选择 **更多信息 (More info) → 仍要运行 (Run anyway)**。',
        'h_req': '系统要求',
        'req': [
            '**Windows 10 · 11**',
            '**Claude Code CLI**（已安装并登录，原生版 `claude.exe`）',
            '远程功能需要可以在 claude.ai 使用 Remote Control 的 Claude 订阅。',
        ],
        'h_license': '许可证', 'license': '[MIT](LICENSE)',
        'alt': ('状态栏', '任务面板', '工作时间与令牌重置', '图标'),
    },
    'es': {
        'tagline': 'Termina tu jornada. Tus tareas programadas de Claude Code siguen funcionando, y tú eliges cuándo se reinicia el uso.',
        'note': 'Esta página es una introducción. La documentación completa está en el <a href="README.md">README</a> en inglés.',
        'download': 'Descargar', 'changelog': 'Cambios',
        'problem': '¿Usas Claude Code en una terminal, VS Code, JetBrains o Cursor? Una tarea que programas ahí ("compila cada noche a las 9") solo vive dentro de esa sesión: cierras la ventana y se detiene en silencio, y la app de Claude nunca la muestra.',
        'two': 'clock-out hace dos cosas por ti:',
        'jobs': '**Tus tareas se ejecutan cuando ya te has ido.** Reúne las tareas de todas las sesiones en un solo lugar y despierta una sesión detenida justo antes de que toque su tarea.',
        'reset': '**Tú eliges cuándo se reinicia el uso de 5 horas.** La ventana de uso de 5 horas de Claude empieza con tu primer mensaje del día, así que el reinicio cae a una hora distinta cada día, a menudo a media tarde, justo cuando más lo necesitas. Elige las horas (por ejemplo 13:00 tras la comida y 18:00 al salir) y clock-out hace que ocurra: empiezas la tarde al 0 % y las tareas nocturnas tienen sus propias 5 horas nuevas.',
        'h_reset': 'Elige cuándo se reinicia el uso',
        'reset_intro': 'El uso de Claude se acumula en ventanas de 5 horas. Una ventana se abre en la hora en punto de la primera llamada y se reinicia 5 horas después. Sin un plan, el reinicio cae donde empezó tu día.',
        'th': ('Tu día', 'Ventana abierta por', 'Reinicio'),
        'row1': ('Primer mensaje a las 09:20', '09:20', '**14:00** — límite alcanzado a media mañana y espera hasta la tarde'),
        'row2': ('clock-out, horario por defecto', 'ping a las 08:05', '**13:00** (fin de la comida) y **18:00** (fin de la jornada)'),
        'how': '**Cómo funciona** — por cada hora de reinicio que quieras, la app envía una llamada mínima (`claude -p ok --model haiku`, el *ping de alineación*) 5 horas antes, a y cinco. Esa llamada abre la ventana en esa hora, así que termina justo a la hora elegida. El ping apenas consume uso.',
        'choose': '**Tú eliges las horas** — en **Settings → Work hours and token resets**:',
        'auto': '**Auto** — el fin de la comida y 5 horas después (13:00 y 18:00 con 09:00–18:00 y comida 12:00–13:00; pings a las 08:05 y 13:05).',
        'manual': '**Choose** — escoge las horas en punto que quieras. Un reinicio a menos de 5 horas del anterior no puede ocurrir y aparece tachado.',
        'guard': '**Protege el plan** — una línea de tiempo de 24 horas dibuja las ventanas, los reinicios, los pings (⚡) y tus tareas. Las horas en que una tarea movería tu reinicio aparecen en rojo, y el plugin rechaza una vez una tarea nueva en esas horas, explicando el motivo y qué horas son seguras (si lo pides de nuevo en 30 minutos, se crea).',
        'pc_on': 'El PC debe estar encendido a la hora del ping (el botón **Turn sleep off** del setup check ayuda).',
        'h_features': 'Funciones',
        'features': [
            '**Las tareas de todas las sesiones en una ventana** — próxima ejecución, días hasta la caducidad de 7 días y último resultado (✓/✗)',
            '**Despierta sesiones detenidas** — 10 minutos antes de una tarea, la reanuda en segundo plano (`claude --bg --resume`)',
            '**Renueva antes de la caducidad de 7 días** — las tareas recurrentes caducan a los 7 días; se vuelven a crear 24 horas antes',
            '**Modo de ejecución** — Quiet · Notify · Open on screen, por tarea',
            '**Barra de estado siempre visible** — uso y próxima tarea en una línea; se puede arrastrar, plegar u ocultar en la bandeja',
            '**Sesión remota de tareas** — tras la jornada, revisa y da instrucciones a tus tareas desde la app móvil de Claude o claude.ai/code',
        ],
        'h_quick': 'Inicio rápido',
        'quick': [
            f'Descarga `clock-out-setup-x.y.z.exe` de [Releases]({REPO}/releases/latest) y ejecútalo.',
            'En la **setup check** que se abre, pulsa el botón de cada elemento en rojo; normalmente basta con **Install plugin**.',
            'Abre una nueva sesión de Claude Code y programa como siempre, por ejemplo `"haz pull de develop cada día a las 21:03"`. Cierra la sesión: la app la despierta antes de la tarea.',
            'Abre **Settings → Work hours and token resets**, introduce tu horario y deja **Auto** o usa **Choose** para elegir tus horas de reinicio. Desde el día siguiente, el uso se reinicia a esas horas.',
        ],
        'smartscreen': 'El instalador no está firmado, así que Windows SmartScreen avisa una vez: elige **Más información (More info) → Ejecutar de todas formas (Run anyway)**.',
        'h_req': 'Requisitos',
        'req': [
            '**Windows 10 · 11**',
            '**Claude Code CLI** instalado y con sesión iniciada (versión nativa, `claude.exe`)',
            'Para las funciones remotas, una suscripción de Claude que permita Remote Control en claude.ai.',
        ],
        'h_license': 'Licencia', 'license': '[MIT](LICENSE)',
        'alt': ('barra de estado', 'panel de tareas', 'horario y reinicios de tokens', 'icono'),
    },
    'pt-BR': {
        'tagline': 'Encerre o expediente. Suas tarefas agendadas do Claude Code continuam rodando, e você escolhe quando o uso é zerado.',
        'note': 'Esta página é uma introdução. A documentação completa está no <a href="README.md">README</a> em inglês.',
        'download': 'Baixar', 'changelog': 'Mudanças',
        'problem': 'Usa o Claude Code no terminal, VS Code, JetBrains ou Cursor? Uma tarefa agendada ali ("compile toda noite às 9") só existe dentro daquela sessão: feche a janela e ela para em silêncio, e o app do Claude nunca a mostra.',
        'two': 'O clock-out faz duas coisas por você:',
        'jobs': '**Suas tarefas rodam depois que você sai.** Ele reúne as tarefas de todas as sessões em um só lugar e acorda uma sessão parada pouco antes da hora da tarefa.',
        'reset': '**Você escolhe quando o uso de 5 horas é zerado.** A janela de uso de 5 horas do Claude começa com a sua primeira mensagem do dia, então o reset cai num horário diferente todo dia, muitas vezes no meio da tarde, justo quando você precisa. Escolha os horários (por exemplo 13:00 depois do almoço e 18:00 na saída) e o clock-out faz acontecer: a tarde começa em 0 % e as tarefas noturnas ganham 5 horas novas só para elas.',
        'h_reset': 'Escolha quando o uso é zerado',
        'reset_intro': 'O uso do Claude se acumula em janelas de 5 horas. Uma janela abre na hora cheia da primeira chamada e é zerada 5 horas depois. Sem um plano, o reset cai onde o seu dia começou.',
        'th': ('Seu dia', 'Janela aberta por', 'Reset'),
        'row1': ('Primeira mensagem às 09:20', '09:20', '**14:00** — limite atingido no fim da manhã, espera até a tarde'),
        'row2': ('clock-out, horário padrão', 'ping às 08:05', '**13:00** (fim do almoço) e **18:00** (fim do expediente)'),
        'how': '**Como funciona** — para cada horário de reset desejado, o app envia uma chamada mínima (`claude -p ok --model haiku`, o *ping de alinhamento*) 5 horas antes, aos cinco minutos da hora. Essa chamada abre a janela naquela hora, então ela termina exatamente no horário escolhido. O ping quase não consome uso.',
        'choose': '**Você escolhe os horários** — em **Settings → Work hours and token resets**:',
        'auto': '**Auto** — o fim do almoço e 5 horas depois (13:00 e 18:00 com 09:00–18:00 e almoço 12:00–13:00; pings às 08:05 e 13:05).',
        'manual': '**Choose** — escolha as horas cheias que quiser. Um reset a menos de 5 horas do anterior não pode acontecer e aparece riscado.',
        'guard': '**Protege o plano** — uma linha do tempo de 24 horas mostra as janelas, os resets, os pings (⚡) e suas tarefas. Horários em que uma tarefa empurraria o reset aparecem em vermelho, e o plugin recusa uma vez uma nova tarefa nesses horários, explicando o motivo e quais horários são seguros (pedir de novo em 30 minutos cria a tarefa).',
        'pc_on': 'O PC precisa estar ligado na hora do ping (o botão **Turn sleep off** do setup check ajuda).',
        'h_features': 'Recursos',
        'features': [
            '**As tarefas de todas as sessões em uma janela** — próxima execução, dias até expirar em 7 dias e último resultado (✓/✗)',
            '**Acorda sessões paradas** — 10 minutos antes de uma tarefa, retoma a sessão em segundo plano (`claude --bg --resume`)',
            '**Renova antes de expirar em 7 dias** — tarefas recorrentes expiram em 7 dias; são recriadas 24 horas antes',
            '**Modo de execução** — Quiet · Notify · Open on screen, por tarefa',
            '**Barra de status sempre visível** — uso e próxima tarefa em uma linha; pode arrastar, recolher ou esconder na bandeja',
            '**Sessão remota de tarefas** — depois do expediente, veja e dê instruções às tarefas pelo app do Claude no celular ou em claude.ai/code',
        ],
        'h_quick': 'Começo rápido',
        'quick': [
            f'Baixe `clock-out-setup-x.y.z.exe` em [Releases]({REPO}/releases/latest) e execute.',
            'Na **setup check** que abre, clique no botão de cada item em vermelho; normalmente basta **Install plugin**.',
            'Abra uma nova sessão do Claude Code e agende como sempre, por exemplo `"faça pull da develop todo dia às 21:03"`. Feche a sessão: o app a acorda antes da tarefa.',
            'Abra **Settings → Work hours and token resets**, informe seu horário e mantenha **Auto** ou use **Choose** para escolher seus horários de reset. A partir do dia seguinte, o uso é zerado nesses horários.',
        ],
        'smartscreen': 'O instalador não tem assinatura de código, então o Windows SmartScreen avisa uma vez: escolha **Mais informações (More info) → Executar assim mesmo (Run anyway)**.',
        'h_req': 'Requisitos',
        'req': [
            '**Windows 10 · 11**',
            '**Claude Code CLI** instalado e com login feito (versão nativa, `claude.exe`)',
            'Para os recursos remotos, uma assinatura do Claude que permita Remote Control em claude.ai.',
        ],
        'h_license': 'Licença', 'license': '[MIT](LICENSE)',
        'alt': ('barra de status', 'painel de tarefas', 'horário de trabalho e resets de tokens', 'ícone'),
    },
    'de': {
        'tagline': 'Feierabend. Deine geplanten Claude-Code-Jobs laufen weiter, und du bestimmst, wann die Nutzung zurückgesetzt wird.',
        'note': 'Diese Seite ist eine Einführung. Die vollständige Dokumentation steht im englischen <a href="README.md">README</a>.',
        'download': 'Download', 'changelog': 'Änderungen',
        'problem': 'Du nutzt Claude Code im Terminal, in VS Code, JetBrains oder Cursor? Ein dort geplanter Job („jede Nacht um 21 Uhr bauen") lebt nur in dieser Sitzung: Schließt du das Fenster, stoppt er still, und die Claude-App zeigt ihn nie an.',
        'two': 'clock-out erledigt zwei Dinge für dich:',
        'jobs': '**Deine Jobs laufen, wenn du schon weg bist.** Es sammelt die Jobs aller Sitzungen an einem Ort und weckt eine gestoppte Sitzung kurz bevor ihr Job fällig ist.',
        'reset': '**Du bestimmst, wann die 5-Stunden-Nutzung zurückgesetzt wird.** Claudes 5-Stunden-Fenster beginnt mit deiner ersten Nachricht des Tages, also fällt der Reset jeden Tag anders – oft mitten am Nachmittag, genau wenn du ihn brauchst. Lege die Zeiten fest (zum Beispiel 13:00 nach der Mittagspause und 18:00 zum Feierabend), und clock-out sorgt dafür: Der Nachmittag beginnt bei 0 %, und die nächtlichen Jobs bekommen ihre eigenen frischen 5 Stunden.',
        'h_reset': 'Bestimme, wann die Nutzung zurückgesetzt wird',
        'reset_intro': 'Claudes Nutzung wird in 5-Stunden-Fenstern gezählt. Ein Fenster öffnet zur vollen Stunde des ersten Aufrufs und wird 5 Stunden später zurückgesetzt. Ohne Plan fällt der Reset dorthin, wo dein Tag zufällig begann.',
        'th': ('Dein Tag', 'Fenster geöffnet durch', 'Reset'),
        'row1': ('Erste Nachricht um 09:20', '09:20', '**14:00** — Limit am späten Vormittag erreicht, Warten bis zum Nachmittag'),
        'row2': ('clock-out, Standard-Arbeitszeit', 'Ping um 08:05', '**13:00** (Ende der Mittagspause) und **18:00** (Feierabend)'),
        'how': '**So funktioniert es** — für jede gewünschte Reset-Zeit sendet die App 5 Stunden vorher, fünf nach der vollen Stunde, einen winzigen Aufruf (`claude -p ok --model haiku`, den *Ausrichtungs-Ping*). Dieser Aufruf öffnet das Fenster zu dieser Stunde, sodass es genau zu deiner Zeit endet. Der Ping verbraucht kaum Nutzung.',
        'choose': '**Du wählst die Zeiten** — unter **Settings → Work hours and token resets**:',
        'auto': '**Auto** — Ende der Mittagspause und 5 Stunden später (13:00 und 18:00 bei 09:00–18:00 und Pause 12:00–13:00; Pings um 08:05 und 13:05).',
        'manual': '**Choose** — beliebige volle Stunden selbst festlegen. Ein Reset weniger als 5 Stunden nach dem vorherigen ist nicht möglich und wird durchgestrichen.',
        'guard': '**Schützt den Plan** — eine 24-Stunden-Zeitleiste zeigt Fenster, Resets, Pings (⚡) und deine Jobs. Stunden, in denen ein Job den Reset verschieben würde, sind rot; das Plugin lehnt einen neuen Job in diesen Stunden einmal ab und nennt den Grund und die unbedenklichen Stunden (eine erneute Anfrage innerhalb von 30 Minuten wird angenommen).',
        'pc_on': 'Der PC muss zur Ping-Zeit eingeschaltet sein (die Schaltfläche **Turn sleep off** im setup check hilft).',
        'h_features': 'Funktionen',
        'features': [
            '**Die Jobs aller Sitzungen in einem Fenster** — nächster Lauf, Tage bis zum 7-Tage-Ablauf und letztes Ergebnis (✓/✗)',
            '**Weckt gestoppte Sitzungen** — 10 Minuten vor einem Job im Hintergrund fortgesetzt (`claude --bg --resume`)',
            '**Erneuert vor dem 7-Tage-Ablauf** — wiederkehrende Jobs laufen nach 7 Tagen ab; sie werden 24 Stunden vorher neu angelegt',
            '**Ausführungsart** — Quiet · Notify · Open on screen, pro Job',
            '**Statusleiste immer im Vordergrund** — Nutzung und nächster Job in einer Zeile; verschieben, einklappen oder in den Infobereich ausblenden',
            '**Remote-Jobsitzung** — nach Feierabend Jobs in der Claude-Mobile-App oder auf claude.ai/code ansehen und Anweisungen geben',
        ],
        'h_quick': 'Schnellstart',
        'quick': [
            f'Lade `clock-out-setup-x.y.z.exe` von [Releases]({REPO}/releases/latest) herunter und starte es.',
            'Klicke in der folgenden **setup check** auf die Schaltfläche jedes roten Eintrags – meist reicht **Install plugin**.',
            'Öffne eine neue Claude-Code-Sitzung und plane wie gewohnt, z. B. `"jeden Tag um 21:03 develop pullen"`. Schließe die Sitzung – die App weckt sie vor dem Job.',
            'Öffne **Settings → Work hours and token resets**, trage deine Arbeitszeit ein und lass **Auto** oder wähle mit **Choose** deine Reset-Zeiten. Ab dem nächsten Tag wird die Nutzung zu diesen Zeiten zurückgesetzt.',
        ],
        'smartscreen': 'Das Installationsprogramm ist nicht signiert, daher warnt Windows SmartScreen einmal: **Weitere Informationen (More info) → Trotzdem ausführen (Run anyway)**.',
        'h_req': 'Voraussetzungen',
        'req': [
            '**Windows 10 · 11**',
            '**Claude Code CLI**, installiert und angemeldet (native Version, `claude.exe`)',
            'Für die Remote-Funktionen ein Claude-Abo, das Remote Control auf claude.ai nutzen kann.',
        ],
        'h_license': 'Lizenz', 'license': '[MIT](LICENSE)',
        'alt': ('Statusleiste', 'Job-Panel', 'Arbeitszeit und Token-Resets', 'Symbol'),
    },
    'fr': {
        'tagline': 'Quittez le travail. Vos tâches planifiées Claude Code continuent de tourner, et vous choisissez quand l\'usage est réinitialisé.',
        'note': 'Cette page est une introduction. La documentation complète se trouve dans le <a href="README.md">README</a> en anglais.',
        'download': 'Télécharger', 'changelog': 'Nouveautés',
        'problem': 'Vous utilisez Claude Code dans un terminal, VS Code, JetBrains ou Cursor ? Une tâche planifiée là (« compile chaque soir à 21 h ») ne vit que dans cette session : fermez la fenêtre et elle s\'arrête sans bruit, et l\'app Claude ne l\'affiche jamais.',
        'two': 'clock-out fait deux choses pour vous :',
        'jobs': '**Vos tâches tournent après votre départ.** Il rassemble les tâches de toutes les sessions au même endroit et réveille une session arrêtée juste avant l\'heure de sa tâche.',
        'reset': '**Vous choisissez quand l\'usage sur 5 heures est réinitialisé.** La fenêtre d\'usage de 5 heures de Claude démarre avec votre premier message de la journée : la réinitialisation tombe donc à une heure différente chaque jour, souvent en plein après-midi, au moment où vous en avez besoin. Fixez les heures (par exemple 13:00 après le déjeuner et 18:00 au départ) et clock-out s\'en charge : l\'après-midi commence à 0 %, et les tâches de nuit disposent de leurs propres 5 heures neuves.',
        'h_reset': 'Choisissez quand l\'usage est réinitialisé',
        'reset_intro': 'L\'usage de Claude s\'accumule par fenêtres de 5 heures. Une fenêtre s\'ouvre à l\'heure pile du premier appel et se réinitialise 5 heures plus tard. Sans plan, la réinitialisation tombe là où votre journée a commencé.',
        'th': ('Votre journée', 'Fenêtre ouverte par', 'Réinitialisation'),
        'row1': ('Premier message à 09:20', '09:20', '**14:00** — limite atteinte en fin de matinée, attente jusqu\'à l\'après-midi'),
        'row2': ('clock-out, horaires par défaut', 'ping à 08:05', '**13:00** (fin du déjeuner) et **18:00** (fin de journée)'),
        'how': '**Fonctionnement** — pour chaque heure de réinitialisation voulue, l\'app envoie un tout petit appel (`claude -p ok --model haiku`, le *ping d\'alignement*) 5 heures avant, à l\'heure et cinq. Cet appel ouvre la fenêtre à cette heure-là, qui se termine donc exactement à l\'heure choisie. Le ping ne consomme presque rien.',
        'choose': '**Vous choisissez les heures** — dans **Settings → Work hours and token resets** :',
        'auto': '**Auto** — la fin du déjeuner et 5 heures plus tard (13:00 et 18:00 avec 09:00–18:00 et déjeuner 12:00–13:00 ; pings à 08:05 et 13:05).',
        'manual': '**Choose** — prenez les heures pleines que vous voulez. Une réinitialisation à moins de 5 heures de la précédente est impossible et apparaît barrée.',
        'guard': '**Protège le plan** — une frise de 24 heures montre les fenêtres, les réinitialisations, les pings (⚡) et vos tâches. Les heures où une tâche décalerait votre réinitialisation sont en rouge, et le plugin refuse une fois une nouvelle tâche à ces heures, en donnant la raison et les heures sans effet (redemander dans les 30 minutes la crée).',
        'pc_on': 'Le PC doit être allumé à l\'heure du ping (le bouton **Turn sleep off** du setup check aide).',
        'h_features': 'Fonctionnalités',
        'features': [
            '**Les tâches de toutes les sessions dans une seule fenêtre** — prochaine exécution, jours avant l\'expiration de 7 jours et dernier résultat (✓/✗)',
            '**Réveille les sessions arrêtées** — 10 minutes avant une tâche, la session reprend en arrière-plan (`claude --bg --resume`)',
            '**Renouvelle avant l\'expiration de 7 jours** — les tâches récurrentes expirent au bout de 7 jours ; elles sont recréées 24 heures avant',
            '**Mode d\'exécution** — silencieux · notification · ouvrir à l\'écran, par tâche',
            '**Barre d\'état toujours au premier plan** — usage et prochaine tâche sur une ligne ; déplaçable, repliable, masquable dans la zone de notification',
            '**Session de tâches à distance** — après le travail, consultez vos tâches et donnez des instructions depuis l\'app mobile Claude ou claude.ai/code',
        ],
        'h_quick': 'Démarrage rapide',
        'quick': [
            f'Téléchargez `clock-out-setup-x.y.z.exe` depuis [Releases]({REPO}/releases/latest) et lancez-le.',
            'Dans la **setup check** qui s\'ouvre, cliquez sur le bouton de chaque élément en rouge ; en général **Install plugin** suffit.',
            'Ouvrez une nouvelle session Claude Code et planifiez comme d\'habitude, par exemple `"pull develop tous les jours à 21:03"`. Fermez la session : l\'app la réveille avant la tâche.',
            'Ouvrez **Settings → Work hours and token resets**, saisissez vos horaires et gardez **Auto** ou utilisez **Choose** pour choisir vos heures. Dès le lendemain, l\'usage se réinitialise à ces heures.',
        ],
        'smartscreen': 'L\'installateur n\'est pas signé : Windows SmartScreen avertit une fois. Choisissez **Informations complémentaires (More info) → Exécuter quand même (Run anyway)**.',
        'h_req': 'Prérequis',
        'req': [
            '**Windows 10 · 11**',
            '**Claude Code CLI** installé et connecté (version native, `claude.exe`)',
            'Pour les fonctions à distance, un abonnement Claude qui permet Remote Control sur claude.ai.',
        ],
        'h_license': 'Licence', 'license': '[MIT](LICENSE)',
        'alt': ('barre d\'état', 'panneau des tâches', 'horaires et réinitialisations des tokens', 'icône'),
    },
}


def switcher(current):
    parts = []
    for f, name in LANGS:
        parts.append(f'<b>{name}</b>' if f == current else f'<a href="{f}">{name}</a>')
    return '<p align="center">' + ' · '.join(parts) + '</p>'


def page(code, t):
    f = f'README.{code}.md'
    a = t['alt']
    th, r1, r2 = t['th'], t['row1'], t['row2']
    out = f'''<!-- scripts/readme-i18n.py 가 만든 파일 · 고칠 때는 스크립트를 고치고 다시 실행 -->
<p align="center">
  <img src="app/resources/icon.png" width="128" height="128" alt="clock-out {a[3]}">
</p>

<h1 align="center">clock-out</h1>

<p align="center"><b>{t['tagline']}</b></p>

<p align="center">
  <a href="LICENSE"><img src="https://img.shields.io/badge/license-MIT-blue.svg" alt="License: MIT"></a>
  <a href="{REPO}/releases/latest"><img src="https://img.shields.io/github/v/release/nias2734-wq/clock-out?sort=semver&label=release" alt="release"></a>
  <img src="https://img.shields.io/badge/platform-Windows%2010%20%7C%2011-0078D6?logo=windows" alt="Windows 10 | 11">
  <img src="https://img.shields.io/badge/Claude%20Code-plugin%20%2B%20desktop%20app-7c3aed" alt="Claude Code plugin + desktop app">
</p>

{switcher(f)}

<p align="center"><a href="{REPO}/releases/latest">{t['download']}</a> · <a href="CHANGELOG.md">{t['changelog']}</a></p>

<p align="center"><img src="docs/demo.gif" width="800" alt="clock-out demo"></p>

> {t['note']}

{t['problem']}

{t['two']}

- {t['jobs']}
- {t['reset']}

![{a[0]}](docs/screenshots/statusbar.png)

![{a[1]}](docs/screenshots/schedule.png)

## {t['h_reset']}

{t['reset_intro']}

| {th[0]} | {th[1]} | {th[2]} |
| --- | --- | --- |
| {r1[0]} | {r1[1]} | {r1[2]} |
| {r2[0]} | {r2[1]} | {r2[2]} |

{t['how']}

{t['choose']}

- {t['auto']}
- {t['manual']}

{t['guard']}

![{a[2]}](docs/screenshots/settings-timeline.png)

{t['pc_on']}

## {t['h_features']}

''' + '\n'.join(f'- {x}' for x in t['features']) + f'''

## {t['h_quick']}

''' + '\n'.join(f'{i}. {x}' for i, x in enumerate(t['quick'], 1)) + f'''

{t['smartscreen']}

## {t['h_req']}

''' + '\n'.join(f'- {x}' for x in t['req']) + f'''

## {t['h_license']}

{t['license']}
'''
    open(os.path.join(ROOT, f), 'w', encoding='utf-8', newline='\n').write(out)
    return f


if __name__ == '__main__':
    for code, t in T.items():
        print('written', page(code, t))
