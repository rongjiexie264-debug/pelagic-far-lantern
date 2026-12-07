# PELAGIC — The Far Lantern

一艘小船，六个遥远信号，一次返航。原创离线太空探索游戏。

## 直接玩

桌面 Chrome 打开 `game/index.html` 即可。没有安装、构建、服务器、账号或联网步骤。

- `WASD` / 方向键：自由驾驶，按距离消耗燃料。
- 点击星球或空间站：自动驾驶到接近轨道，飞行遵循相同速度与资源规则。
- `E` / 右下按钮：到达后调查；回到母港后停靠。
- 轨道轻扫：18 秒、3 燃料，记录信号、获取当地储备。
- 深度调查：30 秒、10 燃料，额外保存该地的独特生命样本。
- `SHIFT`：加速；单位距离燃料代价约两倍。
- `ESC`：暂停；事件卡内关闭当前事件。失去窗口焦点会自动暂停。
- `R`：重新开始，回到开始画面。

目标：调查六个站点，然后回到 **Asterion Gate** 按 `E`。燃料或氧气耗尽会进入失败结局。正常轻扫路线约 5 分钟；深入调查、路线选择和读日志通常为 5–10 分钟。可以暂停阅读。

建议路线：Vesper Bloom → Morrowdeep → Cinder Choir → Thimble Station → Nacre Reach → The Listening Eye → Asterion Gate。

## 本地交付构建

需要 Node.js ≥ 22.18；本机验证版本为 26.13.0。

```sh
MAKEFUN_OUTPUT_DIR=out node main.ts
```

`out/` 包含 `game/`、`screenshots/`、由官方 `buildDossier` 生成的 `dossier.json`。评测器不设置环境变量时，入口按 kit 写入 `/output`。

补充的人读说明在 `DOSSIER.md`。完整检查、证据与限制在 `REPORT.md`。

## 验证

```sh
node tests/mission.cjs
node tests/acceptance.cjs
node tests/validate-output.mjs
```

浏览器验收脚本使用此电脑已安装的 Playwright，路径写在脚本顶部；游戏和提交入口均不依赖它。脚本启动独立 Chrome，不使用现有浏览器登录态。它通过真实输入跑完整旅程，约需 5–6 分钟，并更新四张实机截图。不会提交赏金。

## 制作

所有游戏脚本、美术、发现故事、名称和音效均为本次会话原创。星球表面由确定性数学纹理和球面光照生成；标本由 Canvas 路径生成；音效由 Web Audio 正弦振荡器合成。没有外部素材、字体、引擎、CDN 或运行时网络请求。

根目录 `vendor/makefun-game.ts` 为官方 kit 原件。MIT 许可证见 `LICENSE`。


[![make.fun](https://make.fun/badge/best-space-exploration-game-20261204-1200.svg)](https://make.fun/bounty/best-space-exploration-game-20261204-1200)
![rank](https://make.fun/badge/best-space-exploration-game-20261204-1200/rongjiexie264-debug/pelagic-far-lantern/rank.svg)
![reward](https://make.fun/badge/best-space-exploration-game-20261204-1200/rongjiexie264-debug/pelagic-far-lantern/reward.svg)

Entered in the make.fun bounty: https://make.fun/bounty/best-space-exploration-game-20261204-1200
