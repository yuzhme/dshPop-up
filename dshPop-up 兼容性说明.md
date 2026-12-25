# dshPop-up 兼容性说明

- 适用包：`@yzen07/dsh-pop-up`（本地源码目录 `dsh-output-reference`，以本地代码为准）
- 文档位置：插件源码根目录 `dshPop-up 兼容性说明.md`
- 最后更新：2026-12-25
- 用途：记录 dshPop-up 插件与 DSH 版本的兼容性、决定兼容性的关键接口点、判定规则，以及新版本发布后的更新流程

> 说明：DSH 当前使用 `0.x` 版本号体系。本文按代码已适配的主版本系列记录兼容范围：当前已适配 3 系列，范围下限 `0.3.0-0`、上限为整个 3 系列（`engines.dsh: ">=0.3.0-0 <4.0.0-0"`，含全部 3.x）；适配到 4 系列后改为 `>=0.3.0-0 <5.0.0-0`（含全部 4.x，即使 4 系列尚未出完也一样）。文档没有列出的版本均视为未验证。

## 1. 兼容版本清单

**当前范围摘要**：

- 最小兼容 DSH 版本（下限 L）：`0.3.0-0`
- 当前兼容范围：`engines.dsh: ">=0.3.0-0 <4.0.0-0"` —— DSH `0.3.0-0` 起至整个 3 系列（含全部 3.x，不含 `4.0.0`）
- 区间规则：下限取本清单记录的最小兼容 DSH 版本；上限为完整覆盖代码已适配的最高主版本系列；区间写法与判定规则见第 3 节，更新流程见第 4 节

### 1.1 总览

| DSH 版本 | 状态 | 测试日期 | 依据 / 备注 |
|---|---|---|---|
| `0.3.0-rc.3`（当前使用） | 实测通过 | 2026-12-19 | 隔离 DSH Web 验收：按 npm 包名安装 0.3.0 与 0.3.1、检测到更新并取消/确认到 0.3.1、管理页「添加插件」安装 0.3.1、`@` 的「文件（2）/ 对话（7）/ 插件（2）」三页签可用；README 截图同样取自 `0.3.0-rc.3` 环境 |
| `0.3.0-rc.2` | 实测通过 | 2026-12-18 及以前（精确日期未单独留存） | 原文记录“已实窗验证 `0.3.0-rc.2` 与 `0.3.0-rc.3`”；冷加载优化方案以 `0.3.0-rc.2` 为兼容目标 |
| 其他 3 系列版本（含 `0.3.0` 正式版、`0.3.0-rc.1`、`0.3.0-alpha.1` 及其他 `0.3.x`，含尚未发布的 `0.3.x`） | 推断可用 | 未实测（以接口核对日期为准） | 同属已适配的 3 系列；`engines.dsh: ">=0.3.0-0 <4.0.0-0"`；按第 3 节规则，需第 2.1 节关键接口未发生变更 |
| `<0.3.0` 或 `>=4.0.0-0` 的其他 DSH 版本（如 4 系列及以后） | 未声明兼容（需核对/实测后新增） | — | 超出当前 `engines.dsh` 范围，不能默认兼容；先按第 4 节核对接口、实测通过并更新 `engines.dsh` 与本文档 |

### 1.2 实测记录明细

- **`0.3.0-rc.3`（当前使用）— 实测通过 — 2026-12-19**
  - 环境：Windows / DSH Web `0.3.0-rc.3`；隔离 DSH home：`dshpopup-npm-accept-a`（CLI 安装 0.3.0）、`dshpopup-npm-accept-b`（管理页安装 0.3.1）。
  - 范围：安装/启用/详情页版本显示、`@` 弹出「产出引用选择器」、文件/对话/插件三页签、更新检测（可更新到 0.3.1）、取消后保持 0.3.0、确认后更新到 0.3.1 且启用状态保持、三页签仍可用。
  - 证据：`D:\Code\DSHWorkspace\Create\dshPop-up npm 发布与更新验收记录.md`；README 截图见 `docs/screenshots/`。
- **`0.3.0-rc.2` — 实测通过 — 2026-12-18 及以前（精确日期未单独留存）**
  - 范围：界面实窗验证（原文：“已实窗验证 `0.3.0-rc.2` 与 `0.3.0-rc.3`”）；更细的用例未在文档中逐项留存。
  - 证据：`docs/DETAIL.zh.md` / `docs/DETAIL.en.md`；`docs/@ 引用文件插件冷加载优化实施方案.md`；`dsh-output-reference-release-v0.1.0` 归档。
- **为什么其他 V0.3.0 版本是“推断可用”而不是“实测通过”**：`docs/DETAIL.zh.md` 明确写了“其他 V0.3.0 版本未逐一实窗验证”；只有 `0.3.0-rc.2`、`0.3.0-rc.3` 做过界面实测。

## 2. 决定兼容性的关键接口点（弹窗与覆盖层接管）

> 下表中的代码位置以当前本地源码行号为准（会随版本改动漂移，优先按“文件 + 函数/模块”定位）。核对兼容性时，逐项对照目标 DSH 版本是否仍保持相同的接口形态。

### 2.1 核心：弹窗挂载、原生 `@` 接管与引用插入

| # | 插件位置（文件 / 函数 / 模块） | 依赖的 DSH 接口 / 契约 | 接口变化时的影响 |
|---|---|---|---|
| 1 | `src/client/runtime.js`：`apply()` 中 `ctx.slots.inject('conversation.input.overlay', ...)` + `ctx.slots.register({ name: 'conversation.input.overlay', id: 'output-reference-picker', order: 10, inject: sessionId => { bindSession(sessionId); return { controller }; } }, Picker)`（L160–L163） | Cordis 客户端 `slots` 服务；overlay 槽位名 `conversation.input.overlay`；`slots.inject` / `slots.register` 注册契约（`name` / `id` / `order` / `inject` / 组件）；槽位向 `Picker` 传入 `sessionId`（`Picker.jsx` L51–L54 只实际使用 `sessionId` 与注入的 `controller`） | 槽位名、注册方式或渲染参数变化 → 弹窗不挂载、不显示，或拿不到会话与控制器 |
| 2 | `src/client/runtime.js`：`bindComposer()`（L20–L82）→ `connectTracker()`（L26–L46）：`ctx.get('inputTriggers')?.sessionOf?.(binding.ctx)`（L31）取每会话原生控制器，`guardNativeAt(native, onTrack)`（L40）；`src/client/native-at-bridge.js`：`guardNativeAt()`（L17–L72） | 原生输入触发器 `InputTriggerController`：包装 `native.track(draft, caret, guard, draftRev)`（L36–L51）；读取 `native.menu?.getSnapshot?.()?.hit?.trigger === '@'`（L25）；调用 `native.dismiss?.()`（L31、L48）；控制器由 `inputTriggers.sessionOf(ctx)` 提供 | 原生 `@` 菜单不再被抑制或重新抢占，自有 `@` 弹窗不触发；`@` 与 `/` 菜单互相干扰 |
| 3 | `src/client/runtime.js`：`inject` 包含 `inputTriggers`，`apply()` 中 `ctx.get('inputTriggers')`，两次 `triggers.registerSource({...})`（分别注册 `output-plugin`、`output-plan`，`trigger: '/'`）；服务缺失时输出 `console.warn` 告警 | `inputTriggers.registerSource` 数据源契约：`trigger`、`name`、`order`、`showGroupTitle`、`candidates`、`onPick`、`openReference`、`codec: { clipboardText, serialize }`；服务通过 Cordis `inject` 声明后才就绪，codec 注册必须等待服务就绪（DSH 0.3.0-rc.4 起 `output-plugin` 引用需在服务就绪后注册，否则发送报 `slash: no serializer for reference source "output-plugin"`） | 已插入的插件/计划引用无法回填或发送时解析失败；斜杠命令与引用 chip 冲突 |
| 4 | `src/client/runtime.js`：`composer()`（L6–L10）：`ctx.sessions.binding(sessionId)` → `ctx.get('conversation')?.input?.for(binding.ctx)`；`insertReference`（L95–L99）调 `input.insertReference(insert, span)`（只有返回 `true` 才算成功）；`controller.focusComposer`（L101）调 `input.focus()`；`validate` 中 `ctx.get('remote')?.workspaceFiles?.stat`（L90） | composer 输入受控门面：`conversation.input.for(sessionCtx)`、`insertReference(reference, span)`（返回 `true` 为成功）、`focus()`；`workspaceFiles.stat(sessionId, path, signal)` 文件存在性校验 | 选中后引用插不进输入框、`draft-changed`/`unavailable`、插入后焦点丢失 |
| 5 | `src/client/runtime.js`：`bindComposer()` 内 `onKey`（L47–L56）+ `window.addEventListener('keydown', onKey, true)`（L59，捕获阶段 `stopImmediatePropagation`）；`attach()` / `detachDom()`（L60–L81）；`src/client/controller.js`：`key()`（L427–L460） | 输入框 DOM：`document.querySelectorAll('[data-composer-card]')`（L62）、`card.querySelector('[contenteditable="true"]') ?? card.querySelector('textarea')`（L64）；`compositionstart`/`compositionend` 捕获（L68–L69）；window 捕获阶段键盘事件顺序；插件自身标记 `[data-dsh-output-picker]`（runtime L50、Picker.jsx L89、L223） | 键盘选择/插入失效、Enter 误发送草稿、中文输入法合成被打断、离开输入框仍劫持按键 |
| 6 | `src/client/Picker.jsx`：`Picker(props)`（L50–L238）；`src/client/picker-geometry.js`：`pickerAnchorFrame()`（L17–L24）、`PICKER_TARGET_HEIGHT`（L6） | `@deepseek-ai/dsh-client-ui-primitives/client` 导出的 `MenuSurface`、`useAnchoredMaxHeight`（Picker.jsx import L6，使用 L64、L223）；`createPortal` 到 `document.body`（L237）；锚点 `anchorRef.current?.closest('[data-composer-card]')`（L74、L83）的 `getBoundingClientRect()`（L76）用于 fixed 定位；`window` 的 `resize`/`scroll` 监听与 `ResizeObserver`（L80–L84）；`document` 捕获 `pointerdown` 外部点击关闭（L89–L91）；`onMouseDown` 的 `preventDefault`（`keep`，L68） | 弹窗被 composer 滚动容器裁剪、位置错位/超出窗口、层级错误、点击外部不关闭、样式与宿主主题不匹配 |
| 7 | `src/client/controller.js`：`PickerController` —— `buildReference()`、`commitPick()`、`pickGui()`/`pickKey()`、`key()`、`decodePluginReference()`/`decodePlanReference()`/`sessionReference()`/`pluginReference()`；`src/shared/catalog.js`：`pluginMention()` / `parsePluginMention()` | 引用载荷契约：`{ reference: { source, ref, label, appearance?, clipboardText }, span: { start, end, draftRev } }`；`source` 取值 `reference` / `output-plan` / `output-plugin`；会话引用格式 `@[title](dsh-session:...)`；插件引用的 `clipboardText` 与 codec 序列化使用 DSH 原生语法 `@[显示名](dsh-plugin:包名)`（发送后渲染为原生插件 chip），旧草稿中的 `@plugin:包名` 文本仍可解析；`span` 必须携带当前草稿版本 `draftRev` | 插入被拒绝（`draft-changed` / `unavailable`）、引用 chip 显示/发送异常、会话或插件引用解析失败 |
| 8 | `src/client/api.js`：`call()`（L4–L20，基于 `document.baseURI` 请求同源 `/api/plugins/dsh-output-reference`）；`src/host/protocol.js`：`ROUTE_PREFIX`；`src/host/index.js`：`apply(ctx)`（L64–L129） | Host `connection.fetch.register({ path: ENDPOINT, methods: ['GET'], requestBody: 'buffered', fetch })`（L94–L128；`inject = ['connection', 'sessionQuery']` 见 L5；启动时最多重试 40×250ms，L66–L92）；客户端 `fetch` 同源 cookie 鉴权；宿主服务 `remoteAccess`、`workspaceRegistry`、`pluginManager`（读取可见会话、工作区与插件列表） | 弹窗能打开但列表空白、403/404；宿主路由前缀或鉴权方式变化时需适配 |
| 9 | `package.json`（`dsh.bundle.patch`、`dsh.client`、`engines.dsh`）；`cordis.patch.yml`（插入行 `id: output-reference`、`name: '@yzen07/dsh-pop-up'`）；`scripts/build.mjs`（externals L37、模块 id L57）；`lib/client.js`（生成物，`window.__ModuleLoader__.load({ id: '@yzen07/dsh-pop-up', factory(require) { ... } })`） | 插件清单与客户端模块加载契约：`dsh.bundle.patch = ./cordis.patch.yml`；`dsh.client = { platform: 'web', immediately: true, inject: ['@deepseek-ai/dsh-client-ui-conversation', '@deepseek-ai/dsh-client-ui-input-trigger', '@deepseek-ai/dsh-client-ui-reference', '@deepseek-ai/dsh-api-session-controller'] }`；`engines.dsh = ">=0.3.0-0 <4.0.0-0"`；构建 externals：`react`、`react/jsx-runtime`、`react-dom`、`@deepseek-ai/dsh-client-ui-primitives/client` | 插件不加载或注入依赖不满足；DSH 调整模块加载器或外部依赖 → 需改 `scripts/build.mjs` 并重新生成 `lib/client.js`；`engines.dsh` 决定能否安装 |

### 2.2 辅助依赖（不直接决定弹窗接管，但影响功能与内容）

- `src/client/runtime.js` L141–L152：`ctx.get('uiSession')?.current?.getSnapshot?.()?.key` 与 `subscribe(syncActiveSession)` —— 会话切换时重绑插件；DSH 复用 overlay 或重建 `InputTriggerController` 时依赖此路径。
- `src/client/runtime.js` L194–L201：`ctx.locale.getSnapshot?.()` —— 中英文文案（只影响语言）。
- `src/client/Picker.css`：只使用宿主主题变量（`--dsw-alias-*`、`--dsw-radius-*` 等）与自身 `.or-*` 类 —— 只影响观感，不决定接管是否成立。
- Host 数据来源：`src/host/catalog.js`、`src/host/evidence.js`、`src/host/user-files.js` 通过 `sessionQuery`、DSH 会话日志、`workspaceRegistry`、`pluginManager`、`remoteAccess` 生成文件/对话/插件列表 —— 此类接口变化通常表现为列表缺项或读取失败，而不是弹窗本身打不开。

## 3. 兼容性判定规则

1. **判据是第 2.1 节的“核心接口点”**：对于目标 DSH 版本，若以下接管方式与某个已实测通过的版本一致（接口名、调用形态、参数/字段、DOM 标记与生命周期顺序均未变化），即可**视为兼容**：
   - overlay 槽位名 `conversation.input.overlay` 及 `ctx.slots.inject` / `ctx.slots.register` 用法；
   - `inputTriggers.sessionOf(ctx)` 的 `InputTriggerController`：`track(draft, caret, guard, draftRev)`、`menu.getSnapshot().hit.trigger`、`dismiss()`、`registerSource(...)` 及 `codec`；
   - `conversation.input.for(ctx)` 的 `insertReference(reference, span)`（返回 `true`）与 `focus()`；
   - `MenuSurface`、`useAnchoredMaxHeight` 等 `@deepseek-ai/dsh-client-ui-primitives/client` 导出；
   - composer DOM 标记 `[data-composer-card]`、`[contenteditable="true"]` / `textarea`、`window` 捕获阶段按键与 `compositionstart`/`compositionend`；
   - 引用载荷结构 `{ source, ref, label, appearance?, clipboardText }` 与 `span: { start, end, draftRev }`、`dsh-session:` 引用格式；
   - `connection.fetch.register` 路由注册与 `/api/plugins/dsh-output-reference` 路径、客户端模块加载器与 `dsh.client.inject` 列表、`engines.dsh`。
2. **任一核心接口发生变化 → 旧版本的实测结论不能自动沿用**，必须按第 4 节重新实测并更新本文档；实测通过后才能写“实测通过”，不通过则记录问题、修复适配或在清单中标“不兼容”。
3. **兼容范围写法**：下限 L = 本清单记录的最小兼容 DSH 版本；上限 = 完整覆盖代码已适配的最高主版本系列 N。当前适配 3 系列：`engines.dsh = ">=0.3.0-0 <4.0.0-0"`（`0.3.0-0` 起至整个 3 系列，含全部 3.x）；适配到 4 系列后：`>=0.3.0-0 <5.0.0-0`（含全部 4.x，即使 4 系列尚未出完也一样）。只有第 2.1 节关键接口未变，才可按范围沿用清单最小版本的兼容结论；文档未列出的版本不默认兼容，`engines.dsh` 范围外的版本需按第 4 节核对/实测并更新声明与本文档后才能安装。
4. 仅视觉变量/文案/非关键内部实现变化（第 2.2 节）不改变接管方式，可仍判兼容；但建议在下一次实窗验收时复核并补一条实测记录。
5. **记录口径**：状态只用三种——
   - `实测通过`：必须写清测试日期、环境与测试范围（附证据文件）；
   - `推断可用`：必须写接口核对日期与所依据的已测版本（“第 2.1 节逐项一致”）；
   - `未验证` / `未声明兼容`：没有实测也没有接口一致依据。
   不得把推断写成实测，也不得用旧版本的测试结果代替新版本实测。

## 4. 文档模板与更新流程

### 4.1 新增版本记录模板（复制到第 1.1 节表格）

```markdown
| `<DSH 版本>` | 实测通过 / 推断可用 | `<YYYY-MM-DD>`（推断可用则写接口核对日期，测试日期写“未实测”） | `<环境与测试范围，或：第 2.1 节逐项与 <已测版本> 一致>` |
```

若需要更细的记录，在 1.2 节按以下格式追加：

```markdown
- **`<DSH 版本>` — 实测通过 / 推断可用 — `<YYYY-MM-DD>`**
  - 环境：Windows / DSH Web `<版本>`；隔离 DSH home `<lab 目录>`
  - 范围：@ 弹窗三页签、键盘选择/插入、切换会话、引用插入与发送……
  - 证据：`<验收记录文件或截图路径>`；若为接口一致推断，写“第 2.1 节与 `<已测版本>` 逐项一致，核对日期 `<YYYY-MM-DD>`”
```

### 4.2 更新流程（DSH 发新版本 / 插件适配新版本时）

1. **收集版本信息**：记录新 DSH 的完整版本号、来源（桌面版 / CLI / 隔离环境）与日期；先读 DSH 的升级说明或变更记录。
2. **逐项核对关键接口**：按第 2.1 节 9 项，在目标 DSH 安装包源码中检查（槽位、`InputTriggerController`、`insertReference`/`focus`、`MenuSurface`/`useAnchoredMaxHeight`、composer DOM 标记、引用载荷与 `span`、`uiSession`/`sessions.binding`、`connection.fetch.register`、模块加载与 `dsh.client.inject`、`engines.dsh`），逐项记“一致 / 变化 / 无法确认”。
3. **给出初判**：
   - 全部一致 → 可先记为“推断可用”；
   - 任一项变化 → 不继承旧结论，进入实测与适配。
4. **实窗回归（隔离 DSH home）**：用目标 DSH 版本启动隔离 DSH Web，安装本插件，逐项验收并记录：
   - [ ] 输入 `@` 弹出「产出引用选择器」；「文件 / 对话 / 插件」三页签可切换、可过滤
   - [ ] 原生 `@` 菜单不抢占、不叠加；`/` 斜杠命令正常
   - [ ] `↑/↓` 选择、`←/→` 切页签、`Enter`/`Tab` 插入、`Esc` 关闭；无匹配时不会发送草稿
   - [ ] 选中只插入胶囊、不发送消息；中文输入法合成中不误触
   - [ ] 切换会话、重新打开弹窗、窗口缩放后，弹窗仍锚定输入框且不被裁剪
   - [ ] 插件/计划引用插入后编辑、发送正常
   - [ ] （可选）npm 版本检测与手动更新
5. **更新本文档与版本声明**：
   - 第 1.1 节新增或更新对应行；实测通过必须写日期与范围；
   - 兼容范围变化时，先按第 3 节规则重算区间（下限=清单最小兼容版本；上限=完整覆盖已适配最高主版本系列；适配到 4 系列为 `>=<L> <5.0.0-0`）并更新本文档，再同步更新 `package.json` 的 `engines.dsh`、`cordis.patch.yml` 注释、`docs/DETAIL.zh.md` / `docs/DETAIL.en.md`、README，最后按 `D:\Code\DSHWorkspace\Create\dshPop-up 发布与 GitHub 同步操作文档.md` 发布新版本（先文档、后发布）；
   - 若本版不再保留旧接口（旧接口适配代码已删除、只走新接口）：从清单删除旧接口与旧版本条目，只保留新接口的版本范围与结论，下限上移并同步 `engines.dsh`；若仍保留旧接口适配，旧版本条目必须保留；
   - 若接口变化导致不兼容但仍声明支持旧版本：在清单中记“不兼容（版本 + 原因）”，必要时收窄 `engines.dsh`。
6. **提交与同步**：代码和本文档一并提交、同步到 GitHub（当前 npm 包 `files` 白名单不含本文件，本文件随源码仓库维护；如要随 npm 包分发，需同时调整 `package.json` 的 `files`）。在文末“维护记录”补一行。

### 4.3 判定示例

- **示例 1（沿用结论）**：若 DSH 4 系列的弹窗接管方式与已实测的 3 系列（例如 `0.3.0-rc.3`）相同——第 2.1 节 9 项接口（`conversation.input.overlay` 槽位、`InputTriggerController` 包装、`insertReference`/`span`、`MenuSurface`/`useAnchoredMaxHeight`、`data-composer-card`、`connection.fetch.register`、模块加载声明等）形态一致——则 3 系列的兼容结论对 4 系列同样成立。清单中可新增：`DSH 4.x | 推断可用 | <核对日期> | 第 2.1 节与 0.3.0-rc.3 一致`。兼容范围随之写为 `engines.dsh: ">=0.3.0-0 <5.0.0-0"`（`0.3.0-0` 起至整个 4 系列，含全部 4.x，即使 4.x 尚未出完）；更新本文档与声明并发布新插件版本后才可安装。若要写成“实测通过”，仍需按 4.2 第 4 步实窗回归并写日期。
- **示例 2（接口变化）**：若 DSH 4 改了 `InputTriggerController.track` 的参数/名称、overlay 槽位不再叫 `conversation.input.overlay`、`insertReference` 或 `span` 结构变化，或去掉了 `data-composer-card` 标记 → 不能沿用 3 系列的结论。若本版删除旧接口适配、只支持新接口（最小兼容变为 `4.0.0-0`）：从清单移除旧版本条目，只保留新接口范围，范围写 `>=4.0.0-0 <5.0.0-0` 并同步 `engines.dsh`；若仍保留旧接口，则按 4.2 实测适配后保留旧条目并决定新增“实测通过”或“不兼容”。

## 5. 维护记录

| 日期 | 变更 | 依据 |
|---|---|---|
| 2026-12-19 | 初版：登记 `0.3.0-rc.3`（实测通过，2026-12-19）、`0.3.0-rc.2`（实测通过，2026-12-18 及以前）、其他 V0.3.0（推断可用）；补充关键接口点、判定规则、模板与更新流程 | 本地源码；`docs/DETAIL.zh.md`、`docs/DETAIL.en.md`；`docs/@ 引用文件插件冷加载优化实施方案.md`；`dshPop-up npm 发布与更新验收记录.md` |
| 2026-12-19 | 补充兼容范围规则：下限=清单最小兼容版本；上限=完整覆盖已适配最高主版本系列；当前 3 系列 `engines.dsh: ">=0.3.0-0 <4.0.0-0"`，适配到 4 系列后为 `>=0.3.0-0 <5.0.0-0`（含全部 4.x）；明确接口变更/删除旧接口时的清单处理 | 同次修订：`package.json`、`cordis.patch.yml`、`docs/DETAIL.*`、README、同步操作文档 3.1.1 |
| 2026-12-25 | 更新第 2.1 节 #3/#7：`inputTriggers` 服务就绪后再注册引用 codec（服务缺失输出告警）；插件引用改用 DSH 原生语法 `@[显示名](dsh-plugin:包名)`，旧草稿 `@plugin:` 仍可解析。兼容范围不变（仍为 `>=0.3.0-0 <4.0.0-0`） | 本版代码 `src/client/runtime.js`、`src/client/controller.js`、`src/shared/catalog.js`、`test/runtime-codec.test.mjs` |
