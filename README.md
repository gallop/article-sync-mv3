# 文章同步助手（Manifest V3 版）

一键把文章同步到多个内容平台的 Chrome 扩展。

原版插件为 Manifest V2，自 Chrome 138 起已无法安装（Chrome 已逐步禁用 MV2）。本项目在开源项目 [wechatsync/Wechatsync](https://github.com/wechatsync/Wechatsync) 的基础上，将其迁移到 Manifest V3，使插件可以在最新版 Chrome 中安装和运行。

## 支持平台

已恢复「识别登录账号 + 保存草稿」基础闭环的平台：

- 微信公众号
- 知乎
- 微博
- 头条号
- Bilibili
- CSDN
- 掘金

WordPress / Typecho 的同步流程（XML-RPC，仅正文）已迁移，添加账号的页面可以正常使用，添加后的账号会出现在网页内的同步面板里。其中 WordPress 已实测通过；Typecho 的代码路径已恢复，但尚未实测。

目前界面上没有打开「添加账号」页的入口，需要手动打开：在 `chrome://extensions/` 开启「开发者模式」，找到本插件的 ID，然后在地址栏输入 `chrome-extension://<ID>/index.html#/add-account`。

设置页「关于」里显示的是原项目的名称、版本号和链接。

各平台图片上传、标签/分类/封面、富文本细节仍在逐平台完善，详见 [MV3_MIGRATION_STATUS.md](MV3_MIGRATION_STATUS.md)。

## 已知问题

- **添加 WordPress / Typecho 账号没有界面入口**：添加账号的页面本身可用，但设置页和同步面板上都没有打开它的按钮，只能按「支持平台」一节的方法手动输入地址。
- **三个旧版页面没有入口**：`editor.html`（编辑器）、`view.html`（阅读视图）、`templates.html`（排版方案）是原项目留下的页面，已不在本插件的同步流程里，界面上没有打开它们的入口。前两个可以正常加载，`templates.html` 仍是空白页。
- 除上面列出的 7 个平台外，其余平台的适配尚未迁移到 MV3。

## 安装

1. 下载或克隆本仓库，解压（如果下载的是压缩包）。
2. 打开 `chrome://extensions/`。
3. 开启右上角的「开发者模式」。
4. 点击「加载已解压的扩展程序」，选择仓库根目录（包含 `manifest.json` 的文件夹）。

## 使用

1. 先在浏览器中登录你要同步的目标平台。要同步到自己的 WordPress / Typecho 站点，先按「支持平台」一节的方法添加站点账号。
2. 打开一篇文章页面，点击工具栏上的扩展图标，或在页面上点右键选择「同步当前文章」。
3. 在弹出的面板中勾选目标平台，点击「同步」。
4. 建议第一次先只选一个平台、保存为草稿，确认排版和图片效果后，再多平台同发。

如果扩展重新加载后旧页面报 `Extension context invalidated`，刷新文章页面即可恢复。

## 权限与数据说明

- `host_permissions（<all_urls>）` 与 `cookies`：读取你已登录平台的登录态，并调用各平台接口创建草稿、上传图片。同步请求由浏览器直接发往各平台，不经过任何中间服务器。
- `declarativeNetRequest`：为本插件自己发出的请求改写 `Origin` / `Referer`。这些规则只对本插件发起的请求生效，不影响你在浏览器里的正常访问。
- `storage`：在本地保存任务状态，以及你手动添加的站点账号。WordPress / Typecho 的账号密码是明文存储的。这些数据不会离开你的浏览器。
- 打开设置页只会加载扩展自己的文件，不会访问外部服务器。设置页和添加账号页上的 GitHub、官网、教程和打赏链接都指向原项目。
- 打开同步面板或插件自己的页面时，插件会向已支持的各平台查询一次登录状态，用来列出可用的账号。
- 原项目里让第三方网页触发同步的页面桥接（`api.js`、`api-page-bridge.js`）已移除，因为它不校验来源网页，任意网页都能读取账号信息并触发同步。
- 旧版阅读视图 `view.html` 仍允许被网页嵌入：网页可以往它投递要显示的文章内容（其中的图片等资源会被加载），但读不回任何数据，投递内容里的脚本也无法在扩展中执行。要发布文章，必须由你本人在这个页面里勾选账号并点击「同步」。

## MV3 迁移要点

- `background.js`（MV2 后台页）→ `background-sw.js`（Service Worker）
- 阻塞式 `webRequest` 请求头改写 → `declarativeNetRequest` 动态规则，并限定为只对本插件自身发起的请求生效
- 移除不校验来源网页的页面桥接接口（`api.js`、`api-page-bridge.js`）
- 修复设置页在 MV3 下空白的问题：页面根组件改为显式 render 函数，不再依赖运行时模板编译
- 三个旧版页面（`editor.html`、`view.html`、`templates.html`）做了同样的修复，并改用 `mv3-compat.js` 和 `chrome.runtime.*` 接口
- 恢复 7 个主要平台的账号探测与草稿保存，并合并到同步面板
- 修复扩展重新加载后旧页面的 `Extension context invalidated` 报错
- 新增头条号草稿续编辅助脚本 `toutiao-draft-helper.js`

迁移设计与进度详见 [MV3_MIGRATION_PLAN.md](MV3_MIGRATION_PLAN.md) 与 [MV3_MIGRATION_STATUS.md](MV3_MIGRATION_STATUS.md)。

## 致谢与开源协议

本项目基于 [wechatsync/Wechatsync](https://github.com/wechatsync/Wechatsync) 修改而来，感谢原项目作者的开放与分享。

原项目采用 GPL-3.0 协议，本项目作为其衍生作品，同样以 [GPL-3.0](LICENSE) 协议开源。

仓库里的 `background.js`、`editor.js`、`popup.js`、`viewer.js`、`template.js` 等是原项目源码的编译产物。它们对应的公开源码是原仓库重写为 TypeScript 工程之前的版本，见原仓库的 [`old` 分支](https://github.com/wechatsync/Wechatsync/tree/old)（最新公开提交 [`9d9b928`](https://github.com/wechatsync/Wechatsync/commit/9d9b9283a6a7f177881c884e901632880a0a0da6)）。原仓库的默认分支现已不包含这些源码。
