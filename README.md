# 海潮进度仪 · Tideglass
加载动画 · Visual Coding SVG 与动画 · 中等　v2.0

![四分之三](evidence/three-quarters.png)

点击继续同步开始，暂停后可拖动进度或提交数字。预设刻度用于重现上游数据跳变，复位后回到零。按系统偏好切换减弱动效。可直接沿圆周拖动，选中仪表后用方向键调 1%。断线冻结自动播放，手动输入仍可模拟上游纠正；重连继承中断前的播放意图。速率和数据量为本地模拟。复位保留倍率偏好。

## 运行与分发
仅给答题者 brief 和 inputs 两个目录。保留 index.html、serve.mjs、reference、rubric、evidence 和来源表用于验收。完整仓库根目录运行

    node serve.mjs

在 Chromium 打开终端输出的本机地址，按 Ctrl+C 关闭。使用 Node.js 22 自带模块，源码即成品，无需构建、安装依赖或联网。直接双击入口会遇到浏览器文件协议限制。验证环境为 Windows 10 x64、Node.js 22.23.1、Chromium 161.0.8219.4。

## 浏览器验收
按 rubric 评分表手工操作无需安装工具。如需额外自动化，在独立测试副本中执行

    npm install --no-save --package-lock=false playwright@1.64.0
    npx playwright install chromium
    node rubric/browser.mjs

若已有浏览器与 Playwright，第三条可采用本次实测形式 node rubric/browser.mjs "<Chromium 可执行文件>" "<Playwright 的 index.mjs>"，省去前两条。测试自动启动服务，拦截站外请求，异常时非零退出，截图写入新的 check-时间戳 目录。evidence 保留实跑截图及控制台输出节选（去除动态端口）。

## 设计输入
inputs/tide.svg 是单独可编辑的静态 50% 设计稿。浏览器运行时读取这份源稿内联到页面，由 reference/clock.mjs 接管进度。inputs/path.txt 给出波形 d 数据，frames.csv 是液面与圆环关键帧，samples.json 给出常规、越界及小数样例。坐标原点为左上，容器圆心 (180,180)，液面半径 137，圆环半径 152。百分比对应液面基准线高度，波峰、波谷相对基准上下浮动。显示值取整，滑杆与状态保留一位小数。
