# 知行 · 技术手记

按参考博客的 SimpleMemory 外观制作的个人博客：森林全屏封面、左上角 MENU、黑色抽屉导航、白底单栏文章列表，以及短封面的文章页。使用 Astro 生成静态页面，部署到 GitHub Pages；文章是普通的 Markdown 文件，不需要数据库。

包含首页、分类与标签、时间归档、文章目录、全文搜索、分页、深浅主题、RSS、代码高亮、数学公式，以及可以导入 Markdown 的写作台。点击左上角 MENU 可进入分类、搜索和「管理 · 写文章」。当前站名、作者信息及八篇文章均为演示内容，可以直接替换。

## 本地运行

在此目录运行：

```powershell
cd D:\Desktop\blog\zhixing-blog
npm ci
npm run dev
```

打开终端显示的本机地址，通常是 `http://127.0.0.1:4321/`。写作台是 `/admin/`。

项目依赖中包含隔离的 Node 24 运行时，npm 脚本会使用它，不需要替换电脑已有的 Node。首次安装过程中，如果系统 Node 较旧，可能看到依赖的 engine 提示；安装完成后，运行脚本使用项目内的版本。

```powershell
npm test
npm run build
npm run preview
```

构建输出在 `dist/`。预览模式展示静态构建结果，不提供本地文件保存接口；要写入本地文章目录请使用 `npm run dev`。

## 写文章的三种方式

### 1. 本地写作台上传

打开 `/admin/`，拖入 UTF-8 编码的 `.md` 或 `.markdown` 文件（最大 2 MB），或直接在编辑器写作。没有 YAML 信息时，会从第一个一级标题或文件名提取标题。

补充文章设置，点击「保存到本地」。文件会保存到 `content/posts/<文章标识>.md`，随后可以查看文章。改动要同步到线上，还需要提交并推送到 GitHub。

编辑已有文章时，从文章页底部的「编辑」入口进入。系统会校验原文件，避免误覆盖同名文章或外部修改。勾选「草稿」的文件不会生成公开文章，也不会进入搜索、RSS 和 Markdown 下载列表。

### 2. 在 GitHub 直接上传

在 GitHub 仓库打开 `content/posts/`，选择 **Add file → Upload files** 上传 `.md`，然后提交。自动部署工作流会构建并更新网站。

也可以使用 GitHub 网页编辑已有文件，或在本地编辑后 `git push`。

### 3. 在线写作台提交到 GitHub

网站部署完成后，访问在线 `/admin/`：

1. 打开「GitHub 设置」，填写用户名、仓库名和实际分支（默认 `main`）。
2. 在 GitHub 的 **Settings → Developer settings → Personal access tokens → Fine-grained tokens** 创建 Token，仅选择博客仓库，授予 **Contents: Read and write**，设置合适的有效期。
3. 在写作台输入 Token，可先测试仓库和分支是否可读取。
4. 导入 Markdown 或直接编辑，点击「发布到 GitHub」，核对仓库、文件和文章信息后提交。
5. 提交成功后点击「查看构建进度」，等待 Actions 成功再访问文章。

Token 只保存在当前页面会话的内存和密码输入框，不写入 localStorage、sessionStorage、日志或源码。仓库名称和文章草稿会保存在当前浏览器。换设备前可用「导出 .md」备份。

写作台是公开可访问的静态页面；只有拥有仓库写入权限的人才能真正提交。GitHub Pages 不运行服务端上传程序，这里通过 GitHub 官方 Contents API 直接提交 Markdown。没有配置 Token 时，仍然可以导入、预览和导出。测试连接只能确认读取能力，实际写入还取决于 Token 权限和仓库分支规则。

## 部署到 GitHub Pages

GitHub Pages 支持直接从仓库发布静态网站。免费账户可以使用公开仓库；私有仓库 Pages 的支持取决于 GitHub 账户方案。参见 [GitHub 官方说明](https://docs.github.com/en/pages/getting-started-with-github-pages/what-is-github-pages)。

1. 在 GitHub 新建仓库。希望地址为 `https://你的用户名.github.io/` 时，把仓库命名为 `你的用户名.github.io`；命名为 `blog` 等其他名称时，地址通常为 `https://你的用户名.github.io/blog/`。
2. 将**本目录的内容**放到仓库根目录，包含隐藏的 `.github/`、`package.json`、`package-lock.json`、`src/`、`content/` 等。不要把外层 `zhixing-blog` 作为仓库里的额外目录。不要上传 `node_modules/` 或 `dist/`。
3. 仓库的 **Settings → Pages → Build and deployment → Source** 选择 **GitHub Actions**。
4. 推送到 `main`，或在 **Actions → Deploy blog to GitHub Pages** 手动执行。若使用其他默认分支，同时修改 `.github/workflows/deploy.yml` 的触发分支，并在写作台配置正确的分支。
5. 等待工作流成功后，Pages 设置页会显示访问地址。

部署工作流已经写好，会根据 Pages 配置自动设置站点 origin 和路径前缀，同时兼容用户主页站点与 `/仓库名/` 项目站点。无需手动改每个链接。参见 [Astro 官方部署说明](https://docs.astro.build/en/guides/deploy/github/)。

当前部署目标为 `bbean121/bbean121.github.io`，访问地址为 [https://bbean121.github.io/](https://bbean121.github.io/)。写作台已预填该仓库。首次部署需要仓库所有者完成 GitHub 授权，部署状态以仓库 Actions 和 Pages 返回的结果为准。

### 用命令行推送

先在 GitHub 新建一个空仓库，再在本目录初始化并提交，最后添加自己的远端。若本目录已经有用于 Sites 预览的 Git 记录，保留现有记录，直接添加名为 `github` 的新远端即可。

```powershell
git remote add github https://github.com/你的用户名/你的仓库名.git
git push github HEAD:main
```

如果是自己复制出来的全新目录、尚无 `.git`，先执行：

```powershell
git init -b main
git add .
git commit -m "Create personal Markdown blog"
```

需要 GitHub 登录时，在自己的终端运行 `gh auth login` 或按 Git 的登录提示操作。不要把 Token 发到聊天里或写入仓库。

## 自定义站点

修改 `config/site.json`：

| 字段 | 作用 |
| --- | --- |
| `title`、`subtitle` | 博客名称和副标题 |
| `author`、`avatarText` | 作者昵称和头像文字 |
| `bio`、`motto` | 个人简介、页脚短句 |
| `description` | 首页 SEO 描述 |
| `github`、`email` | 可选的个人链接，留空则不显示 |
| `repository` | 在线写作台的默认仓库，浏览器设置可以覆盖 |
| `url`、`base` | 非 GitHub 托管时的默认 origin 和路径前缀 |

GitHub 工作流会用实际 Pages 地址覆盖 `url`、`base`，因此示例预览地址不会影响 GitHub 站点的 canonical、RSS、站点地图和资源路径。定制域名请按 GitHub Pages 官方流程设置 DNS 和 `public/CNAME`。

作者介绍也在 `src/pages/about.astro` 中，可以替换成自己的经历和兴趣。删除 `content/posts/` 中的示例，再加入自己的文章即可。

## Markdown 格式

```markdown
---
title: 我的第一篇文章
date: 2026-11-26
category: 随笔
tags: [学习, 记录]
description: 可选摘要，留空时自动提取正文。
pinned: false
draft: false
---

## 一个小标题

从这里开始写正文。
```

文件名是文章标识，例如 `my-first-post.md` 对应 `/posts/my-first-post/`。使用小写英文字母、数字和连字符。标题、分类、标签可以使用中文。正文的二级和三级标题会自动生成文章目录。

支持 GFM 表格、任务列表、代码高亮，以及 `$...$` 行内公式、`$$...$$` 块级公式。出于发布安全，原始 HTML 按文本显示，危险链接协议会被拒绝；无需使用 `.mdx` 或执行文章中的脚本。

### 图片

把图片放到 `public/images/`，在 Markdown 中写：

```markdown
![图片说明](/images/example.png)
```

路径在构建时会加上实际站点前缀。拖入 Markdown 不会自动上传你电脑上的其他图片，引用的图片需一起放入仓库。文章也可以引用公开的 HTTPS 图片地址。

## 目录说明

```text
config/site.json                 站点资料
content/posts/*.md               文章源文件
public/images/                  图片与附件
src/pages/                      静态页面与 RSS / 搜索索引
src/scripts/editor.js            写作台交互
src/lib/github.mjs               GitHub Markdown 提交接口
scripts/local-editor.mjs         仅开发时启用的本机保存接口
.github/workflows/deploy.yml     自动部署
tests/blog.test.mjs              导入、安全边界、更新冲突和 API 测试
```

本机写作接口仅在开发服务运行时启用，校验本机 Host、Origin、请求类型和文章标识。静态产物里不包含可写入电脑文件的服务端接口。

## 验证范围

`npm test` 覆盖中文导入与导出、YAML 校验、路径限制、Markdown 安全渲染、公式和表格、本地保存冲突，以及 GitHub Contents API 请求与更新冲突。GitHub API 测试使用模拟响应；真实提交和线上 Actions 需要你的仓库授权后验证。
