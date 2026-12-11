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

## 当前限制

- 除 WordPress/Typecho/微信公众号/知乎/微博/头条号/Bilibili/CSDN/掘金 外的平台 driver 尚未迁移到 MV3 静态模块。
- 动态 driver 更新已在 MV3 外壳中禁用，因为 MV3 不适合继续执行用户/远程 JS 代码。
- DNR 规则只能覆盖固定请求头修改，复杂 token 逻辑已在已恢复平台中逐步改为静态实现。
- 原 `background.js` 仍保留在目录中，但已不再由 MV3 manifest 加载。
- WordPress/Typecho 当前先恢复正文同步，图片重新上传尚未迁移。
- 本轮 7 个平台当前先恢复“识别登录账号 + 保存草稿”的基础闭环，图片上传、标签/分类/封面、平台富文本细节仍需逐个平台细化。
- 设置页（`index.html`）在 MV3 下渲染为空：`popup.js` 的根实例没有 render 函数，依赖运行时模板编译，而编译用的 `new Function` 被 MV3 CSP 拦截。添加 WordPress/Typecho 账号的界面因此不可用。
- `editor.html`、`templates.html`、`view.html` 打开后空白：三个 bundle 顶层仍调用 `chrome.extension.getBackgroundPage().db`，在 MV3 下启动即抛 `TypeError`。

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
- 设置页与“添加账号”页渲染为空；`editor.html`、`templates.html`、`view.html` 启动报错（见“当前限制”）。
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

## 下一步

1. 在 Chrome 148 重新加载扩展，分别登录微信公众号、知乎、微博、头条号、Bilibili、CSDN、掘金后验证账号列表。
2. 用一篇普通微信公众号文章测试 7 个平台的草稿保存结果。
3. 根据失败平台的具体响应继续补 token、表单字段、风控字段或请求头。
4. 迁移 WordPress/Typecho 图片上传。
5. 继续抽取下一批平台 driver，建议优先百家号、博客园、SegmentFault。
