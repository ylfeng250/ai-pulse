#!/usr/bin/env node
/**
 * Mac Mini 本地资料收集器（零额外依赖）
 * 从高质量海外 AI 一手 RSS / Atom 源抓取最新条目，输出到 inbox/YYYY-MM-DD.md
 */
import fs from 'node:fs';
import path from 'node:path';

const FEEDS = [
  { name: 'OpenAI News', url: 'https://openai.com/news/rss.xml', limit: 6 },
  { name: 'Hugging Face Blog', url: 'https://huggingface.co/blog/feed.xml', limit: 6 },
  { name: 'Simon Willison', url: 'https://simonwillison.net/atom/everything/', limit: 8 },
  { name: 'Hacker News (AI)', url: 'https://hnrss.org/newest?q=AI+OR+LLM&points=80', limit: 10 },
  { name: 'Google AI Blog', url: 'https://blog.google/technology/ai/rss/', limit: 6 },
];

function decodeEntities(str) {
  return str
    .replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, '$1')
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/<[^>]+>/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function parseXmlItems(xml, limit) {
  const items = [];
  const blocks = xml.match(/<(item|entry)\b[\s\S]*?<\/\1>/gi) || [];

  for (const block of blocks.slice(0, limit)) {
    const titleMatch = block.match(/<title[^>]*>([\s\S]*?)<\/title>/i);
    const linkHrefMatch = block.match(/<link[^>]*href=["']([^"']+)["'][^>]*\/?>/i);
    const linkTextMatch = block.match(/<link[^>]*>([\s\S]*?)<\/link>/i);
    const dateMatch = block.match(/<(pubDate|published|updated)[^>]*>([\s\S]*?)<\/\1>/i);

    const title = titleMatch ? decodeEntities(titleMatch[1]) : '';
    const link = decodeEntities(linkHrefMatch?.[1] || linkTextMatch?.[1] || '');
    const rawDate = dateMatch ? decodeEntities(dateMatch[2]) : '';
    const parsedDate = rawDate ? new Date(rawDate) : null;
    const dateStr =
      parsedDate && !Number.isNaN(parsedDate.valueOf())
        ? parsedDate.toISOString().slice(0, 10)
        : '';

    if (title && link) {
      items.push({ title, link, date: dateStr });
    }
  }
  return items;
}

async function fetchFeed(feed) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 12000);
  try {
    const res = await fetch(feed.url, {
      signal: controller.signal,
      headers: {
        'User-Agent': 'ai-pulse-collector/1.0 (+https://github.com/ylfeng250/ai-pulse)',
        Accept: 'application/rss+xml, application/atom+xml, application/xml, text/xml',
      },
    });
    if (!res.ok) {
      throw new Error(`HTTP ${res.status}`);
    }
    const xml = await res.text();
    const items = parseXmlItems(xml, feed.limit);
    return { ...feed, items, error: null };
  } catch (err) {
    return { ...feed, items: [], error: err instanceof Error ? err.message : String(err) };
  } finally {
    clearTimeout(timer);
  }
}

async function main() {
  console.log('开始抓取海外 AI 一手资讯源...');
  const results = await Promise.all(FEEDS.map(fetchFeed));

  const today = new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Shanghai' }).format(new Date());
  const lines = [
    `# AI 资料收集清单 (${today})`,
    '',
    `抓取时间：${new Date().toLocaleString('zh-CN', { timeZone: 'Asia/Shanghai' })}`,
    '',
  ];

  let total = 0;
  for (const r of results) {
    lines.push(`## ${r.name}`);
    if (r.error) {
      lines.push(`- ⚠️ 抓取失败：${r.error}`);
      console.warn(`[WARN] ${r.name}: ${r.error}`);
    } else if (r.items.length === 0) {
      lines.push('- 暂无条目');
    } else {
      for (const item of r.items) {
        const prefix = item.date ? `[${item.date}] ` : '';
        lines.push(`- ${prefix}[${item.title}](${item.link})`);
        total += 1;
      }
      console.log(`[OK] ${r.name}: ${r.items.length} 条`);
    }
    lines.push('');
  }

  const outDir = path.resolve(process.cwd(), 'inbox');
  fs.mkdirSync(outDir, { recursive: true });
  const outPath = path.join(outDir, `${today}.md`);
  fs.writeFileSync(outPath, lines.join('\n'), 'utf8');
  console.log(`\n收集完成，共 ${total} 条，已保存到: ${outPath}`);
}

main();
