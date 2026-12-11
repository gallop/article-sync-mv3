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

WordPress / Typecho 的同步流程（XML-RPC，仅正文）已迁移，但添加站点账号的设置页目前在 MV3 下无法正常显示（见「已知问题」），暂时没有可用的界面入口。

各平台图片上传、标签/分类/封面、富文本细节仍在逐平台完善，详见 [MV3_MIGRATION_STATUS.md](MV3_MIGRATION_STATUS.md)。

## 已知问题

- **设置页空白**：右键扩展图标打开的「选项」页面只显示一行标题。原因是 MV3 禁止运行时编译模板，页面根组件没有被渲染，添加 WordPress / Typecho 账号的界面因此不可用。
- **三个旧版页面打不开**：`editor.html`、`templates.html`、`view.html` 仍依赖 MV2 的后台页接口，打开后是空白页。同步面板不受影响，它直接渲染在当前网页里。
- 除上面列出的 7 个平台外，其余平台的适配尚未迁移到 MV3。

## 安装

1. 下载或克隆本仓库，解压（如果下载的是压缩包）。
2. 打开 `chrome://extensions/`。
3. 开启右上角的「开发者模式」。
4. 点击「加载已解压的扩展程序」，选择仓库根目录（包含 `manifest.json` 的文件夹）。

## 使用

1. 先在浏览器中登录你要同步的目标平台。
2. 打开一篇公众号文章页面，点击「同步该文章」。
3. 在弹出的面板中选择目标平台，点击开始同步。
4. 建议第一次先只选一个平台、保存为草稿，确认排版和图片效果后，再多平台同发。

如果扩展重新加载后旧页面报 `Extension context invalidated`，刷新文章页面即可恢复。

## 权限与数据说明

- `host_permissions（<all_urls>）` 与 `cookies`：读取你已登录平台的登录态，并调用各平台接口创建草稿、上传图片。同步请求由浏览器直接发往各平台，不经过任何中间服务器。
- `declarativeNetRequest`：为本插件自己发出的请求改写 `Origin` / `Referer`。这些规则只对本插件发起的请求生效，不影响你在浏览器里的正常访问。
- `storage`：在本地保存任务状态，以及你手动添加的站点账号。WordPress / Typecho 的账号密码是明文存储的。这些数据不会离开你的浏览器。
- 设置页里的版本检查、官网、教程和打赏链接都指向原项目。
- 插件不向网页暴露任何可供第三方网站调用的接口。原项目用于让第三方网页触发同步的页面桥接（`api.js`、`api-page-bridge.js`）已在本项目中移除，因为它不校验来源网页。

## MV3 迁移要点

- `background.js`（MV2 后台页）→ `background-sw.js`（Service Worker）
- 阻塞式 `webRequest` 请求头改写 → `declarativeNetRequest` 动态规则，并限定为只对本插件自身发起的请求生效
- 移除不校验来源网页的页面桥接接口（`api.js`、`api-page-bridge.js`）
- 恢复 7 个主要平台的账号探测与草稿保存，并合并到同步面板
- 修复扩展重新加载后旧页面的 `Extension context invalidated` 报错
- 新增头条号草稿续编辅助脚本 `toutiao-draft-helper.js`

迁移设计与进度详见 [MV3_MIGRATION_PLAN.md](MV3_MIGRATION_PLAN.md) 与 [MV3_MIGRATION_STATUS.md](MV3_MIGRATION_STATUS.md)。

## 致谢与开源协议

本项目基于 [wechatsync/Wechatsync](https://github.com/wechatsync/Wechatsync) 修改而来，感谢原项目作者的开放与分享。

原项目采用 GPL-3.0 协议，本项目作为其衍生作品，同样以 [GPL-3.0](LICENSE) 协议开源。

仓库里的 `background.js`、`editor.js`、`popup.js`、`viewer.js`、`template.js` 等是原项目源码的编译产物。它们对应的公开源码是原仓库重写为 TypeScript 工程之前的版本，见原仓库的 [`old` 分支](https://github.com/wechatsync/Wechatsync/tree/old)（最新公开提交 [`9d9b928`](https://github.com/wechatsync/Wechatsync/commit/9d9b9283a6a7f177881c884e901632880a0a0da6)）。原仓库的默认分支现已不包含这些源码。
