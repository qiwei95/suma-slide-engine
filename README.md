<div align="center">

<img src="src/suma-college.webp" alt="SUMA College" width="260">

# SUMA Slide Engine

**一份引擎，所有课程共用的 HTML 讲师台和学员播放器**

*Shared instructor console, interactive slide player and local voice tools for SUMA courses.*

![Version](https://img.shields.io/badge/version-1.2.0-1f3a68)
![Node](https://img.shields.io/badge/node-%E2%89%A522-339933?logo=nodedotjs&logoColor=white)
![Platform](https://img.shields.io/badge/platform-macOS-000000?logo=apple&logoColor=white)
![Dependencies](https://img.shields.io/badge/dependencies-none-c9a227)

[快速开始](#-快速开始) · [新建课程](#-新建独立课程) · [课程格式](#-课程格式) · [运行环境](#-文件与运行环境) · [验证记录](VERIFY.md)

</div>

---

课程只保存**内容、图片、动画配置和讲稿**，打开课程时都用同一份引擎。引擎更新一次，所有课程重新启动就能用上新版本。

随附的两页示例只演示打开和点击。课程内容和页序由讲师决定。

## ✨ 功能

| | 功能 | 说明 |
|---|---|---|
| 🎨 | **自由设计页** | 每页的画面单独设计，背景、翻页和投影由引擎处理，写法见 [FORMAT.md](FORMAT.md) |
| ✅ | **选稿页** | 整门课在一个网页看完，两个版本并排选，意见一次复制 |
| 🎤 | **讲师台** | 整门课的讲稿连成一条，金线是按下一步的位置。旁边同时看到学员现在的画面和下一步的画面，下面估计这个 Module 几点讲完 |
| 🖥️ | **双屏投影** | 点「打开投影」，拖到第二屏全屏播放，讲师台和学员画面同步翻页 |
| ✏️ | **现场备课** | 在浏览器里直接改文字、图片和讲稿，可以存版本、对照和恢复 |
| 🎙️ | **语音改稿** | 用本机 Whisper 转写加 Apple Intelligence 改稿，音频不离开电脑 |
| 📦 | **离线导出** | 导出单个 HTML，没有网络也能上课 |
| 🔒 | **只限本机** | 服务只绑定 `127.0.0.1`，基础功能只用 Node 内置模块 |

## 🚀 快速开始

需要 **Node.js 22**。从本仓库运行以下命令打开示例：

```sh
node bin/slides.mjs serve example --open
```

1. Mac 加 `--open` 会打开 Chrome。不加就在后台启动，用终端打印的本机网址打开。
2. **「备课」** 里讲稿像一份文件，点哪一段就在哪一段改。左边可以改投影片的文字和图片，也可以给本页存版本、对照和恢复。
3. **「授课」** 点 **「打开投影」**，把新标签拖到第二屏，在那边按 <kbd>F</kbd> 全屏。投影后第一次按下一步，计时自动开始。
   <kbd>→</kbd>、<kbd>空格</kbd> 或翻页笔下一步，<kbd>B</kbd> 暂黑，<kbd>R</kbd> 重播本页，<kbd>G</kbd> 打开目录。
4. 下课后按 <kbd>Control</kbd> + <kbd>C</kbd> 结束服务。

> [!NOTE]
> 学生看不到讲稿、语音和历史版本。

## 🧱 新建独立课程

建议把引擎和课程放在同一个工作区：

```text
workspace/
├── tools/suma-slide-engine/   ← 本仓库（共用引擎）
└── projects/<课程名>/         ← 每门课一个独立目录或仓库
```

已安装 [**SUMA Slide Workflow**](https://github.com/qiwei95/suma-slide-workflow) 时，可以直接请 Codex 用这个 Skill 建课。也可以从工作区根目录手动运行：

```sh
E=tools/suma-slide-engine/bin/slides.mjs
C=projects/content-writing
node "$E" new "$C" --title "内容写作"
node "$E" check "$C"
node "$E" serve "$C"
node "$E" build "$C"
```

| 命令 | 作用 |
|---|---|
| `new <目录> --title "课名" [--id slug]` | 只为新目录创建课程封面、assets、使用说明、忽略规则和 Mac 启动器。已存在的目录不会被覆盖 |
| `check <目录> [--review]` | 检查配置、资源和编译。模块和页码的组合不能重复 |
| `serve <目录> [--open] [--review]` | 启动本机讲师台 |
| `pick <目录> [--open] [--review]` | 生成选稿页 `dist/pick/index.html`。它含讲师稿，不发给学生 |
| `build <目录> [--draft \| --review]` | 生成 `dist/index.html`、`dist/lecturer/index.html` 和 `dist/讲师稿.md`。**只把第一个 HTML 发给学生** |

<details>
<summary><b>📌 目录、链接和启动器</b></summary>

- 目录名用英文小写、数字和连字符，或用 `--id` 指定唯一的课程 ID。
- 双击每门课的 **「启动讲师台.command」** 可以再次启动。
- 新机器克隆本仓库和各课程库就能用。引擎放在别的位置时，把 `SUMA_SLIDE_ENGINE` 设为本仓库根目录。
- 用 `/?prep#m01-02-2` 可以直接打开第 1 模块第 2 页的第 1 下。第一个步骤是开场。
- 每次启动端口可能不同。改了源文件要重新启动。
- 没有网络时，已构建的 HTML 仍可离线用。已导出的 HTML 是固定快照，引擎更新后要重新生成。

</details>

<details>
<summary><b>📝 审稿、工作稿和分发</b></summary>

- **审稿**：另外准备 `course.review.json`，待审页用独立数据，运行 `serve "$C" --review` 或 `build "$C" --review`。审稿有自己的工作稿和 `review-dist`，确认后才把要保留的改动写进课程源文件。正式工作稿不会自动复制进审稿。
- **讲师工作稿**：讲师台的手改保存在 `课程工作稿/<id>/`。`current.json` 保存画面和版本，Markdown 给 AI 阅读。讲师台的「文件」菜单可以单独导出。
- **含工作稿的快照**：存过改动的课程可以运行 `build "$C" --draft`，在 `draft-dist` 生成快照。日常的 `build` 只用源文件版本。
- **离线 HTML 的修改**存在浏览器里，要记得及时导出。
- 本机工作稿、录音和生成物默认不进 Git。同步已确认的修改前，先核对导出的画面和讲师稿，再并入课程仓库。
- 编辑中的课程要保持 id、模块、页码和步骤顺序稳定。改编号或重排之前先导出备份并核对步骤，否则旧稿可能对不上新页。

</details>

## 📐 课程格式

**新课用自由设计页**：一页一个 Markdown 讲师稿加一个 HTML 画面，`course.json` 的 `slides` 写 `"slides/m01-01.md"`。完整写法见 [FORMAT.md](FORMAT.md)。

重点页可以放两个版本，用 `pick` 并排看。意见按步骤记录，改过的页会重新问，没动过的页不用再看。已有的 `standalone` 课程也能用 `pick` 整门复查。

下面是 JSON 页，适合封面和简单页面。可以直接参考 [两页样本](example/course.json)。`course.json` 必须有 `format: 1`、`id`、`title` 和 `slides`。每页可以直接写在 `slides` 里，也可以用相对于课程根目录的路径指向单独的 JSON。每页至少一个步骤。

```jsonc
{
  "format": 1,
  "id": "engine-example",
  "title": "把问题问具体",
  "slides": [{
    "module": 1, "number": 1, "title": "把问题问具体", "layout": "cover",
    "steps": [{
      "name": "开场",                        // 讲师看到的步骤名
      "heading": "把问题", "accent": "问具体", // 学员画面
      "cue": "让学员回想刚才收到的一条消息。",    // 画面动作提示
      "say": "有没有人接到过这样的 WhatsApp？"   // 口述稿
    }]
  }]
}
```

| 配置 | 用法 |
|---|---|
| **课程外观** | 默认用 SUMA 校徽和色彩。可设 `brand`、`logo` 和 `theme` 的 `navy`、`blue`、`gold`，颜色写六位十六进制色值 |
| **分页** | `module` 和 `number` 从 1 开始。`title` 显示在目录里。`steps` 按点击顺序排列 |
| **每步讲师稿** | `name` 是讲师看到的步骤名，`say` 是口述稿，`cue` 是画面动作。三者和学员画面分开 |
| **每步画面** | `heading` 默认用页标题。可设 `label`、`accent`、`text`、`copy`。步骤里写同名字段会覆盖本页默认值 |
| **layout** | `cover` 封面 · `focus` 一句重点 · `image` 展示图片 · `compare` 并列比较 · `sequence` 逐步呈现 |
| **图片** | `image`、`logo`、`thumbnail` 用课内相对路径，支持 PNG、JPG、WebP。要设 `alt`，按需设 `crop`。缩略图默认显示页标题 |
| **比较与步骤** | `items` 是 1 到 5 项的数组，每项有 `title` 和可选的 `text`。`show` 控制显示几项，`active` 从 1 开始指定当前重点 |
| **动画** | `motion` 可用 `rise`、`fade`、`wipe`、`none`。课程根配置可以用 `css` 指向本地样式表，用 `.stage[data-key="m01-02"]` 指定页面。外部 CSS 链接不会载入 |
| **专用课程** | `terms` 填常用术语，帮助语音转写。`limits` 是画面字段的长度限制，支持 `.class` 选择器和 `max`。已有定制动画的受信任课件可以用 `standalone` 复用配对的学员 HTML 和讲师资料，但要符合本引擎的双屏消息和步骤协议 |

## 📂 文件与运行环境

```text
bin/slides.mjs     建课、检查、启动和导出
src/build.mjs      编译课件和讲师界面
src/scene.mjs      自由设计页（样式在 scene.css）
src/pick.mjs       选稿页（界面在 pick.html）
src/server.mjs     本机服务（只绑定回环地址）
src/               学员动画、讲师台、Markdown、编辑、版本和投影
example/           两页示例课程
test/              自动检查
```

- **[src/server.mjs](src/server.mjs)**：共用引擎一次启动一门课，每门课写入自己的目录。原有的定制课程可以通过 `importDrafts`，在第一次使用时读入本课已有的磁盘工作稿，不会回写旧版。只加载你信任的本机课件。
- **品牌素材**：SUMA 标志只用于 SUMA 课程。Hanken 字体按 [原字体许可](src/font-LICENSE.txt) 随附。

<details>
<summary><b>🎙️ 语音功能的环境要求</b></summary>

| 需要 | 说明 |
|---|---|
| 硬件 | Apple Silicon Mac，本机 Apple Intelligence |
| 工具 | 支持 FoundationModels 的 Swift、FFmpeg |
| 模型 | 已缓存的 MLX Whisper（`mlx-community/whisper-large-v3-turbo-8bit`） |
| Python | 测试用 Python 3.12，版本见 [requirements.txt](requirements.txt) |
| 环境变量 | `SUMA_ASR_PYTHON` 指向 Python，`HF_HUB_CACHE` 指向含该模型的 Hub 缓存 |

- 所有课程共用同一份模型和环境。缺少这些组件时，可以直接编辑或贴回讲稿。
- 录音最长 90 秒，音频不会写入课件。
- 模型可能拒绝改写或改变原意，采用前要先复核。

</details>

### 测试

```sh
npm test                 # 结构与保存测试
node test/console.cjs    # 讲师台浏览器检查（需要 Playwright 和本机 Chrome）
node test/pick.cjs       # 选稿页浏览器检查
```

可以用 `SUMA_TEST_WAV` 指定一段合成录音来测试本机模型。运行检查不需要真实讲师稿。

## ✅ 来源与验证

2026-12-18 从 SUMA 讲师台 V3 提取第一版公用代码，保留本机、离线和投影的用法。引擎仓库**不包含**原课程的课文、讲稿、工作稿或测试录音。[检查记录](VERIFY.md) 分开列出已验证项目和限制。不需要部署到公网。

## 📜 变更记录

| 日期 | 版本 | 内容 |
|---|---|---|
| 2026-12-23 | 1.1 | 加入自由设计页、两个版本和选稿页。`assets/` 里课件要播的影音不再被 Git 忽略 |
| 2026-12-18 | 1.0 | 发布：独立建课、按课存稿、审稿与导出、已有播放器接入 |

---

<div align="center">
<sub>SUMA College · 搭配 <a href="https://github.com/qiwei95/suma-slide-workflow">SUMA Slide Workflow</a> 使用</sub>
</div>
