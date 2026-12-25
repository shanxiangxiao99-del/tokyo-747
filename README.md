# 东京 747（本地版，24.40）

## 怎么玩

**Windows**：双击 `START-Windows.bat`，浏览器会自动打开 `http://localhost:8747/`。黑色窗口不要关，关了游戏就停。
如果 Windows 弹出蓝色提示，点"更多信息"，再点"仍要运行"。不用装任何东西。

**Mac / Linux**：在终端里运行 `./start-mac-linux.sh`（需要 python3）。

用新版 Chrome 或 Edge，打开硬件加速。第一次载入要准备显卡程序，会慢一点。
不能直接双击 `game/index.html`，浏览器会拦住它读地图和声音。

## 怎么改

1. 用任何编辑器改 `game/` 里的文件（推荐 VS Code 或 Cursor）
2. 保存，回到浏览器按 F5，马上看到效果。没有编译步骤

最容易上手的地方：

| 想改什么 | 文件 |
|---|---|
| 菜单、界面样式、更新内容 | `index.html` |
| 屏幕上的地图和仪表 | `hud.js` |
| 飞行手感、速度、重量 | `sim.js` |
| 模式、镜头、按键、提示文字 | `main.js` |
| 楼怎么碎、怎么倒 | `bldg.js` |
| 747 外形 / 驾驶舱 | `jet.js` / `pit.js` |
| 声音 | `snd.js` |
| 塔台说的话和字幕 | `atc.js` |

## 让 AI 一起改

把整个文件夹给 AI（Claude Code、Cursor 都可以），第一句话说：

> 先读 HANDOFF.md 和 AI-GUIDE.md，再动手。这次只改 xxx。

几个人一起改时：

- **一个人（或一个 AI）一次只管一个文件**，不要两个人同时改同一个
- 最省事的办法是放到 GitHub，每人一个分支，改好再合并
- 每次改完都要亲眼看画面，并撞一次楼，看有没有报错（按 F12 看 Console）

## 素材

声音：FilmCow 音效库；ESC-50 数据集（freesound.org 录音，CC BY-NC，**不能商用**）。塔台和驾驶舱语音：用 Kokoro 82M（Apache 2.0）合成。3D 库：three.js 0.159（MIT）。
