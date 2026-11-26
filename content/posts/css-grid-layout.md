---
title: 用 CSS Grid 搭建一个舒服的双栏布局
date: 2026-11-21
category: 前端开发
tags: [CSS, 布局, 前端]
description: 主内容自适应，侧栏保持舒适的宽度，小屏幕下自然变为单栏。一个简单的双栏页面，也值得把细节做得更好。
---

## 从内容出发

个人博客的主要任务是阅读。侧栏可以提供作者信息、分类与标签，但不应该挤压正文。

因此，桌面端让主内容获得剩余空间，侧栏使用固定宽度；屏幕变窄后，再把辅助内容移动或隐藏。

## 最小布局

```css
.layout {
  display: grid;
  grid-template-columns: minmax(0, 1fr) 280px;
  gap: 32px;
  max-width: 1160px;
  margin-inline: auto;
  padding-inline: 24px;
}

@media (max-width: 720px) {
  .layout {
    grid-template-columns: minmax(0, 1fr);
  }
}
```

这里值得关注的是 `minmax(0, 1fr)`。把最小宽度显式设为零，可以让内容区在需要时收缩，避免长代码等内容撑开整个网格。

## 处理长内容

布局不会自动解决所有溢出问题。文章里的代码、表格和图片还需要各自的约束：

```css
.article {
  min-width: 0;
  overflow-wrap: anywhere;
}

.article pre,
.article table {
  max-width: 100%;
  overflow-x: auto;
}

.article img {
  max-width: 100%;
  height: auto;
}
```

让局部内容滚动，通常比让整个页面横向溢出更容易阅读。

## 留白也是设计

布局完成后，试着在真实内容上观察：

- 标题有两行时，卡片是否仍然自然。
- 标签很多时，会不会挤到阅读时间。
- 正文中的长链接是否会超出屏幕。
- 手机端是否可以直接开始阅读。

舒服的页面来自这些细节，而不仅仅是把两列摆在一起。
