# MV3 改造进度

## 已完成

- `manifest.json` 已升级为 Manifest V3。
- 已新增 `background-sw.js` 作为 MV3 service worker 入口。
- 已移除 MV2 的 `background.scripts`、`browser_action`、`webRequestBlocking` 和 MV2 CSP。
- 已将 `api.js`、`content.js`、`page.js` 中的 `chrome.extension.*` 替换为 `chrome.runtime.*`。
- 已清理 `index.html` 中缺失的 `libs/thrift/*` 引用。
- 已清理 `templates.html`、`editor.html` 中的远程 Google Fonts 引用。
- 已新增基础后台消息：
  - `getAccount`
  - `addTask`
  - `getCache`
  - `setCache`
  - `setTaskStatus`
  - `refreshHeaderRules`
- 已新增持久化任务队列外壳和 action badge 更新。
- 已新增一组 DNR 动态请求头规则，用于替代部分固定 `Origin`/`Referer` 修改。
- 2026-12-11：DNR 规则已增加 `initiatorDomains: [chrome.runtime.id]`，只对本扩展自身发起的请求生效，不再影响浏览器里的普通访问。
- 已恢复 `popup.js` 配置页入口。
- 已新增 `mv3-compat.js`，兼容旧配置页依赖的 `db/currentDriver/getPublicAccounts` 后台页对象。
- 已恢复 WordPress/Typecho 账号添加校验，账号会写入 `chrome.storage.local`。
- 已恢复 WordPress/Typecho 基础同步路径：
  - 创建草稿
  - 更新草稿正文
  - 推送任务状态到内容脚本
  - 更新任务最终状态和通知
- 已优先恢复 7 个平台的 MV3 基础 driver：
  - 微信公众号
  - 知乎
  - 微博
  - 头条号
  - Bilibili
  - CSDN
  - 掘金
- 已恢复上述 7 个平台的登录账号探测，并合并到同步面板账号列表。
- 已恢复上述 7 个平台的基础草稿保存路径。
- 已恢复微信公众号群发页 `parseArticle` 基础解析路径。
- 已为 Bilibili 增加 `cookies` 权限，用于读取 `bili_jct` csrf token。
- 2026-12-11：已移除面向第三方网页的页面桥接 `api.js`、`api-page-bridge.js`（`manifest.json` 不再注入，也不再对外暴露）。原桥接不校验来源网页，任意网页都能读取账号信息并触发同步；插件自身的界面不依赖它。
- 2026-12-11：修复设置页空白。`popup.js` 的根实例没有 render 函数，依赖运行时模板编译，而编译被 MV3 CSP 拦截；已改为显式 render 函数（生成的 DOM 与原来的内联模板相同）。设置页（`index.html#/options`）和添加账号页（`#/add-account`）可正常渲染。
- 2026-12-11：`editor.js`、`viewer.js`、`template.js` 做了同样的修复，并把 MV3 下已不可用的 `chrome.extension.getBackgroundPage().db`、`chrome.extension.sendMessage`、`chrome.extension.getURL` 换成等价写法；三个页面的 HTML 在各自 bundle 之前加载 `mv3-compat.js`。`editor.html`、`view.html` 可正常加载；`templates.html` 仍渲染失败（见“当前限制”）。
- 2026-12-11：同步面板增加「添加 WordPress / Typecho 站点」按钮。点击后由 service worker 在新标签页打开 `index.html#/add-account`（新增消息 `openAddAccountPage`，只接受本扩展自身的发送方）。面板监听 `chrome.storage.onChanged`，账号存入后自动刷新列表；刷新走不触发平台探测的 `getCachedAccount`，并防止加载途中存入的账号被后到的加载结果覆盖。
- 2026-12-11：`view.html`、`templates.html` 从 `web_accessible_resources` 中移除。网页不再能嵌入或打开这两个旧页面；插件自身加载它们不受影响。

## 当前限制

- 除 WordPress/Typecho/微信公众号/知乎/微博/头条号/Bilibili/CSDN/掘金 外的平台 driver 尚未迁移到 MV3 静态模块。
- 动态 driver 更新已在 MV3 外壳中禁用，因为 MV3 不适合继续执行用户/远程 JS 代码。
- DNR 规则只能覆盖固定请求头修改，复杂 token 逻辑已在已恢复平台中逐步改为静态实现。
- 原 `background.js` 仍保留在目录中，但已不再由 MV3 manifest 加载。
- WordPress/Typecho 当前先恢复正文同步，图片重新上传尚未迁移。
- 本轮 7 个平台当前先恢复“识别登录账号 + 保存草稿”的基础闭环，图片上传、标签/分类/封面、平台富文本细节仍需逐个平台细化。
- `editor.html`（编辑器）、`view.html`（阅读视图）、`templates.html`（排版方案）是原项目的旧页面，MV3 流程中没有打开它们的入口：工具栏图标和右键菜单打开的是网页内的同步面板，旧流程用来触发它们的 `fetchArticle`、`GoTemplateCenter` 消息已不再发出。前两个页面可正常加载（`view.html` 现在只能手动输入地址打开）；`templates.html` 仍渲染失败（排版编辑组件在首次渲染时读取未初始化的数据并抛 `TypeError`），未继续修复。
- 账号列表页（`index.html#/`）加载时有一条脚本错误（`Cannot read properties of null (reading 'version')`，来自原项目检查远程驱动版本的代码），该页面同样没有入口。

## 已验证

- `manifest.json` 可被 JSON 正常解析，`manifest_version` 为 3。
- `background-sw.js` 通过 `node --check` 语法校验。
- `content.js`、`page.js`、`segmenftfault.js` 通过 `node --check` 语法校验。

### 2026-12-11 真机回环测试

在 Chrome 158 无头模式、独立临时配置目录下加载扩展实测（外部域名全部不可达，WordPress 用本地 XML-RPC 模拟服务）：

- 扩展可加载，service worker 正常启动，19 条 DNR 规则全部限定为仅对自身发起的请求生效。
- 普通网页发来的 `getAccounts` 不再得到响应（移除桥接前可读到存储的账号参数）。
- 普通网页的请求不再被请求头规则改写；扩展自身（service worker、扩展页面）发出的请求仍被改写。
- 普通网页内的同步面板可打开，能读取文章标题并列出账号。
- WordPress 同步全流程（`wp.newPost` → `wp.editPost`）跑通，任务状态为 `done`。
- 设置页与“添加账号”页当时渲染为空；`editor.html`、`templates.html`、`view.html` 当时启动报错（已于同日修复或记录，见下一小节）。
- 未验证：各内容平台的真实同步，测试环境没有登录态。
- `popup.js`、`mv3-compat.js` 通过 `node --check` 语法校验。
- 当前关键文件中未检出以下残留：
  - `manifest_version: 2`
  - `browser_action`
  - `webRequestBlocking`
  - `chrome.extension.*`
  - `chrome.browserAction`
  - `chrome.extension.getBackgroundPage`
  - `unsafe-eval`
  - `libs/thrift`
  - `fonts.googleapis.com`

### 2026-12-11 设置页与旧页面修复后的回环测试

同一环境下复测：

- 设置页（`index.html#/options`）正常渲染，无脚本错误；打开时只加载扩展自身的文件，没有外部请求。「关于」标签页是原项目的名称和链接，「配置」标签页是“关闭文章底部签名”开关。
- 驱动添加账号页自己的表单组件（填入站点地址、用户名、密码并调用它的提交方法）添加 WordPress 账号：提示“添加成功->回环博客”，账号写入 `chrome.storage.local`，随后回到 `#/options`。
- 添加后的账号出现在网页内的同步面板里。
- `editor.html` 正常渲染，从 service worker 读到账号列表；勾选账号并调用页面自己的发布方法后任务状态为 `done`（`wp.newPost` → `wp.editPost`）。
- `view.html` 正常渲染；按 `page.js` 驱动它的方式发送 `openPannel` 消息后，账号列表加载成功。
- `templates.html` 仍为空白，有 3 条渲染错误。
- 普通网页用 iframe 嵌入 `view.html` 并投递含 `<img>` 和内联事件脚本的“文章”：图片被请求，内联脚本未执行，页面没有向网页回传任何消息。修复前做同样的操作没有任何效果。
- service worker 引用的主机名全部是各平台域名；测试过程中它对外只请求了 7 个平台的登录状态接口和本地 XML-RPC。
- `popup.js`、`editor.js`、`viewer.js`、`template.js` 通过 `node --check` 语法校验。
- 四个 bundle 相对修复前只有下列替换：根实例增加 render 函数（4 处）；`chrome.extension.getBackgroundPage().db` → `window.__mv3BackgroundCompat.db`（3 处）；`chrome.extension.sendMessage` → `chrome.runtime.sendMessage`（6 处）；`chrome.extension.getURL` → `chrome.runtime.getURL`（1 处）。

### 2026-12-11 添加账号入口与网页可访问资源收窄后的回环测试

同一环境下复测。每一项新检查都先在改动前确认失败，再在改动后通过：

- 同步面板显示「添加 WordPress / Typecho 站点」；点击后新标签页打开 `index.html#/add-account`，面板提示“已在新标签页打开添加账号页”。
- 在该页面添加账号后提示“添加成功->面板博客”，已经打开的面板自动列出新账号（改动前面板里没有这个入口）。
- 账号列表还在加载时存入一个账号，新账号保留在列表里；去掉加载途中的保护后，这一检查失败（新账号被后到的加载结果覆盖）。
- 普通网页用 iframe 嵌入 `view.html` 并投递含图片和内联脚本的内容：不再产生任何请求（改动前图片会被请求）。
- 普通网页用 `window.open` 打开 `templates.html`：新标签页显示 Chrome 的拦截页（`ERR_BLOCKED_BY_CLIENT`），扩展页面脚本没有运行（改动前能加载出排版方案页）。判定依据是进入该标签页检查，而不是标签页的 URL。
- 之前的回归检查（网页桥接、请求头规则、同步面板、WordPress 同步、设置页与添加账号页、`editor.html`、`view.html`）全部通过。
- `page.js`、`background-sw.js` 通过 `node --check` 语法校验，`manifest.json` 可正常解析。

## 下一步

1. 在 Chrome 148 重新加载扩展，分别登录微信公众号、知乎、微博、头条号、Bilibili、CSDN、掘金后验证账号列表。
2. 用一篇普通微信公众号文章测试 7 个平台的草稿保存结果。
3. 根据失败平台的具体响应继续补 token、表单字段、风控字段或请求头。
4. 迁移 WordPress/Typecho 图片上传。
5. 继续抽取下一批平台 driver，建议优先百家号、博客园、SegmentFault。
