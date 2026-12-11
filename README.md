# 星图游艺室

五款可离线游玩的 HTML 益智游戏。大厅提供每日挑战、收藏和续玩，所有游戏共享等级、积分与存档。

## 运行

双击根目录的 [index.html](index.html) 进入游戏大厅。离线游玩无需安装依赖或构建。

开发时可在项目根目录运行以下命令。预览使用 Python 3，测试使用 Node.js 20 或更高版本，两个命令都可以直接运行。

```sh
npm run dev
npm test
```

预览地址为 [http://127.0.0.1:4173](http://127.0.0.1:4173/)。浏览器按来源保存进度。要在双击打开的版本与本地预览之间转移进度，请在大厅「存档与设置」导出 JSON，再到另一边导入。

## 目录

| 位置 | 内容 |
| --- | --- |
| [index.html](index.html)、[lobby/](lobby/) | 大厅页面、游戏卡片、收藏、每日挑战和封面动画 |
| [games/circuit/](games/circuit/) | 星图接线 |
| [games/lights/](games/lights/) | 十字翻灯 |
| [games/nonogram/](games/nonogram/) | 方格数织 |
| [games/codebreaker/](games/codebreaker/) | 色码破译 |
| [games/number-route/](games/number-route/) | 数字连线 |
| [shared/](shared/) | 游戏目录、关卡编号、界面公共部分、存档与计分 |
| [tests/](tests/) | 模块路径、页面资源、旧书签和历史图号的回归测试 |

每款游戏的 `index.html` 是独立入口，`puzzle.js` 定义玩法规则，`view.js` 负责界面行为，`game.css` 管理专属样式。根目录的五个中文旧页面负责转入对应模块，旧书签中的关卡和试玩参数会随链接传递。

## 新增游戏

1. 在 `games/` 创建新的游戏目录。棋盘类游戏可以参考 [十字翻灯](games/lights/)，自定义交互可以参考 [色码破译](games/codebreaker/)。
2. 在 [shared/catalog.js](shared/catalog.js) 注册模式 ID、目录名、文案和起始图号。新增模式使用独立的小写字母图号前缀和种子标识。旧模式的这些值决定已有存档还原出的题目。
3. 按玩法在 [shared/profile.js](shared/profile.js) 接入局面校验。棋盘操作和通关结算可复用 [grid-play.js](shared/grid-play.js) 或 [round-play.js](shared/round-play.js)。
4. 在 [lobby/covers.js](lobby/covers.js) 注册封面。要加入每日轮换，在 [lobby/lobby.js](lobby/lobby.js) 更新轮换表。
5. 运行 `npm test`，再从大厅进入新游戏，验证操作、刷新续玩和返回大厅。

经典接线规则也用于换算最早一版存档的通关成绩，因此大厅和各游戏入口会在载入存档前加载接线规则。
