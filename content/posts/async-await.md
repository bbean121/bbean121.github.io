---
title: async / await 里的等待，究竟发生在哪里
date: 2026-11-12
category: 前端开发
tags: [JavaScript, 异步, 前端]
description: await 暂停的是当前异步函数后续的执行。把依赖关系看清楚，才能决定哪些请求可以一起发起，哪些必须按顺序进行。
---

## 从两个请求开始

假设页面需要加载文章列表和分类信息。两者互不依赖，可以先发起两个请求，再一起等待结果。

```javascript
const [postsResponse, categoriesResponse] = await Promise.all([
  fetch('/posts.json'),
  fetch('/categories.json'),
]);

if (!postsResponse.ok || !categoriesResponse.ok) {
  throw new Error('页面数据加载失败');
}

const [posts, categories] = await Promise.all([
  postsResponse.json(),
  categoriesResponse.json(),
]);
```

这些地址是说明数据流的示意接口，实际项目中需要替换成真实的数据源。

## await 暂停了什么

`await` 会让当前异步函数的后续代码等待 Promise 的结果。它不会把整个 JavaScript 运行环境锁住，浏览器仍然可以处理其他任务。

因此，界面里的「正在加载」状态需要显式表达。网络请求发出之后，按钮是否还能继续点击、页面是否显示进度，都属于交互逻辑的一部分。

## 有依赖时顺序执行

如果第二个请求需要第一个请求产生的文件标识，就应该按顺序执行：

```javascript
const upload = await uploadMarkdown(file);
await publishPost({ fileId: upload.id, title });
```

把有依赖的操作塞进 `Promise.all`，并不会自动解决顺序问题。

## 错误与收尾

一个提交动作通常需要三个阶段：开始时禁用按钮，失败时显示可操作的提示，无论成功失败都恢复界面状态。

```javascript
button.disabled = true;

try {
  await savePost();
  showMessage('保存成功');
} catch (error) {
  showMessage(error.message || '保存失败，请重试');
} finally {
  button.disabled = false;
}
```

清楚地表达依赖和状态，能让异步代码更接近实际的业务过程。
