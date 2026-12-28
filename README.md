# 回旋探针的两程得分

**Visual Coding · 网页游戏 · 太空射击 · 专家**

一枚探针，三次发射，六个静止靶。第一波的最短清场路线藏在三条射线上。再往后，靶开始移动，玩家可以把飞船挪到另一个接应点，让回程穿过新的靶。

## 立即试玩

完整解压 CH-10179.zip，保留同一目录里的所有子文件夹。用启用 JavaScript 的桌面 Chrome 直接打开 [reference/index.html](reference/index.html)。游戏不需要构建、安装、联网、账号、插件或本地服务。请先解压整个文件夹，压缩包内预览可能不会执行脚本。

1. 把指针留在画面外，点击橙色「发射探针」。水平直射先得 1、2 分，回收时依次到 4、6 分。观察去程青色实线、回程金色点线，靶上会留下航段标记。
2. 直接点上方远靶 B，等收回后再点下方远靶 F。这三次不要拖动。第一波应为 18 分、6 个不同靶、零漏标。位置见 [关卡图](input/sector.svg)。
3. 按「进入下一波」。去程中拖动或按方向键移动飞船，试着改变回程。P 可暂停和恢复，暂停面板可重开整局。三波结束可查看每波漏标并按「再玩一局」。
4. 试试「训练场 → 靶心停留」。按五次「下一步」，读数为 1、1、1、1、3。点「导出记录」，再用 [离线复核页](rubric/verify.html) 选取该 JSON。选取 [错误示例](rubric/negative.json) 时，应定位到第 3 段。
5. 「回到游戏」会恢复切换前的对局，刷新页面会重置所有内存状态。音效默认关闭，只在手动开启后合成短促的动作音。

桌面可用方向键瞄准、空格发射，按钮获得焦点时空格按浏览器惯例激活按钮。竖屏以轻触或拖放发射，探针离船后再拖动接应。若手机文件管理器限制脚本，使用桌面 Chrome 的响应式视图切到 390 × 844 即可复核竖屏。

## 出题与评测

这是一个独立题包。作答时只发 [brief/](brief/01-commission.md) 与 [input/](input/README.md)，按 01、02、03 依次阅读。保留参考代码、预期值及证据供评测使用。

| 材料 | 入口 | 用途 |
| --- | --- | --- |
| 模拟委托 | [原始需求](brief/01-commission.md) · [补充反馈](brief/02-feedback.md) · [最终规格](brief/03-spec.md) | 十项需求及可执行约束 |
| 原创输入 | [关卡数据](input/mission.json) · [可编辑矢量稿](input/sector.svg) · [字段与教程说明](input/README.md) | 三波 19 靶、折返边界、分值与四条训练轨迹 |
| 参考成品 | [网页](reference/index.html) · [样式](reference/style.css) · [计分引擎](reference/engine.js) · [绘图](reference/art.js) · [交互](reference/game.js) | 浏览器直接加载 [本地数据脚本](input/mission.js) |
| 验收 | [是非判据](rubric/checklist.md) · [手算预期](rubric/expected.json) · [复核页](rubric/verify.html) · [实测记录](rubric/results.md) | 核对画面、飞行过程、结算和反例 |
| 权利与溯源 | [许可](RIGHTS.md) · [逐文件清单](sources.json) · [题目差异](distinctness.md) · [校验值](SHA256SUMS.txt) | 核实来源、用途及文件完整性 |

## 实现索引

| 需求 | 代码入口 | 验收编号 |
| --- | --- | --- |
| R1 布局、飞船与星域 | index.html、style.css、art.js 的 backdrop、ship、drone | V1、V2 |
| R2 发射控制 | game.js 的 world、fire 与指针和键盘事件，engine.js 的 launch | F1、F2 |
| R3 航段与标记 | game.js 的 trail、feedback、board | V3、V4、Q1 |
| R4 连续碰撞 | engine.js 的 contact、travel、sweep、at | Q1、Q4、Q5 |
| R5 去重 | sweep 的发射号、靶标识与航段集合 | F2、Q2、Q3 |
| R6 接应 | steer、pivot 与 travel 折返点的 home 快照 | F3、Q5 |
| R7 结算与重开 | finish、next、snapshot、game.js 的 boot | F6、F7、Q6、Q7 |
| R8 暂停与模式隔离 | game.js 的 loop、setPause、parked | V5、F4、F5 |
| R9 训练与导出 | sample、snapshot、game.js 的 exportFile | F5、Q1–Q4、Q8 |
| R10 离线交付 | 整包及许可、证据文件 | P1–P3 |

说明页和训练场仅冻结本局内存。没有远程服务、在线排名、真实航天数据或外部跟踪。可选的 [补充边界复验](rubric/bounds.cjs) 仅用 Node 内置模块，游戏与 42 项浏览器复核均可独立运行。
