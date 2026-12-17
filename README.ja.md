<!-- scripts/readme-i18n.py 가 만든 파일 · 고칠 때는 스크립트를 고치고 다시 실행 -->
<p align="center">
  <img src="app/resources/icon.png" width="128" height="128" alt="clock-out アイコン">
</p>

<h1 align="center">clock-out</h1>

<p align="center"><b>退勤しましょう。Claude Code の予約ジョブは動き続け、使用量のリセット時刻は自分で決められます。</b></p>

<p align="center">
  <a href="LICENSE"><img src="https://img.shields.io/badge/license-MIT-blue.svg" alt="License: MIT"></a>
  <a href="https://github.com/nias2734-wq/clock-out/releases/latest"><img src="https://img.shields.io/github/v/release/nias2734-wq/clock-out?sort=semver&label=release" alt="release"></a>
  <img src="https://img.shields.io/badge/platform-Windows%2010%20%7C%2011-0078D6?logo=windows" alt="Windows 10 | 11">
  <img src="https://img.shields.io/badge/Claude%20Code-plugin%20%2B%20desktop%20app-7c3aed" alt="Claude Code plugin + desktop app">
</p>

<p align="center"><a href="README.md">English</a> · <a href="README.ko.md">한국어</a> · <b>日本語</b> · <a href="README.zh-CN.md">简体中文</a> · <a href="README.es.md">Español</a> · <a href="README.pt-BR.md">Português</a> · <a href="README.de.md">Deutsch</a> · <a href="README.fr.md">Français</a></p>

<p align="center"><a href="https://github.com/nias2734-wq/clock-out/releases/latest">ダウンロード</a> · <a href="CHANGELOG.md">変更履歴</a></p>

<p align="center"><img src="docs/demo.gif" width="800" alt="clock-out demo"></p>

> このページは紹介です。詳しい説明は英語の <a href="README.md">README</a> にあります。

ターミナル、VS Code、JetBrains、Cursor で Claude Code を使っていますか？そこで設定した予約（「毎晩 9 時にビルドして」）はそのセッションの中にしか存在しません。ウィンドウを閉じると黙って止まり、Claude アプリにも表示されません。

clock-out がしてくれることは 2 つです。

- **退勤後も予約が動きます。** すべてのセッションの予約を 1 か所に集め、止まったセッションを予約時刻の直前に起こします。
- **5 時間の使用量がリセットされる時刻を自分で決められます。** Claude の 5 時間の使用量ウィンドウは、その日の最初のメッセージの時刻で始まるため、リセット時刻は毎日ばらばらです。午後の忙しい時間に上限に達して待つことになりがちです。リセット時刻（例：昼休み明けの 13:00 と退勤の 18:00）を決めておけば、clock-out がその時刻にリセットされるよう合わせます。午後の仕事は 0 % から始まり、夜間の予約は別の新しい 5 時間を使えます。

![ステータスバー](docs/screenshots/statusbar.png)

![予約パネル](docs/screenshots/schedule.png)

## 使用量のリセット時刻を決める

Claude の使用量は 5 時間単位のウィンドウで積み上がります。ウィンドウは最初の呼び出しがあった時刻の正時に開き、5 時間後にリセットされます。何もしなければ、リセット時刻はその日の始まり方で決まります。

| 1 日の始まり | ウィンドウを開いた呼び出し | リセット |
| --- | --- | --- |
| 09:20 に最初のメッセージ | 09:20 | **14:00** — 午前中に上限に達すると午後 2 時まで待つ |
| clock-out、標準の勤務時間 | 08:05 の ping | **13:00**（昼休み明け）· **18:00**（退勤） |

**仕組み** — 決めたリセット時刻ごとに、その 5 時間前の正時 5 分に、ごく小さな呼び出し（`claude -p ok --model haiku`、*整列 ping*）を 1 回送ります。この呼び出しがその正時にウィンドウを開くので、ウィンドウはちょうど決めた時刻に終わります。ping が使う使用量はごくわずかです。

**時刻は自分で決めます** — **Settings → Work hours and token resets** で

- **Auto** — 昼休み明けとその 5 時間後（勤務 09:00–18:00、昼休み 12:00–13:00 なら 13:00 · 18:00、ping は 08:05 · 13:05）
- **Choose** — 好きな正時を選んで追加。前のリセットから 5 時間未満の時刻は起こり得ないため、取り消し線で表示されます。

**計画を守ります** — 24 時間のタイムラインに 5 時間ウィンドウ、リセット時刻、ping（⚡）、予約が描かれます。リセットをずらしてしまう予約は赤く表示され、プラグインはその時間帯の新しい予約を一度だけ断り、理由と影響のない時間帯を伝えます（30 分以内にもう一度頼むと登録されます）。

![勤務時間とトークンのリセット](docs/screenshots/settings-timeline.png)

ping の時刻に PC が起動している必要があります（setup check の **Turn sleep off** を使ってください）。

## 主な機能

- **全セッションの予約を 1 つの画面に** — 次の実行時刻、7 日の期限までの日数、直前の結果（✓/✗）
- **止まったセッションを起こす** — 予約の 10 分前にバックグラウンドで再開（`claude --bg --resume`）
- **7 日の期限前に更新** — 繰り返しの予約は作成から 7 日で消えるため、24 時間前に掛け直します
- **実行方法** — Quiet · Notify · Open on screen を予約ごとに選べます
- **常に最前面のステータスバー** — 使用量と次の予約を 1 行で。ドラッグ、折りたたみ、トレイに隠すことができます
- **リモート予約作業セッション** — 退勤後にスマホの Claude アプリや claude.ai/code から予約を確認し、指示できます

## クイックスタート

1. [Releases](https://github.com/nias2734-wq/clock-out/releases/latest) から `clock-out-setup-x.y.z.exe` をダウンロードして実行します。
2. 続いて開く **setup check** で、赤い項目のボタンを押します。たいていは **Install plugin** だけです。
3. Claude Code のセッションを新しく開き、いつもどおり予約します。例：`"毎日 21:03 に develop を pull して"`。セッションを閉じても、予約時刻の前にアプリが起こします。
4. **Settings → Work hours and token resets** で勤務時間を入れ、**Auto** のままにするか、**Choose** でリセット時刻を選びます。翌日からその時刻に使用量がリセットされます。

インストーラーにはコード署名がないため、Windows SmartScreen の警告が一度出ます。**詳細情報 (More info) → 実行 (Run anyway)** を選んでください。

## 動作環境

- **Windows 10 · 11**
- **Claude Code CLI**（インストールしてサインイン済み、ネイティブ版 `claude.exe`）
- リモート機能には、claude.ai の Remote Control が使える Claude のプランが必要です。

## ライセンス

[MIT](LICENSE)
