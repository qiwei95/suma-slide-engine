# SUMA Slide Engine

共用的 HTML 讲师台、学员播放器和本机语音工具。课程只保存内容、图片、动画配置和讲稿，打开课程时使用同一份引擎。随附的两页示例只演示打开和点击，课程内容、页序由讲师决定。

## 先打开哪里

本机使用 Node.js 22，基础功能只用 Node 内置模块。从本仓库运行以下命令可打开示例，终端会打印只限本机访问的地址。

```sh
node bin/slides.mjs serve example --open
```

Mac 的 `--open` 会打开 Chrome。省略它可在后台启动。使用终端给出的网址，按 Control + C 结束。讲师台「备课」可改文字和图片、改各步讲稿、给本页保存版本、对照和恢复。讲师点「标签页投影」后将新标签拖到第二屏，点右上角全屏或按 F。讲师台可退出全屏或关闭投影。学生看不到讲稿、语音和历史。

## 新建独立课程

建议的目录是同一个工作区里的 `tools/suma-slide-engine/` 和 `projects/<课程名>/`。从工作区根目录运行以下命令。已安装 [suma-slide-workflow](https://github.com/qiwei95/suma-slide-workflow) 时可以直接请 Codex 用该 Skill 建课。

```sh
E=tools/suma-slide-engine/bin/slides.mjs
C=projects/content-writing
node "$E" new "$C" --title "内容写作"
node "$E" check "$C"
node "$E" serve "$C"
node "$E" build "$C"
```

- `new` 只为新目录创建课程封面、assets、使用说明、忽略规则和 Mac 启动器。已存在的目录不会被覆盖。目录名用英文小写、数字和连字符，或显式传 `--id` 指定唯一课程 ID。双击每门课的「启动讲师台.command」可再次启动。
- 新机器克隆本私有仓库和各自的课程库即可。若引擎位于其他位置，把 `SUMA_SLIDE_ENGINE` 设为此仓库根目录。没有互联网时，已构建的 HTML 仍可离线用。以后只更新这一份引擎，重新启动课程即可使用更新。已导出的 HTML 是固定快照，需重新生成。
- 讲师入口使用 `/?prep#m01-02-2` 可打开第 1 模块第 2 页第 1 下。首个步骤为开场。每次启动端口可能不同，编辑源文件后重新启动。
- `check` 检查配置、资源和编译。两个页面的模块和页码组合不能重复。`build` 根据课程源文件生成 `dist/index.html`、`dist/lecturer/index.html`、`dist/讲师稿.md`。只把第一个 HTML 给学生。
- 审稿时单独准备 `course.review.json`，为待审页使用独立数据，运行 `serve "$C" --review` 或 `build "$C" --review`。审稿有自己的工作稿与 review-dist。确认后才把要保留的改动写进课程源文件。既有的正式工作稿不会自动复制进审稿。
- 讲师台的手改保存在 `课程工作稿/<id>/`。current.json 保存画面与版本，Markdown 供 AI 阅读。打开讲师台后「文件」可以单独导出。已存过改动的课程可运行 `build "$C" --draft`，在 draft-dist 生成含工作稿的快照。日常 `build` 保留源文件版本。原稿、审稿和讲师工作稿的区别也适用于分发。讲师在离线 HTML 里的修改存于浏览器，请及时导出。
- 本机工作稿、录音与生成物默认不进 Git。同步已确认的修改时，先核对导出的画面和讲师稿，再把确认内容并入课程仓库。编辑中的课程要保持 id、模块、页码和各步顺序稳定。改编号或重排前先导出备份并核对步骤，否则旧稿可能无法对应新页。

## 课程格式

可直接参考 [两页样本](example/course.json)。`course.json` 必须有 `format: 1`、`id`、`title` 和 `slides`。每页可以直接写在 slides 里，也可以用相对于课程根目录的路径指向单独 JSON。每页至少一个步骤。

| 配置 | 用法 |
|---|---|
| 课程外观 | 默认使用 SUMA 校徽与色彩。可设 brand、logo 和 theme 的 navy、blue、gold，颜色写六位十六进制色值 |
| 分页 | module 与 number 从 1 开始。title 用来显示在目录。steps 按点击次序排列 |
| 每步讲师稿 | name 为讲师看到的步骤名，say 是口述稿，cue 是画面动作。三者与学员画面分开 |
| 每步画面 | heading 默认使用页标题。可设 label、accent、text、copy。步骤上写同名字段可覆盖本页默认值 |
| layout | cover 做封面，focus 用于一句重点，image 展示图片，compare 并列比较，sequence 逐步呈现 |
| 图片 | image、logo、thumbnail 使用课内相对路径，支持 PNG、JPG、WebP。设置 alt 和按需设置 crop。缩略图默认显示页标题 |
| 比较与步骤 | items 为 1 到 5 项的数组，每项含 title 和可选 text。show 控制显示数量，active 从 1 开始指定当前重点 |
| 动画 | motion 可用 rise、fade、wipe、none。课程根配置可用 css 指向本地样式表，用 .stage[data-key="m01-02"] 指定页面。外部 CSS 链接不载入 |
| 专用课程 | terms 可填常用术语帮助语音转写。limits 为画面字段限制列表，支持 .class 选择器和 max。已有定制动画的受信任课件可用 standalone 配置复用配对的学员 HTML 和讲师资料，需符合本引擎的双屏消息和步骤协议 |

## 文件与运行环境

- [bin/slides.mjs](bin/slides.mjs) 提供建课、检查、启动和导出。[src/build.mjs](src/build.mjs) 编译课件与讲师界面。
- [src](src/) 保存学员动画、讲师台、Markdown、编辑、版本与投影。其中 SUMA 标志用于私有课程。Hanken 字体按 [原字体许可](src/font-LICENSE.txt) 随附。
- [src/server.mjs](src/server.mjs) 只绑定本机回环地址。共享引擎一次启动一门课，各课在自己的目录写入。原有定制课程可通过 importDrafts 在第一次使用时读入本课的现有磁盘工作稿，不向旧版回写。只加载自己信任的本机课件。
- 语音需要 Apple Silicon Mac、本机 Apple Intelligence、支持 FoundationModels 的 Swift、FFmpeg 与已缓存的 MLX Whisper。测试使用 Python 3.12 和 [requirements.txt](requirements.txt) 的版本。支持环境变量 SUMA_ASR_PYTHON 指向 Python、HF_HUB_CACHE 指向包含 mlx-community/whisper-large-v3-turbo-8bit 的 Hub 缓存。共用同一份模型和环境。缺少这些组件时可直接编辑或贴回讲稿。录音最长 90 秒，音频不写入课件。模型可能拒绝改写或改变原意，采用前先复核。
- [test](test/) 保存自动检查。执行 `npm test`。浏览器检查另需 Playwright 和本机 Chrome，运行 `node test/console.cjs`，可用 SUMA_TEST_WAV 指定合成录音测试本机模型。运行检查无需真实讲师稿。

## 来源与验证

2026-12-18，从 SUMA 讲师台 V3 提取第一版公用代码，保留本机、离线和投影操作方式。引擎仓库没有包含原课程的课文、讲稿、工作稿或测试录音。[检查记录](VERIFY.md) 区分已验证项目与限制。无需对公网部署。

## 变更记录

2026-12-18 发布 1.0，新增独立建课、按课存稿、审稿与导出、已有播放器接入。
