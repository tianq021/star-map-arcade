# 星图游艺室

十八款可离线游玩的 HTML 小游戏。大厅提供每日挑战、收藏和续玩，所有游戏共享等级、积分与存档。

## 运行

本机服务随当前 Windows 用户登录自动启动。可以通过[游戏大厅](http://127.0.0.1:4173/)游玩，在[管理后台](http://127.0.0.1:4173/admin)查看服务状态、下载和恢复存档。关闭浏览器后，服务继续运行。

服务版在浏览器中即时保存，并自动将备份写入本机 SQLite。每个浏览器保留最近 12 份自动备份，点「保留」的备份单独保存。后台「恢复」会将选中的进度载入当前浏览器。首次从离线版迁移时，在原来的 [index.html](index.html) 导出 JSON，再到本机大厅「存档与设置」导入。双击 HTML 仍可离线游玩。

### 开发与 Windows 常驻

开发预览和测试使用 Node.js 22.13 或更高版本。`npm run dev` 默认使用 4174 端口和独立的 development 数据目录，可与常驻服务同时运行。开发时可用环境变量 `ARCADE_PORT` 和 `ARCADE_DATA_DIR` 指定其他端口及数据目录。

```sh
npm run dev
npm test
```

Windows 常驻还使用 Python 3.8+ 的 pythonw。以下 PowerShell 命令在项目根目录运行。

```powershell
.\windows\service.ps1 install
.\windows\service.ps1 status
.\windows\service.ps1 stop
.\windows\service.ps1 start
.\windows\service.ps1 uninstall
```

安装脚本在当前用户的 Windows「启动」文件夹注册「星图游艺室服务」，并立即启动。Node 意外退出后，后台进程会重新启动它。数据库和日志位于 `%LOCALAPPDATA%\StarMapArcade`。卸载会移除登录启动项并停止服务，数据库可在下次安装时继续使用。

## 目录

| 位置 | 内容 |
| --- | --- |
| [index.html](index.html)、[lobby/](lobby/) | 大厅页面、游戏卡片、收藏、每日挑战和封面动画 |
| [苔灯地牢.html](pages/苔灯地牢.html)、[games/moss-delve/](games/moss-delve/) | 四层随机地牢，探路寻钥、回合战斗、双武器进化与遗物搭配 |
| [星铸斗场.html](pages/星铸斗场.html)、[games/starforge/](games/starforge/) | 六关回合制机甲战，机库换装、武器锻造、技能解锁与双路线进化 |
| [谁在说谎.html](pages/谁在说谎.html)、[games/witness/](games/witness/) | 三档难度各四案，核对 A、B、C、D 的口供、复合陈述或两轮换位，指认唯一说谎者 |
| [纸上不在场.html](pages/纸上不在场.html)、[games/paper-alibi/](games/paper-alibi/) | 画廊纸证物叠印、三组发现与双时间线结案 |
| [守住最后一盏灯.html](pages/守住最后一盏灯.html)、[games/beacon/](games/beacon/) | 五潮雾岬塔防，手动转灯、三岸余电和潮间补给 |
| [线外回响.html](pages/线外回响.html)、[games/echo/](games/echo/) | 五章因果星座、遗留物回改、残影与三个可收集结局 |
| [第三次敲门.html](pages/第三次敲门.html)、[games/third-knock/](games/third-knock/) | 白榆站悬疑案件，双轨校时、录音取证与终场回录 |
| [星港密电.html](pages/星港密电.html)、[games/cipher/](games/cipher/) | 对照监听记录破译符号，译出星港航线 |
| [数回.html](pages/数回.html)、[games/slitherlink/](games/slitherlink/) | 沿格点画一个闭环，使每格周围的线数与数字吻合 |
| [数桥.html](pages/数桥.html)、[games/hashi/](games/hashi/) | 用单桥和双桥连接数字岛屿，配齐桥数并连通全岛 |
| [星之战.html](pages/星之战.html)、[games/star-battle/](games/star-battle/) | 星之战 |
| [点灯.html](pages/点灯.html)、[games/akari/](games/akari/) | 点灯 |
| [激光反射.html](pages/激光反射.html)、[games/laser/](games/laser/) | 激光反射 |
| [接通星图.html](pages/接通星图.html)、[games/circuit/](games/circuit/) | 星图接线 |
| [十字翻灯.html](pages/十字翻灯.html)、[games/lights/](games/lights/) | 一盏灯牵动四邻，全部熄灭或全部点亮都算过关 |
| [方格数织.html](pages/方格数织.html)、[games/nonogram/](games/nonogram/) | 方格数织 |
| [色码破译.html](pages/色码破译.html)、[games/codebreaker/](games/codebreaker/) | 色码破译 |
| [数字连线.html](pages/数字连线.html)、[games/number-route/](games/number-route/) | 数字连线 |
| [shared/](shared/) | 游戏目录、关卡编号、界面公共部分、存档与计分、封面插画与游戏页背景 |
| [后台.html](后台.html)、[admin/](admin/)、[server/](server/) | 本机管理页面、存档 API 和 SQLite 后端 |
| [tests/](tests/) | 模块路径、页面资源、旧书签和历史图号的回归测试 |

双击根目录的大厅入口 `index.html` 可以选择游戏，也可以直接打开 [pages/](pages/) 中的中文 HTML 文件。本机服务会把旧的游戏书签转到新地址，离线文件书签需更新到 `pages/`。每个游戏模块中的 `puzzle.js` 定义规则，`view.js` 负责界面行为，`game.css` 管理专属样式。

## 新增游戏

1. 在 `pages/` 创建新游戏的 HTML 页面，在 `games/` 创建对应的模块目录。棋盘类游戏可以参考 [十字翻灯](games/lights/)，自定义交互可以参考 [色码破译](games/codebreaker/)。
2. 在 [shared/catalog.js](shared/catalog.js) 注册模式 ID、相对项目根目录的页面路径、模块目录名、文案和起始图号。新增模式使用独立的小写字母图号前缀和种子标识。旧模式的这些值决定已有存档还原出的题目。
3. 按玩法在 [shared/catalog.js](shared/catalog.js) 接入前后端共用的局面校验。棋盘操作和通关结算可复用 [grid-play.js](shared/grid-play.js) 或 [round-play.js](shared/round-play.js)。
4. 在 [lobby/covers.js](lobby/covers.js) 注册封面。要加入每日轮换，在 [lobby/lobby.js](lobby/lobby.js) 更新轮换表。
5. 运行 `npm test`，再从大厅进入新游戏，验证操作、刷新续玩和返回大厅。

经典接线规则也用于换算最早一版存档的通关成绩，因此大厅和各游戏入口会在载入存档前加载接线规则。

## 背景与调试

- 每个游戏页的整页背景由 [shared/backdrop.js](shared/backdrop.js) 绘制，素材是 [shared/illustrations.js](shared/illustrations.js) 里与大厅卡片同一份的封面插画。动画跟随「存档与设置 → 动画」，关闭后只保留静止画面。
- 调试后门由 [shared/debug.js](shared/debug.js) 提供，每个游戏页都有。控制台里可用 `__arcade.info()`、`__arcade.snapshot()`、`__arcade.solution()`、`__arcade.next()`、`__arcade.solve()` 读取当前局面（含答案），`__arcade.help()` 查看全部用法；`solve()` 只对棋盘类玩法生效。
- 本机调试通道：游戏页每秒（有变化时）把局面 POST 到 `/api/debug/state`，只存在内存里、不写数据库。任何本机进程直接 `GET http://127.0.0.1:4173/api/debug/state`（可加 `?mode=Picture` 过滤）就能读到当前局面、答案和下一步，不需要控制浏览器。

