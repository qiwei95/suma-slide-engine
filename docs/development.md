# 开发与维护

![Version](https://img.shields.io/badge/version-1.2.0-1f3a68)
![Node](https://img.shields.io/badge/node-%E2%89%A522-339933?logo=nodedotjs&logoColor=white)
![Platform](https://img.shields.io/badge/platform-macOS-000000?logo=apple&logoColor=white)
![Dependencies](https://img.shields.io/badge/dependencies-none-c9a227)

## 文件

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

- **[src/server.mjs](../src/server.mjs)**：共用引擎一次启动一门课，每门课写入自己的目录。原有的定制课程可以通过 `importDrafts`，在第一次使用时读入本课已有的磁盘工作稿，不会回写旧版。只加载你信任的本机课件。

## 测试

```sh
npm test                 # 结构与保存测试
node test/console.cjs    # 讲师台浏览器检查（需要 Playwright 和本机 Chrome）
node test/pick.cjs       # 选稿页浏览器检查
```

可以用 `SUMA_TEST_WAV` 指定一段合成录音来测试本机模型。运行检查不需要真实讲师稿。

## 来源与验证

2026-12-18 从 SUMA 讲师台 V3 提取第一版公用代码，保留本机、离线和投影的用法。引擎仓库**不包含**原课程的课文、讲稿、工作稿或测试录音。[检查记录](../VERIFY.md) 分开列出已验证项目和限制。不需要部署到公网。

## 变更记录

| 日期 | 版本 | 内容 |
|---|---|---|
| 2026-12-23 | 1.1 | 加入自由设计页、两个版本和选稿页。`assets/` 里课件要播的影音不再被 Git 忽略 |
| 2026-12-18 | 1.0 | 发布：独立建课、按课存稿、审稿与导出、已有播放器接入 |

讲师台改版（1.2.0）的检查结果在 [VERIFY.md](../VERIFY.md)。
