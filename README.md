# 知行 · 技术手记

一个只负责把 Markdown 文件变成博客的静态网站。保留森林横幅、文章列表和阅读页。

线上地址：[bbean121.github.io](https://bbean121.github.io/)

## 写文章

把 UTF-8 编码的 `.md` 或 `.markdown` 文件放到这个文件夹：

```text
D:\Desktop\blog\zhixing-blog\content\posts\
```

支持中文文件名、空格和子文件夹。普通 Markdown 就能用，不必填写额外配置：

```markdown
# 我的第一篇文章

这里是正文。

## 一个小标题

继续写下你的内容。
```

标题取自第一个一级标题，没有一级标题时使用文件名。摘要自动从正文提取。代码块、表格、任务列表和数学公式会转换为对应的阅读排版。

需要指定标题、日期或摘要时，可以在文件开头添加可选信息：

```yaml
---
title: 我的第一篇文章
date: 2026-11-28
description: 这是一段可选摘要。
---
```

有日期的文章按日期从新到旧排列，其余按文件名排列。文件名决定文章网址，更新内容时保持文件名即可。

## 本地查看

在项目根目录运行：

```powershell
npm ci
npm run dev
```

打开终端显示的本机地址，通常是 `http://127.0.0.1:4321/`。新增、修改或删除文章后，页面会自动刷新。项目自带 Node 24 运行时，不需要替换电脑已有的 Node。

## 更新线上博客

将文章提交并推送到已连接的 GitHub 仓库：

```powershell
git add content/posts public/images
git commit -m "更新文章"
git push github main
```

GitHub Actions 会自动生成并部署博客。等待仓库 Actions 成功后，线上页面就会更新。也可以在 GitHub 仓库的 `content/posts/` 中上传或编辑 Markdown 后提交。

## 图片

把图片放到 `public/images/`，然后在文章中引用：

```markdown
![图片说明](/images/example.png)
```

## 项目结构

```text
content/posts/               Markdown 文章
public/images/               图片
config/site.json             博客名称与封面短句
src/                         Markdown 渲染与页面样式
.github/workflows/deploy.yml  自动部署
```

现有八篇文章是示例，可替换为自己的内容。删除文件夹中的文章并提交，线上也会移除对应页面。

验证与构建：`npm test`、`npm run build`、`node scripts/check-build.mjs`。
