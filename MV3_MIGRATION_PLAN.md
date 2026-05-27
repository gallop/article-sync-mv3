# 文章同步助手 MV3 改造设计

## 背景结论

当前插件无法在 Chrome 148.0.7778.179 安装/运行的主要原因是仍使用 Manifest V2。Chrome 139 之后 Manifest V2 已被 Chrome 正式移除支持，因此本插件需要迁移到 Manifest V3。

官方参考：

- Manifest V2 支持时间线：https://developer.chrome.com/docs/extensions/develop/migrate/mv2-deprecation-timeline
- MV3 迁移清单：https://developer.chrome.com/docs/extensions/develop/migrate/checklist
- blocking webRequest 迁移：https://developer.chrome.com/docs/extensions/develop/migrate/blocking-web-requests
- background service worker 迁移：https://developer.chrome.com/docs/extensions/develop/migrate/to-service-workers

## 当前源码入口

| 模块 | 当前文件 | 现状 | MV3 影响 |
| --- | --- | --- | --- |
| manifest | `manifest.json` | `manifest_version: 2` | 必须升级到 3 |
| popup/action | `browser_action` + `icon.png` | MV2 API | 改为 `action` |
| options | `index.html#/options` | 有缺失脚本引用 | 需要修复页面资源 |
| background | `libs/*.js` + `background.js` | 多脚本常驻后台页 | 改为单个 service worker 入口 |
| content scripts | `page.js`, `content.js`, `api.js`, `segmenftfault.js` | 注入多个站点 | 大体可保留，但旧 API 要替换 |
| reader/template 页面 | `view.html`, `templates.html` | 扩展页面 | 需要更新 `web_accessible_resources` 格式 |
| 平台 driver | 打包在 `background.js` | 依赖后台全局 `window`、动态执行、请求头修改 | 迁移风险最高 |

## 必须改造点

### 1. Manifest V3 基础结构

当前问题：

- `manifest.json:4` 使用 `"manifest_version": 2`
- `manifest.json:14` 使用 `browser_action`
- `manifest.json:93` 使用 `background.scripts`
- `manifest.json:86` 使用 MV2 格式的 `web_accessible_resources`
- `manifest.json:13` CSP 包含 `'unsafe-eval'` 和远程脚本域名

目标设计：

```json
{
  "manifest_version": 3,
  "action": {
    "default_icon": "icon.png"
  },
  "background": {
    "service_worker": "background-sw.js"
  },
  "web_accessible_resources": [
    {
      "resources": ["view.html", "templates.html", "autoformat.js", "inject.js", "images/*"],
      "matches": ["http://*/*", "https://*/*"]
    }
  ],
  "host_permissions": ["http://*/*", "https://*/*"]
}
```

注意：这只是结构方向，不能直接覆盖当前文件。当前后台脚本依赖多个库和全局变量，需要先完成 service worker 打包。

### 2. Background 常驻页迁移为 Service Worker

当前问题：

- MV2 后台页是常驻运行环境，`background.js` 依赖 `window`、`localStorage`、长生命周期内存状态。
- MV3 service worker 会被 Chrome 挂起和恢复，不能假设内存常驻。
- 当前后台入口加载多个脚本：`jquery`、`xmlrpc`、`aliyun-oss`、`CryptoJS`、Google Analytics bundle、`background.js`。

目标设计：

- 新建 `background-sw.js` 作为唯一入口。
- 使用构建工具把后台依赖打包成一个 worker 可运行文件。
- 将后台逻辑拆分为：
  - `src/background/index.js`：service worker 入口
  - `src/background/router.js`：消息路由
  - `src/background/storage.js`：`chrome.storage.local` 封装
  - `src/background/tasks.js`：同步任务队列
  - `src/background/drivers/*`：平台 driver
  - `src/background/request-rules.js`：请求头规则/DNR 规则管理

必须处理：

- `localStorage` 改为 `chrome.storage.local`
- `window.*` 状态改为模块状态 + 持久化恢复
- `chrome.browserAction` 改为 `chrome.action`
- 后台异步响应必须显式 `return true` 或使用 Promise 包装
- 不能依赖页面 DOM、`document`、`DOMParser` 的浏览器页面能力时要验证 service worker 是否可用；不可用的解析逻辑改放 offscreen document 或 content script

### 3. 请求头修改迁移

当前高风险代码：

- `background.js:35941` 使用 `chrome.webRequest.onBeforeSendHeaders.addListener(..., ["blocking", "requestHeaders", "extraHeaders"])`
- `background.js:36114` 再次注册 `onBeforeSendHeaders`
- 多个平台 driver 构造函数调用 `modifyRequestHeaders(...)`

已发现需要改头的平台：

| 平台/域名 | 当前行为 | 建议方案 |
| --- | --- | --- |
| CSDN `bizapi.csdn.net` | 改 `Origin`/`Referer` | 优先改为 driver 请求显式 headers；必要时 DNR |
| 博客园 `i.cnblogs.com` | 改 `Origin`/`Referer`，从 Cookie 派生 XSRF header | Cookie 派生逻辑不能直接用 DNR，需重构请求流程 |
| 掘金 `api.juejin.cn` | 改 `Origin`/`Referer` | DNR 或 driver headers |
| SegmentFault `gateway.segmentfault.com` | 改 `Origin`/`Referer` | DNR 或 driver headers |
| 百家号 `baijiahao.baidu.com` | 改 `Origin`/`Referer` | DNR 或 driver headers |
| 大鱼号 `mp.dayu.com` | 改 `Origin`/`Referer` | DNR 或 driver headers |
| 豆瓣 `www.douban.com` | 改 `Origin`/`Referer` | DNR 或 driver headers |
| 慕课 `www.imooc.com/article` | 改 `Origin`/`Referer` | DNR 或 driver headers |
| OSChina `my.oschina.net/u` | 改 `Origin`/`Referer` | DNR 或 driver headers |
| 搜狐 `mp.sohu.com/mpbp` | 改 `Origin`/`Referer` | DNR 或 driver headers |
| 雪球 `mp.xueqiu.com/xq/statuses` | 改 `Origin`/`Referer` | DNR 或 driver headers |
| 语雀 `www.yuque.com/api` | 改 `Origin`/`Referer` | DNR 或 driver headers |
| 微信/头条固定规则 | 改 `Origin`/`Referer` | DNR 动态规则 |
| B 站/豆瓣 inspectUrls | 读取请求 Cookie/URL 更新状态 | `webRequest` 非阻塞监听 + `extraHeaders` 能力需验证；必要时 content script 协作 |

迁移原则：

1. 能在 `fetch`/`axios` 请求本身设置 headers 的，优先放回 driver 内部，不再依赖全局 webRequest。
2. 必须拦截页面自身请求的，优先用 `declarativeNetRequest.updateDynamicRules`。
3. 需要读取 Cookie 并派生 token 的，不能只靠 DNR；需要改为 `chrome.cookies`、content script、或平台页面注入协作。
4. 每个平台单独回归，不要一次迁完全部平台。

### 4. 动态执行和 CSP

当前风险：

- `manifest.json:13` 使用 `'unsafe-eval'`
- `background.js` 多处 `new Function(...)`
- `background.js:8745`、`background.js:8746` 使用 `eval("require(...)")`
- `background.js:6195` 把 driver 代码作为字符串存储并执行
- `background.js:36282` 到 `36319` 的 `updateDriver` 支持动态更新/patch driver

MV3 设计选择：

| 选择 | 说明 | 建议 |
| --- | --- | --- |
| 移除动态 driver 更新 | 所有 driver 随插件包发布 | 首选，最容易通过 Chrome 限制 |
| 保留自定义 driver 文本 | 用户输入代码后执行 | 不建议，MV3 CSP 和商店政策风险极高 |
| 使用配置型 driver | 用户只填写 endpoint/字段映射，不执行代码 | 可作为长期替代 |

短期建议：先禁用 `updateDriver` 的动态代码执行能力，把内置 driver 固化到包内，确保 Chrome 148 可安装和核心同步能力可恢复。

### 5. 旧 Chrome API 替换

| 位置 | 当前 API | 替代 |
| --- | --- | --- |
| `background.js:36393` | `chrome.browserAction.setBadgeText` | `chrome.action.setBadgeText` |
| `api.js`, `content.js`, `page.js` | `chrome.extension.sendMessage` | `chrome.runtime.sendMessage` |
| `page.js:227`, `page.js:493` | `chrome.extension.onRequest` | `chrome.runtime.onMessage` |
| 多处 `chrome.extension.getURL` | 旧 API | `chrome.runtime.getURL` |

### 6. 资源缺失和页面运行风险

当前 `index.html` 引用了：

- `libs/thrift/thrift.js`
- `libs/thrift/thrift-js-binary-protocol.js`

但当前目录没有 `libs/thrift`。这通常不会阻止插件安装，但会导致 options 页面运行时报错。迁移时要么补齐依赖，要么删除无用引用。

`templates.html` 引用了 Google Fonts 远程样式。MV3 扩展页面建议尽量使用本地资源，避免 CSP 和离线可用性问题。

## 推荐架构

```mermaid
flowchart LR
  Action["Popup / Options"] --> Router["runtime message router"]
  Content["content scripts"] --> Router
  Router --> Storage["storage adapter"]
  Router --> Tasks["sync task queue"]
  Tasks --> Drivers["platform drivers"]
  Drivers --> Net["fetch / axios wrapper"]
  Drivers --> Rules["DNR dynamic rules"]
  Rules --> ChromeDNR["chrome.declarativeNetRequest"]
  Storage --> ChromeStorage["chrome.storage.local"]
```

核心约束：

- `background-sw.js` 只做路由、任务调度、持久化恢复，不直接承载全部平台细节。
- driver 必须是可静态打包的模块，不能运行远程代码。
- 任务状态必须能从 `chrome.storage.local` 恢复，不能只放内存。
- 请求头能力必须按平台收敛，不能保留全局任意修改。

## 分阶段落地计划

### Phase 0：建立可改造工程外壳

目标：让迁移可持续开发，而不是继续直接改压缩大包。

任务：

- 建立 `src/` 目录和构建脚本。
- 把 `manifest.json` 生成或维护为 MV3 版本。
- 新建 `background-sw.js` 最小入口。
- 保留现有 HTML/CSS/静态资源。
- 修复 `index.html` 缺失的 thrift 依赖引用。

验收：

- Chrome 148 开发者模式能加载插件。
- 扩展详情页无 manifest 级错误。
- action 图标显示。
- options 页面能打开，控制台没有资源 404。

### Phase 1：消息路由和基础 UI 恢复

目标：插件能打开页面，content script 能和后台通信。

任务：

- 替换 `chrome.extension.*` 为 `chrome.runtime.*`。
- 替换 `browserAction` 为 `action`。
- 实现 `getCache`、`setCache`、`getAccount`、`addTask` 的 MV3 版本。
- 把 `localStorage` 后台数据迁移到 `chrome.storage.local`。
- 建立 storage migration：首次运行时把旧 key 迁移成新结构。

验收：

- 内容脚本能显示同步入口。
- options/popup 页面能读写配置。
- 添加同步任务后 badge 数字能更新。

### Phase 2：后台任务队列迁移

目标：同步任务在 service worker 生命周期下可靠运行。

任务：

- 把任务队列从内存改为持久化队列。
- service worker 启动时恢复 `wait`、`uploading`、`failed` 任务。
- 对长任务加入 checkpoint，避免 worker 挂起后状态丢失。
- 通知 API 保留，错误通知可追踪 task id。

验收：

- 添加任务后关闭/重开浏览器，任务状态仍可恢复。
- 单个任务失败不会阻塞其他任务。
- badge 与队列状态一致。

### Phase 3：请求头能力迁移

目标：逐个平台恢复文章发布/图片上传能力。

任务：

- 建立 `request-rules.js`，封装 DNR 动态规则注册。
- 将固定 `Origin`/`Referer` 修改迁移成 DNR 或 driver 内 headers。
- 将 Cookie 派生 token 的平台单独重构。
- 每个平台建立最小 smoke test：获取账号、创建草稿、上传图片。

建议优先级：

1. WordPress/Typecho：不依赖复杂平台请求头，先恢复。
2. 微信公众号：用户价值高，但页面交互和请求头风险高。
3. CSDN/掘金/博客园/知乎：技术平台优先。
4. 头条/百家号/B 站/微博等：逐个验证。

验收：

- 每个平台至少完成账号识别和草稿创建。
- DNR 动态规则可清理，不残留过期规则。
- 请求失败时能输出平台、接口、状态码和错误摘要。

### Phase 4：移除动态代码执行

目标：满足 MV3 CSP，降低被 Chrome 拦截风险。

任务：

- 移除 `'unsafe-eval'`。
- 删除或重写 `updateDriver` 动态执行逻辑。
- 将 `new Function` 解析页面变量的逻辑改为安全解析：
  - 优先从 JSON script、meta、DOM 属性提取。
  - 必要时使用受控正则提取 JSON 片段并 `JSON.parse`。
  - 不执行页面返回的脚本文本。
- 移除 `eval("require(...)")` 相关兼容分支。

验收：

- MV3 CSP 不包含 `unsafe-eval`。
- 扩展页面和 service worker 控制台无 CSP violation。
- Chrome 加载插件无 “remotely hosted code”/动态代码执行风险提示。

## 建议任务拆分

1. `manifest-v3-shell`：创建 MV3 manifest 和最小 service worker，做到可安装。
2. `api-compat-layer`：统一封装 `runtime.sendMessage`、`runtime.getURL`、`action.setBadgeText`。
3. `storage-adapter`：实现后台存储适配和旧数据迁移。
4. `message-router`：重写后台消息路由，覆盖现有 action。
5. `task-queue`：将同步任务队列改为持久化和可恢复。
6. `dnr-rule-manager`：封装动态请求头规则。
7. `driver-static-bundle`：把内置 driver 静态模块化，禁用动态 driver。
8. `platform-wordpress-typecho`：先恢复低风险平台。
9. `platform-weixin`：恢复微信公众号能力。
10. `platform-tech-sites`：恢复 CSDN、掘金、博客园、知乎等。
11. `remove-eval-csp`：清理 `new Function`、`eval`、远程脚本和 CSP。
12. `regression-checklist`：建立手动回归清单和 smoke test 文档。

## 风险评估

| 风险 | 等级 | 原因 | 应对 |
| --- | --- | --- | --- |
| MV3 service worker 生命周期 | 高 | 当前任务队列依赖常驻后台 | 持久化队列 + checkpoint |
| 请求头修改 | 高 | 多平台依赖 `webRequestBlocking` | DNR + driver headers + 平台拆分 |
| 动态 driver | 高 | MV3 CSP/远程代码限制 | 固化内置 driver，配置化替代 |
| 平台接口变化 | 高 | 当前代码最早有 2022 年资源，部分平台 API 可能已变 | 每个平台 smoke test |
| 缺失源码/构建链 | 中 | 当前是打包产物，未见原始工程 | 先建立新工程外壳，再逐步抽取 |
| options 页面缺失依赖 | 中 | `libs/thrift` 不存在 | 删除无用引用或补齐 |
| Google Analytics/远程资源 | 中 | MV3 CSP 和商店政策风险 | 删除或本地化 |

## 初始验收清单

在 Chrome 148 开发者模式加载插件后检查：

- `chrome://extensions` 无 manifest 错误。
- service worker 状态可打开，控制台无启动异常。
- action 图标可点击。
- options 页面可打开。
- `view.html`、`templates.html` 可通过 `chrome.runtime.getURL` 打开。
- 内容脚本在普通文章页注入成功。
- 微信公众号后台页注入成功。
- `getCache`、`setCache`、`getAccount`、`addTask`、`callDriverMethod` 消息可正常返回。
- 至少一个平台可以完成账号识别。
- 至少一个平台可以创建草稿。

## 推荐下一步

先执行 Phase 0 和 Phase 1，目标只定为“Chrome 148 可加载 + 基础 UI/消息通信可用”。不要一开始就承诺所有平台同步能力全部恢复。这个插件的核心复杂度不在 manifest，而在平台 driver 与请求头策略。
