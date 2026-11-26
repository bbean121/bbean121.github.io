---
title: 理解 Attention：从直觉到一个最小实现
date: 2026-11-24
category: 机器学习
tags: [深度学习, Attention, Python]
description: 把注意力机制理解成一次带权重的信息检索。先弄清 Query、Key、Value 各自的角色，再用几行代码走完计算过程。
---

## 先从一个问题开始

阅读一句话时，我们不会对每一个词投入完全相同的注意。理解一个代词，往往需要回到它所指代的名词；理解动作，则可能需要关注句子的主语。

Attention 提供了一种可学习的方式：根据当前需要的信息，为不同位置分配不同的权重，再把信息组合起来。

## Query、Key 与 Value

可以把这个过程看成检索：

- **Query**：我现在想找到什么。
- **Key**：每条信息用来参与匹配的特征。
- **Value**：匹配之后实际提取的内容。

这三者不是三个固定的词，而是向量。自注意力中，它们通常由同一组输入通过不同的线性映射得到。

## 计算过程

缩放点积注意力的常见写法是：

$$
\operatorname{Attention}(Q,K,V)=\operatorname{softmax}\left(\frac{QK^T}{\sqrt{d_k}}\right)V
$$

这里的 $d_k$ 是 Key 向量的维度。计算首先获得 Query 与每个 Key 的相似度，再用 softmax 把分数变成权重，最后对 Value 求加权和。

## 一个最小的实现

下面只展示核心计算，省略批次、多头与掩码，便于直接看清数据流：

```python
import numpy as np

def attention(query, keys, values):
    scores = query @ keys.T / np.sqrt(keys.shape[-1])
    scores = scores - scores.max(axis=-1, keepdims=True)
    weights = np.exp(scores)
    weights /= weights.sum(axis=-1, keepdims=True)
    return weights @ values, weights
```

减去最大值不会改变 softmax 的结果，可以减少指数计算溢出的风险。

### 检查张量形状

假设序列长度为 $n$，每个 Key 的维度为 $d_k$，每个 Value 的维度为 $d_v$：

| 张量 | 形状 | 含义 |
| --- | --- | --- |
| Q | n × d_k | 每个位置提出的查询 |
| K | n × d_k | 每个位置参与匹配的键 |
| QK^T | n × n | 位置之间的匹配分数 |
| 输出 | n × d_v | 聚合后的信息 |

## 继续追问

理解公式只是开始。可以试着构造几个特别小的向量，观察改变 Query 之后，权重如何移动。再进一步考虑：如果某些位置不允许被看到，应该在 softmax 之前还是之后加上掩码？

把这些问题逐个实验一遍，机制就会比公式更具体。
