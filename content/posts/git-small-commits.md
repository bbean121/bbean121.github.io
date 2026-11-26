---
title: 让 Git 提交成为写给未来的工作笔记
date: 2026-11-18
category: 工程实践
tags: [Git, 工作流, 工程]
description: 一次清晰的提交，是对问题、改动和验证的简短说明。把变更拆小，把原因写明，未来的自己会更容易接着往下走。
---

## 提交应该回答什么

几周之后再看一段代码，最难恢复的往往不是它做了什么，而是为什么要这样做。

一次好的提交可以帮助恢复这个上下文：当时遇到了什么问题，这个改动让行为如何变化，又做过哪些验证。

## 让一次提交围绕一个问题

假设正在修复文章页的移动端溢出，同时也发现了一个拼写错误。可以把两件事拆开，让每次提交都更容易理解和回退。

```bash
git status
git diff
git add -p
git diff --cached
git commit
```

`git add -p` 允许逐块选择变更。在按下提交之前，再看一遍暂存区的 diff，能发现不少随手带进去的调试代码。

## 写清原因与结果

下面是一个简短的示例：

```text
fix: prevent article code blocks from widening mobile pages

Long code lines could stretch the main grid column beyond the viewport.
Allow the column to shrink and keep horizontal scrolling inside code blocks.

Checked article pages at narrow and wide viewport sizes.
```

标题说明改了什么，正文补充触发场景和验证方式。不需要把文件里每一行改动再复述一次。

## 一个适合博客的习惯

发布文章前，可以先看一眼 Markdown 的差异，再确认标题、日期、分类和图片链接。把文章和与它相关的图片放进同一次提交，也更方便迁移和回看。

工具的价值，是让思考更容易被保存下来。
