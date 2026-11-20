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

另外支持通过账号添加 WordPress / Typecho 站点（账号仅保存在本地 `chrome.storage.local`，正文同步已恢复，图片重新上传待迁移）。

各平台图片上传、标签/分类/封面、富文本细节仍在逐平台完善，详见 [MV3_MIGRATION_STATUS.md](MV3_MIGRATION_STATUS.md)。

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

## 权限说明

- `host_permissions（<all_urls>）` 与 `cookies`：用于读取你已登录平台的登录态，并调用各平台官方接口创建草稿、上传图片。同步动作只在你的浏览器本地发生。
- `storage`：本地保存你的站点账号与任务状态。你的账号与任务数据只保存在本地浏览器中。

## MV3 迁移要点

- `background.js`（MV2 后台页）→ `background-sw.js`（Service Worker）
- 阻塞式 `webRequest` 请求头改写 → `declarativeNetRequest` 动态规则
- 恢复 7 个主要平台的账号探测与草稿保存，并合并到同步面板
- 修复扩展重新加载后旧页面的 `Extension context invalidated` 报错
- 新增头条号草稿续编辅助脚本 `toutiao-draft-helper.js`

迁移设计与进度详见 [MV3_MIGRATION_PLAN.md](MV3_MIGRATION_PLAN.md) 与 [MV3_MIGRATION_STATUS.md](MV3_MIGRATION_STATUS.md)。

## 致谢与开源协议

本项目基于 [wechatsync/Wechatsync](https://github.com/wechatsync/Wechatsync) 修改而来，感谢原项目作者的开放与分享。

原项目采用 GPL-3.0 协议，本项目作为其衍生作品，同样以 [GPL-3.0](LICENSE) 协议开源。
