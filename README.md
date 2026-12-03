# 铭记 MingJi · 手机版 PWA

已发布地址：**https://wq128wqs821.github.io/mingji/**

这是一个**完全本地**的手机版：任务保存在手机浏览器的 localStorage 中，不需要电脑，也不需要云同步。

## 在手机上安装

发布到 GitHub Pages / Netlify 后，用 **Edge Android** 打开 HTTPS 地址：

1. 打开页面
2. 点右上角 `⋮`
3. 选择“安装应用”或“添加到主屏幕”
4. 名称填“铭记”
5. 如果出现“作为窗口打开”，勾选
6. 以后从桌面图标打开

手机上不需要安装 GitHub，也不需要登录 GitHub。GitHub Pages 只是存放网页文件的地方。

如果 Edge 只创建快捷方式、不提供独立窗口，可以改用 Chrome 安装同一个地址。应用代码完全相同。

## 数据说明

- 任务、设置、导出数据都只在这台手机的浏览器里
- 清除浏览器数据会清空任务，请定期“导出数据”
- 换浏览器或换手机会得到一套新的本地数据；用“导出/导入 JSON”迁移
- 没有账号、没有云同步、没有后台上传

## 发布到 GitHub Pages

1. 在电脑上新建一个 **Public** 仓库，例如 `mingji`
2. 把本目录 `mobile/` 里面的文件上传到仓库**根目录**
   - `index.html` 必须在根目录
   - 不要上传 `icon-source.png`
3. 仓库 Settings → Pages
4. Source 选择 `Deploy from a branch`
5. 分支 `main`，目录 `/(root)`，保存
6. 等待 1–2 分钟，访问：

```text
https://你的用户名.github.io/mingji/
```

## 更新版本

修改文件后需要让浏览器更新缓存：

1. 把 `sw.js` 里的 `CACHE` 版本号加一，例如 `mingji-pwa-v4` → `mingji-pwa-v5`
2. 重新上传
3. 手机上关闭应用再打开；或在 Edge 设置中清除该站点缓存

## 文件说明

- `index.html`：页面入口
- `engine.js`：中文时间解析 + 本地排程器
- `local-backend.js`：把 `/api` 请求映射到 localStorage
- `app.js`：界面逻辑
- `styles.css` / `mobile.css`：样式
- `manifest.webmanifest`：PWA 配置
- `sw.js`：离线缓存
- `icon-192.png` / `icon-512.png`：手机图标

## 数据备份

应用内左侧/移动端“导出数据”会下载：

```text
mingji-backup-YYYYMMDD.json
```

设置页“从备份恢复”可以导入这个文件。
