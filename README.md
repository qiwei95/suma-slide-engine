<p align="center">
  <img src="./assets/readme/hero.svg" width="100%" alt="SUMA Slide Engine：所有课程共用的讲师台和学员播放器，讲稿、下一步和投影同步走">
</p>

在浏览器里上课用的 HTML 课件引擎。左边看到学员现在的画面和下一步的画面，右边是整门课的讲稿，第二屏同步投影。

课程只保存**内容、图片、动画配置和讲稿**，打开时都用同一份引擎。引擎更新一次，所有课程重新启动就能用上新版本。

*Shared instructor console, interactive slide player and local voice tools for SUMA courses.*

想让 AI 帮你把整门课做出来，配合 [**SUMA Slide Workflow**](https://github.com/qiwei95/suma-slide-workflow) 使用。

## 先打开示例

需要 **Node.js 22** 或以上，不用安装其他依赖。目前在 macOS 上测试。

```sh
git clone https://github.com/qiwei95/suma-slide-engine.git
cd suma-slide-engine
node bin/slides.mjs serve example --open
```

Mac 加 `--open` 会打开 Chrome。不加就在后台启动，用终端打印的本机网址打开。示例只有两页，用来试打开和点击。

1. **备课**：讲稿像一份文件，点哪一段就在哪一段改。左边可以改投影片的文字和图片，也可以给本页存版本、对照和恢复。
2. **授课**：点 **「打开投影」**，把新标签拖到第二屏，在那边按 <kbd>F</kbd> 全屏。投影后第一次按下一步，计时自动开始。
3. **下课**：在终端按 <kbd>Control</kbd> + <kbd>C</kbd> 结束服务。

| 按键 | 作用 |
|---|---|
| <kbd>→</kbd>、<kbd>空格</kbd> 或翻页笔 | 下一步 |
| <kbd>B</kbd> | 投影暂黑 |
| <kbd>R</kbd> | 重播本页 |
| <kbd>G</kbd> | 打开目录 |

学生看不到讲稿、语音和历史版本。

## 上课和备课时能做什么

- **连续讲稿**：整门课的讲稿连成一条，金线是按下一步的位置，下面估计这个 Module 几点讲完。
- **现场改**：在浏览器里直接改文字、图片和讲稿，可以存版本、对照和恢复。
- **自由设计页**：每页的画面单独设计，背景、翻页和投影由引擎处理，写法见 [FORMAT.md](FORMAT.md)。
- **选稿页**：整门课在一个网页看完，两个版本并排选，意见一次复制。
- **语音改稿**：用本机 Whisper 转写，再用 Apple Intelligence 改稿，音频不离开电脑。
- **离线导出**：导出单个 HTML，没有网络也能上课。

## 新建一门课

建议把引擎和课程放在同一个工作区：

```text
workspace/
├── tools/suma-slide-engine/   ← 本仓库（共用引擎）
└── projects/<课程名>/         ← 每门课一个独立目录或仓库
```

已安装 [SUMA Slide Workflow](https://github.com/qiwei95/suma-slide-workflow) 时，可以直接请 Codex 用这个 Skill 建课。也可以从工作区根目录手动运行：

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
| `build <目录> [--draft \| --review]` | 生成 `dist/index.html`、`dist/lecturer/index.html` 和 `dist/讲师稿.md` |

> [!WARNING]
> `build` 出来的三个文件，**只把 `dist/index.html` 发给学生**。另外两个含讲师稿。

- 目录名用英文小写、数字和连字符，或用 `--id` 指定唯一的课程 ID。
- 双击每门课的 **「启动讲师台.command」** 可以再次启动。
- 引擎放在别的位置时，把 `SUMA_SLIDE_ENGINE` 设为本仓库根目录。
- 改了源文件要重新启动。已导出的 HTML 是固定快照，引擎更新后要重新生成。

页面怎么写、审稿怎么分开、工作稿存在哪里，看[课程编写指南](docs/authoring.md)。

## 语音改稿需要什么

这是选用功能。缺少下面的组件时，仍可以直接编辑或贴回讲稿。

| 需要 | 说明 |
|---|---|
| 硬件 | Apple Silicon Mac，本机 Apple Intelligence |
| 工具 | 支持 FoundationModels 的 Swift、FFmpeg |
| 模型 | 已缓存的 MLX Whisper（`mlx-community/whisper-large-v3-turbo-8bit`） |
| Python | 测试用 Python 3.12，版本见 [requirements.txt](requirements.txt) |
| 环境变量 | `SUMA_ASR_PYTHON` 指向 Python，`HF_HUB_CACHE` 指向含该模型的 Hub 缓存 |

所有课程共用同一份模型和环境。录音最长 90 秒，音频不会写入课件。模型可能拒绝改写或改变原意，采用前要先复核。

## 隐私与限制

- 服务只绑定 `127.0.0.1`，别的电脑打不开，也不需要部署到公网。只加载你信任的本机课件。
- 工作稿、录音和生成物默认不进 Git。离线 HTML 里的修改存在浏览器，要记得导出。
- 编辑中的课程不要改编号或重排步骤，否则旧工作稿可能对不上新页。要改就先导出备份。
- 还没有在实体投影机、第二屏和翻页笔上测试。已验证的项目和限制见 [VERIFY.md](VERIFY.md)。

想改引擎本身，看[开发与维护](docs/development.md)。

## 品牌素材

SUMA 标志（`src/suma-college.webp`）只用于 SUMA 课程，自己的课程可以在 `course.json` 换掉。Hanken 字体按[原字体许可](src/font-LICENSE.txt)随附。
