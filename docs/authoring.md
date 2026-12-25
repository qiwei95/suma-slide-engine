# 课程编写指南

建课和启动的命令在 [README](../README.md#新建一门课)。

## 自由设计页

**新课用自由设计页**：一页一个 Markdown 讲师稿加一个 HTML 画面，`course.json` 的 `slides` 写 `"slides/m01-01.md"`。完整写法见 [FORMAT.md](../FORMAT.md)。

重点页可以放两个版本，用 `pick` 并排看。意见按步骤记录，改过的页会重新问，没动过的页不用再看。已有的 `standalone` 课程也能用 `pick` 整门复查。

## JSON 页

下面是 JSON 页，适合封面和简单页面。可以直接参考 [两页样本](../example/course.json)。`course.json` 必须有 `format: 1`、`id`、`title` 和 `slides`。每页可以直接写在 `slides` 里，也可以用相对于课程根目录的路径指向单独的 JSON。每页至少一个步骤。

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

## 目录、链接和启动器

- 目录名用英文小写、数字和连字符，或用 `--id` 指定唯一的课程 ID。
- 双击每门课的 **「启动讲师台.command」** 可以再次启动。
- 新机器克隆本仓库和各课程库就能用。引擎放在别的位置时，把 `SUMA_SLIDE_ENGINE` 设为本仓库根目录。
- 用 `/?prep#m01-02-2` 可以直接打开第 1 模块第 2 页的第 1 下。第一个步骤是开场。
- 每次启动端口可能不同。改了源文件要重新启动。
- 没有网络时，已构建的 HTML 仍可离线用。已导出的 HTML 是固定快照，引擎更新后要重新生成。

## 审稿、工作稿和分发

- **审稿**：另外准备 `course.review.json`，待审页用独立数据，运行 `serve "$C" --review` 或 `build "$C" --review`。审稿有自己的工作稿和 `review-dist`，确认后才把要保留的改动写进课程源文件。正式工作稿不会自动复制进审稿。
- **讲师工作稿**：讲师台的手改保存在 `课程工作稿/<id>/`。`current.json` 保存画面和版本，Markdown 给 AI 阅读。讲师台的「文件」菜单可以单独导出。
- **含工作稿的快照**：存过改动的课程可以运行 `build "$C" --draft`，在 `draft-dist` 生成快照。日常的 `build` 只用源文件版本。
- **离线 HTML 的修改**存在浏览器里，要记得及时导出。
- 本机工作稿、录音和生成物默认不进 Git。同步已确认的修改前，先核对导出的画面和讲师稿，再并入课程仓库。
- 编辑中的课程要保持 id、模块、页码和步骤顺序稳定。改编号或重排之前先导出备份并核对步骤，否则旧稿可能对不上新页。
