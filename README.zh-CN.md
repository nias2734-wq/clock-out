<!-- scripts/readme-i18n.py 가 만든 파일 · 고칠 때는 스크립트를 고치고 다시 실행 -->
<p align="center">
  <img src="app/resources/icon.png" width="128" height="128" alt="clock-out 图标">
</p>

<h1 align="center">clock-out</h1>

<p align="center"><b>下班吧。Claude Code 的定时任务照常运行，用量重置时间由你决定。</b></p>

<p align="center">
  <a href="LICENSE"><img src="https://img.shields.io/badge/license-MIT-blue.svg" alt="License: MIT"></a>
  <a href="https://github.com/nias2734-wq/clock-out/releases/latest"><img src="https://img.shields.io/github/v/release/nias2734-wq/clock-out?sort=semver&label=release" alt="release"></a>
  <img src="https://img.shields.io/badge/platform-Windows%2010%20%7C%2011-0078D6?logo=windows" alt="Windows 10 | 11">
  <img src="https://img.shields.io/badge/Claude%20Code-plugin%20%2B%20desktop%20app-7c3aed" alt="Claude Code plugin + desktop app">
</p>

<p align="center"><a href="README.md">English</a> · <a href="README.ko.md">한국어</a> · <a href="README.ja.md">日本語</a> · <b>简体中文</b> · <a href="README.es.md">Español</a> · <a href="README.pt-BR.md">Português</a> · <a href="README.de.md">Deutsch</a> · <a href="README.fr.md">Français</a></p>

<p align="center"><a href="https://github.com/nias2734-wq/clock-out/releases/latest">下载</a> · <a href="CHANGELOG.md">更新日志</a></p>

<p align="center"><img src="docs/demo.gif" width="800" alt="clock-out demo"></p>

> 本页是简介。完整文档请看英文 <a href="README.md">README</a>。

你在终端、VS Code、JetBrains 或 Cursor 里用 Claude Code 吗？在那里设置的定时任务（"每晚 9 点构建"）只存在于那个会话中：关掉窗口它就会悄悄停止，Claude 应用里也看不到。

clock-out 为你做两件事：

- **下班后任务照常运行。** 把所有会话的定时任务集中到一处，并在任务到点前唤醒已停止的会话。
- **5 小时用量的重置时间由你决定。** Claude 的 5 小时用量窗口从当天第一条消息的时间开始，所以每天的重置时间都不固定，常常在下午最忙的时候用完额度只能等待。设定好重置时间（例如午休结束的 13:00 和下班的 18:00），clock-out 会让用量恰好在那时重置：下午工作从 0 % 开始，夜间任务另用一段全新的 5 小时。

![状态栏](docs/screenshots/statusbar.png)

![任务面板](docs/screenshots/schedule.png)

## 自定义用量重置时间

Claude 的用量按 5 小时窗口累计。窗口在第一次调用所在的整点开启，5 小时后重置。不加干预时，重置时间取决于你当天何时开始工作。

| 一天的开始 | 开启窗口的调用 | 重置 |
| --- | --- | --- |
| 09:20 发出第一条消息 | 09:20 | **14:00** — 上午用完额度，要等到下午 2 点 |
| clock-out，默认工作时间 | 08:05 的 ping | **13:00**（午休结束）· **18:00**（下班） |

**原理** — 对你设定的每个重置时间，在它之前 5 小时的整点过 5 分发送一次极小的调用（`claude -p ok --model haiku`，即*对齐 ping*）。这次调用在该整点开启窗口，于是窗口正好在你设定的时间结束。ping 几乎不消耗用量。

**时间由你选择** — 在 **Settings → Work hours and token resets** 中：

- **Auto** — 午休结束及其 5 小时后（工作 09:00–18:00、午休 12:00–13:00 时为 13:00 · 18:00，ping 在 08:05 · 13:05）
- **Choose** — 自选整点添加。距上一次重置不足 5 小时的时间不可能发生，会以删除线显示。

**守住计划** — 24 小时时间线上画出 5 小时窗口、重置时间、ping（⚡）和定时任务。会推迟重置的任务显示为红色；插件会拒绝一次在这些时段新建的任务，并说明原因和不受影响的时段（30 分钟内再次请求即可创建）。

![工作时间与令牌重置](docs/screenshots/settings-timeline.png)

ping 时电脑必须处于开机状态（可使用setup check 中的 **Turn sleep off**）。

## 主要功能

- **所有会话的定时任务一屏可见** — 下次运行时间、距 7 天过期的天数、上次结果（✓/✗）
- **唤醒已停止的会话** — 任务前 10 分钟在后台恢复（`claude --bg --resume`）
- **在 7 天过期前续期** — 循环任务创建 7 天后会失效，提前 24 小时自动重新创建
- **运行方式** — Quiet · Notify · Open on screen，可按任务选择
- **始终置顶的状态栏** — 一行显示用量和下一个任务，可拖动、折叠、隐藏到托盘
- **远程任务会话** — 下班后在手机 Claude 应用或 claude.ai/code 上查看任务并下达指令

## 快速开始

1. 从 [Releases](https://github.com/nias2734-wq/clock-out/releases/latest) 下载 `clock-out-setup-x.y.z.exe` 并运行。
2. 在随后打开的 **setup check** 中，点击红色项目的按钮，通常只需 **Install plugin**。
3. 新开一个 Claude Code 会话，照常创建定时任务，例如 `"每天 21:03 pull develop"`。关闭会话后，应用会在任务前唤醒它。
4. 在 **Settings → Work hours and token resets** 中填写工作时间，保留 **Auto**，或用 **Choose** 选择重置时间。从第二天起，用量会在这些时间重置。

安装程序没有代码签名，Windows SmartScreen 会提示一次，请选择 **更多信息 (More info) → 仍要运行 (Run anyway)**。

## 系统要求

- **Windows 10 · 11**
- **Claude Code CLI**（已安装并登录，原生版 `claude.exe`）
- 远程功能需要可以在 claude.ai 使用 Remote Control 的 Claude 订阅。

## 许可证

[MIT](LICENSE)
