#!/usr/bin/env node
import fs from 'node:fs';
import path from 'node:path';

const args = process.argv.slice(2);
const title = args.find((a) => !a.startsWith('--'));
const categoryArg = args.find((a) => a.startsWith('--category='));
const slugArg = args.find((a) => a.startsWith('--slug='));

if (!title) {
  console.error('用法: npm run new-post -- "文章标题" [--category=papers|notes|components] [--slug=my-post-slug]');
  process.exit(1);
}

const allowed = new Set(['papers', 'notes', 'components']);
const category = categoryArg ? categoryArg.split('=')[1] : 'papers';
if (!allowed.has(category)) {
  console.error(`无效分类: ${category}，可选值: papers | notes | components`);
  process.exit(1);
}

const today = new Date().toISOString().slice(0, 10);
const rawSlug = slugArg
  ? slugArg.split('=')[1]
  : `${today}-${title
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '') || 'draft'}`;

const slug = rawSlug.replace(/\.md$/, '');
const filePath = path.resolve(process.cwd(), 'src/content/posts', `${slug}.md`);

if (fs.existsSync(filePath)) {
  console.error(`文件已存在: ${filePath}`);
  process.exit(1);
}

const template = `---
title: "${title.replace(/"/g, '\\"')}"
description: "在这里填写 60~120 字的中文摘要，用于首页卡片、搜索引擎描述和 X 链接预览。"
pubDate: ${today}
category: ${category}
tags:
  - AI
featured: false
draft: true
sourceUrl: ""
xHook: "用 1~2 句话概括这篇内容最抓人的核心结论，供生成 X 推文草稿时使用。"
---

## 核心结论

- 要点一：
- 要点二：
- 要点三：

## 详细解读

在这里展开正文……

## 实操建议 / 总结

写下读者读完后可以立刻采取的行动。
`;

fs.mkdirSync(path.dirname(filePath), { recursive: true });
fs.writeFileSync(filePath, template, 'utf8');
console.log(`已创建文章草稿: ${filePath}`);
console.log('提示：写完后将 frontmatter 中的 draft: true 改为 false，并删掉空的 sourceUrl 字段。');
