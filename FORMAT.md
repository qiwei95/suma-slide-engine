# 自由设计页

一页两个文件，放在 `slides/`，再把 `.md` 写进 `course.json` 的 `slides`：

- `m04-15.md`：Module 4 第 15 页的步骤和讲师稿
- `m04-15.html`：这一页的画面，每页单独设计

## 讲师稿

```md
# 页标题
tag: 右上角小字（可省略）

## 开场

> 讲师的画面提示，学员看不到
口述稿，学员看不到。

## 第 1 下 · 出现价钱

口述稿
```

每个 `##` 是一次点击，第一个是开场。

**两个版本**：页首加 `scene: m04-15a.html m04-15b.html`，两版共用同一份讲稿。选定后只留下选中的文件名。没选定时正式课件用第一个。

## 画面

```html
<style>.price{font-size:9cqw;color:var(--gold)}</style>
<div class="at h in" style="--x:7;--y:12;--w:60">一天 RM100，够不够？</div>
<div class="at price pop" data-from="1" style="--x:7;--y:24;--w:60">RM2.50</div>
<script>onStep((step,from)=>{ /* root 是这一页 */ })</script>
```

- 只写内容、`<style>` 和 `<script>`。背景、校徽、页眉和 PingFang/Hanken 字体由引擎提供，样式只影响本页。
- 单位用 `cqw`：画面宽 100，高 56.25。页眉占到 9，内容放在 x 6 到 94、y 10 到 52。学生要读的字不小于 2cqw。
- `data-from="1" data-until="2"` 决定哪几步出现。根元素带 `data-step`，可以写 `:scope[data-step="1"] .card{…}`。
- 整页只载入一次，换步骤时画面不重来，用 `transition` 就能让东西移动过去。脚本要清理时 `return ()=>{}`。
- 现成 class，本页不要重新定义：`at` 定位（配 `--x --y --w`）· `ah` 加高度 `--h` · `in` 滑入 · `pop` 弹出 · `draw` 画线（SVG 加 `pathLength="1"`）· `h` 大标题 · `c` 置中 · `mono` 等宽字。用 `--t:.3s` 延后出场。`<em>` 是金色重点。
- 变量：`--navy --blue --gold --soft --line --ease`，字号 `--xs --s --m --l --xl --xxl`。
- 素材写 `src="{{assets/a.mp4}}"`，图片 8 MB、影音 40 MB 以内。声音用 `<audio>` 或 `<video>` 标签。
- 按钮、输入框不会触发翻页，其他可点的东西加 `data-stay`。脚本会改的数字加 `data-static`。
