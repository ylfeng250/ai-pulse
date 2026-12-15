#!/usr/bin/env node
/**
 * 根据文章 Markdown 自动生成符合 X 算法偏好的推广草稿：
 * - 主贴（Post 1）：高密度精华总结，不放外链（避免被 X 限流）
 * - 回复（Reply 1）：附带完整文章链接与标签（利用网站大图卡片引流）
 */
import fs from 'node:fs';
import path from 'node:path';

const target = process.argv[2];

function readSiteUrlFromDotEnv() {
  const envPath = path.resolve(process.cwd(), '.env');
  if (!fs.existsSync(envPath)) return '';
  const match = fs.readFileSync(envPath, 'utf8').match(/^PUBLIC_SITE_URL\s*=\s*(.+)$/m);
  return match ? match[1].trim().replace(/^["']|["']$/g, '') : '';
}

const siteUrl = (
  process.env.PUBLIC_SITE_URL ||
  readSiteUrlFromDotEnv() ||
  'https://ai-pulse-b3e.pages.dev'
).replace(/\/$/, '');

if (!target) {
  console.error('用法: npm run x-draft -- <文章slug或文件路径>');
  console.error('示例: npm run x-draft -- ai-tools-tier-list-2026');
  process.exit(1);
}

const resolvedPath = target.endsWith('.md')
  ? path.resolve(process.cwd(), target)
  : path.resolve(process.cwd(), 'src/content/posts', `${target}.md`);

if (!fs.existsSync(resolvedPath)) {
  console.error(`找不到文章文件: ${resolvedPath}`);
  process.exit(1);
}

const raw = fs.readFileSync(resolvedPath, 'utf8');
const fmMatch = raw.match(/^---\n([\s\S]*?)\n---\n([\s\S]*)$/);
if (!fmMatch) {
  console.error('文章缺少标准 frontmatter');
  process.exit(1);
}

const [, fmRaw, body] = fmMatch;
const getField = (key) => {
  const m = fmRaw.match(new RegExp(`^${key}:\\s*(.+)$`, 'm'));
  return m ? m[1].trim().replace(/^["']|["']$/g, '') : '';
};

const tagMatches = fmRaw.match(/tags:\s*\n((?:\s*-\s*.+\n?)*)/);
const tags = tagMatches
  ? tagMatches[1]
      .split('\n')
      .map((l) => l.replace(/^\s*-\s*/, '').trim())
      .filter(Boolean)
  : [];

const title = getField('title');
const description = getField('description');
const xHook = getField('xHook') || description;
const slug = path.basename(resolvedPath, '.md');
const url = `${siteUrl}/posts/${slug}/`;

const headings = Array.from(body.matchAll(/^##\s+(.+)$/gm))
  .map((m) => m[1].trim().replace(/^\d+[\.、]\s*/, ''))
  .slice(0, 4);

const hashtags = tags.slice(0, 3).map((t) => `#${t.replace(/\s+/g, '')}`).join(' ');

const mainPost = [
  xHook,
  '',
  ...(headings.length > 0
    ? ['这篇文章重点拆解了：', ...headings.map((h, i) => `${i + 1}. ${h}`), '']
    : []),
  '完整图文整理与参考清单放在评论区 👇',
].join('\n');

const replyPost = [
  `完整阅读《${title}》：`,
  url,
  '',
  hashtags || '#AI #AI工具',
].join('\n');

const draftContent = [
  `=== X 推广草稿 (${slug}) ===`,
  '',
  '【第 1 条 · 主贴（不含外链，避免被 X 限流）】',
  '----------------------------------------',
  mainPost,
  '',
  '【第 2 条 · 评论区首条回复（放文章链接 + 大图卡片）】',
  '----------------------------------------',
  replyPost,
  '',
].join('\n');

const outDir = path.resolve(process.cwd(), 'x-drafts');
fs.mkdirSync(outDir, { recursive: true });
const outPath = path.join(outDir, `${slug}.txt`);
fs.writeFileSync(outPath, draftContent, 'utf8');

console.log(draftContent);
console.log(`草稿已保存至: ${outPath}`);
