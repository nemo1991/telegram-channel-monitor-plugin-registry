# tgmonitor 插件登记处

与 [`telegram-channel-monitor`](../telegram-channel-monitor/) 并行的独立仓库：tgmonitor 插件的**展示站点**与**发布管理入口**。

核心机制是**静态 Git 驱动**：`registry/plugins/<id>.json` 是唯一数据真源，发布 = 提交 PR，构建期读取登记数据。没有后台服务、没有数据库，站点可以部署到任意静态托管。

## 两个功能面

| 页面 | 能力 |
|---|---|
| 插件市场（`#/`） | 搜索、分类/能力筛选、排序；卡片网格；原生对话框详情；`?plugin=<id>` 深链可直接分享 |
| 发布管理（`#/publish`） | 表单填写与交互后校验、实时生成 JSON、一键复制、跳转 GitHub 预填 PR；已登记插件可载入为模板提交更新 |

## 快速开始

需要 Node 22+ 与 pnpm 10+。

```bash
pnpm install
pnpm dev        # 生成登记数据 + 启动开发服务器
pnpm validate   # 只校验 registry/plugins/*.json
pnpm build      # 生成登记数据 + 产出 dist/
pnpm preview    # 预览构建产物
```

`src/generated/registry.json` 是构建产物，已加入 `.gitignore`，不要手工编辑。

## 发布一个插件

1. 打开站点的「发布管理」页，填写字段并点击「校验并生成」。
2. 校验通过后点「创建 PR」：GitHub 新文件页会自动带上文件名与预填内容，提交 PR 即可。
3. PR 上的 `Validate registry` 门禁会跑 schema 一致的校验与静态构建；合并后重新部署站点即上线。

更新已有插件时用「以它为基础编辑」，页面会给出「打开现有条目」入口（复制生成结果替换文件内容后再提交 PR）。ID 重复时不会给出「创建 PR」，避免撞车。

字段契约见 [`registry/schema.json`](registry/schema.json)，发布表单与构建期校验共用 [`src/lib/rules.js`](src/lib/rules.js) 这一份规则，两侧不会漂移。数据字段对齐主仓库插件契约（`id` / `name` / `version` / `minAppVersion` / `capabilities` / `description`），并补充展示所需的分类、标签、安装说明等。

## 与主仓库的关系

本仓库**只读地描述**插件，不修改 `telegram-channel-monitor`。能力取值 `events` / `export` / `ui` / `schedule` / `cli`、发现通道 `local` / `entry-point`、最低宿主版本 `3.0.0` 都来自主仓库的插件系统与 `examples/` 示例。插件实现本身仍放在主仓库示例或第三方包中。

## 浏览器策略与渐进增强

以 Baseline Widely available 为默认基线。对尚非广泛可用的平台能力保留轻量降级，不引入重型 polyfill：

- `command` / `commandfor` 复制按钮：缺失时走同一条 click 路径。
- `<dialog closedby="any">` 点击背景关闭：Safari 等缺失时用指针坐标判断降级。
- `:user-invalid` 视觉反馈：保留 `:is(:user-invalid, .user-invalid-fallback)` 写法；ARIA 状态由脚本与视觉同步，错误信息只在字段真正无效时挂到 `aria-describedby`。
- 中文输入法：标签输入的 Enter 处理同时检查 `isComposing` 与 `keyCode === 229`，确认候选词不会误添加标签。

无障碍方面包含跳转链接、地标与标题层级、卡片语义与可见焦点、实时区域的延迟播报，以及 `prefers-reduced-motion` / `forced-colors` 适配。

## 目录

```
registry/plugins/      插件登记条目（唯一真源）
registry/schema.json   数据契约
scripts/               校验与构建脚本（共用 src/lib/rules.js）
src/views/             市场页与发布管理页
src/components/        卡片、详情对话框、字段行、复制按钮
src/lib/               规则、复制桥接、ARIA 同步
.github/workflows/     PR 校验门禁
```
