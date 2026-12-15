#!/usr/bin/env node
/**
 * Mac Mini 本地 AI 论文抓取与去重知识库脚本
 * 聚焦两大核心方向：
 *   1. 如何优化 Skill（Agent Skill / Tool Use / Procedural Memory / Workflow / Self-Improving）
 *   2. 组织知识库（Knowledge Base / RAG / Knowledge Graph / Enterprise Knowledge / Agent Memory）
 *
 * 用法：
 *   npm run collect-papers                 # 抓取最新论文，自动与 paper-kb/index.json 去重并输出候选清单
 *   npm run collect-papers -- --dry-run    # 仅测试抓取和筛选，不写入 paper-kb/
 *   npm run collect-papers -- --mark 2612.19048,2612.19057 --post 2026-12-16-am-papers
 *                                          # 将已写入文章的论文标记为 published，防止后续重复抓取
 */
import fs from 'node:fs';
import path from 'node:path';

const ARXIV_FEEDS = [
  { name: 'arXiv cs.AI', url: 'https://rss.arxiv.org/rss/cs.AI' },
  { name: 'arXiv cs.CL', url: 'https://rss.arxiv.org/rss/cs.CL' },
  { name: 'arXiv cs.IR', url: 'https://rss.arxiv.org/rss/cs.IR' },
  { name: 'arXiv cs.MA', url: 'https://rss.arxiv.org/rss/cs.MA' },
  { name: 'arXiv cs.SE', url: 'https://rss.arxiv.org/rss/cs.SE' },
];

const HF_ENDPOINTS = [
  { name: 'HF Daily Papers', url: 'https://huggingface.co/api/daily_papers?limit=50' },
  { name: 'HF Search: agent skill', url: 'https://huggingface.co/api/papers/search?q=agent+skill&limit=25' },
  { name: 'HF Search: knowledge base', url: 'https://huggingface.co/api/papers/search?q=knowledge+base+rag&limit=25' },
];

const SKILL_KEYWORDS = [
  { term: 'skill library', weight: 6 },
  { term: 'skill learning', weight: 6 },
  { term: 'skill acquisition', weight: 6 },
  { term: 'agent skill', weight: 6 },
  { term: 'procedural memory', weight: 5 },
  { term: 'tool use', weight: 4 },
  { term: 'tool calling', weight: 4 },
  { term: 'function calling', weight: 4 },
  { term: 'tool learning', weight: 4 },
  { term: 'self-improving', weight: 4 },
  { term: 'prompt optimization', weight: 4 },
  { term: 'workflow optimization', weight: 5 },
  { term: 'agentic workflow', weight: 4 },
  { term: 'mcp', weight: 4 },
  { term: 'skills', weight: 3 },
  { term: 'skill', weight: 2 },
  { term: 'agent', weight: 1 },
];

const KB_KEYWORDS = [
  { term: 'knowledge base', weight: 6 },
  { term: 'organizational knowledge', weight: 7 },
  { term: 'enterprise knowledge', weight: 6 },
  { term: 'knowledge management', weight: 6 },
  { term: 'knowledge graph', weight: 4 },
  { term: 'retrieval-augmented generation', weight: 4 },
  { term: 'rag', weight: 3 },
  { term: 'agent memory', weight: 5 },
  { term: 'long-term memory', weight: 4 },
  { term: 'memory management', weight: 5 },
  { term: 'context engineering', weight: 6 },
  { term: 'context management', weight: 5 },
  { term: 'document retrieval', weight: 4 },
  { term: 'indexing', weight: 3 },
  { term: 'wikis', weight: 3 },
  { term: 'knowledge', weight: 1 },
];

const KB_DIR = path.resolve(process.cwd(), 'paper-kb');
const INDEX_PATH = path.join(KB_DIR, 'index.json');
const PAPERS_DIR = path.join(KB_DIR, 'papers');
const CANDIDATES_DIR = path.join(KB_DIR, 'candidates');

function shanghaiTimestamp() {
  const now = new Date();
  const date = new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Shanghai' }).format(now);
  const hour = new Intl.DateTimeFormat('en-GB', {
    timeZone: 'Asia/Shanghai',
    hour: '2-digit',
    hour12: false,
  }).format(now);
  return { date, hour, iso: now.toISOString() };
}

function normalizeArxivId(raw) {
  if (!raw) return '';
  const match = String(raw).match(/(\d{4}\.\d{4,5})(?:v\d+)?/);
  return match ? match[1] : '';
}

function decodeXml(str) {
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

function loadIndex() {
  if (!fs.existsSync(INDEX_PATH)) {
    return { updatedAt: null, papers: {} };
  }
  try {
    return JSON.parse(fs.readFileSync(INDEX_PATH, 'utf8'));
  } catch {
    return { updatedAt: null, papers: {} };
  }
}

function saveIndex(index) {
  fs.mkdirSync(KB_DIR, { recursive: true });
  index.updatedAt = new Date().toISOString();
  fs.writeFileSync(INDEX_PATH, JSON.stringify(index, null, 2) + '\n', 'utf8');
}

function scorePaper(title, abstract) {
  const titleLower = ` ${title.toLowerCase()} `;
  const absLower = ` ${abstract.toLowerCase()} `;

  let skillScore = 0;
  let kbScore = 0;
  const matched = new Set();

  for (const { term, weight } of SKILL_KEYWORDS) {
    const escaped = term.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const re = new RegExp(`(^|[^a-z0-9])${escaped}([^a-z0-9]|$)`, 'i');
    if (re.test(titleLower)) {
      skillScore += weight * 2;
      matched.add(term);
    } else if (re.test(absLower)) {
      skillScore += weight;
      matched.add(term);
    }
  }

  for (const { term, weight } of KB_KEYWORDS) {
    const escaped = term.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const re = new RegExp(`(^|[^a-z0-9])${escaped}([^a-z0-9]|$)`, 'i');
    if (re.test(titleLower)) {
      kbScore += weight * 2;
      matched.add(term);
    } else if (re.test(absLower)) {
      kbScore += weight;
      matched.add(term);
    }
  }

  const totalScore = skillScore + kbScore;
  let topic = 'both';
  if (skillScore > 0 && kbScore === 0) topic = 'skill-opt';
  else if (kbScore > 0 && skillScore === 0) topic = 'org-kb';
  else if (skillScore >= kbScore * 1.5) topic = 'skill-opt';
  else if (kbScore >= skillScore * 1.5) topic = 'org-kb';

  return {
    totalScore,
    skillScore,
    kbScore,
    topic,
    matched: Array.from(matched).slice(0, 6),
  };
}

async function fetchWithTimeout(url, timeoutMs = 15000) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const res = await fetch(url, {
      signal: controller.signal,
      headers: {
        'User-Agent': 'ai-pulse-paper-collector/1.0',
      },
    });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    return await res.text();
  } finally {
    clearTimeout(timer);
  }
}

async function fetchArxivFeed(feed) {
  try {
    const xml = await fetchWithTimeout(feed.url, 15000);
    const items = [];
    const blocks = xml.match(/<item\b[\s\S]*?<\/item>/gi) || [];
    for (const block of blocks) {
      const titleM = block.match(/<title[^>]*>([\s\S]*?)<\/title>/i);
      const linkM = block.match(/<link[^>]*>([\s\S]*?)<\/link>/i);
      const descM = block.match(/<description[^>]*>([\s\S]*?)<\/description>/i);
      const creatorM = block.match(/<dc:creator[^>]*>([\s\S]*?)<\/dc:creator>/i);
      const pubM = block.match(/<pubDate[^>]*>([\s\S]*?)<\/pubDate>/i);

      const link = linkM ? decodeXml(linkM[1]) : '';
      const arxivId = normalizeArxivId(link);
      if (!arxivId) continue;

      const title = titleM ? decodeXml(titleM[1]) : '';
      let abstract = descM ? decodeXml(descM[1]) : '';
      abstract = abstract.replace(/^arXiv:\S+\s+Announce Type:\s+\S+\s+Abstract:\s*/i, '').trim();
      const authors = creatorM ? decodeXml(creatorM[1]) : '';
      const published = pubM ? new Date(decodeXml(pubM[1])).toISOString().slice(0, 10) : '';

      items.push({
        arxivId,
        title,
        abstract,
        authors,
        published,
        url: `https://arxiv.org/abs/${arxivId}`,
        pdfUrl: `https://arxiv.org/pdf/${arxivId}`,
        source: feed.name,
        upvotes: 0,
      });
    }
    return { name: feed.name, items, error: null };
  } catch (err) {
    return { name: feed.name, items: [], error: err instanceof Error ? err.message : String(err) };
  }
}

async function fetchHfEndpoint(ep) {
  try {
    const text = await fetchWithTimeout(ep.url, 15000);
    const json = JSON.parse(text);
    const list = Array.isArray(json) ? json : [];
    const items = [];
    for (const row of list) {
      const p = row.paper || row;
      const arxivId = normalizeArxivId(p.id);
      if (!arxivId) continue;

      const authors = Array.isArray(p.authors)
        ? p.authors
            .map((a) => a.name)
            .filter(Boolean)
            .slice(0, 5)
            .join(', ')
        : '';

      items.push({
        arxivId,
        title: (p.title || '').replace(/\s+/g, ' ').trim(),
        abstract: (p.summary || row.summary || '').replace(/\s+/g, ' ').trim(),
        authors,
        published: (p.publishedAt || row.publishedAt || '').slice(0, 10),
        url: `https://arxiv.org/abs/${arxivId}`,
        pdfUrl: `https://arxiv.org/pdf/${arxivId}`,
        hfUrl: `https://huggingface.co/papers/${arxivId}`,
        githubRepo: p.githubRepo || '',
        source: ep.name,
        upvotes: Number(p.upvotes || 0),
      });
    }
    return { name: ep.name, items, error: null };
  } catch (err) {
    return { name: ep.name, items: [], error: err instanceof Error ? err.message : String(err) };
  }
}

function handleMarkMode(args) {
  const markIdx = args.indexOf('--mark');
  const postIdx = args.indexOf('--post');
  const idsRaw = args[markIdx + 1] || '';
  const postSlug = postIdx !== -1 ? args[postIdx + 1] || '' : '';
  const ids = idsRaw
    .split(',')
    .map((s) => normalizeArxivId(s.trim()))
    .filter(Boolean);

  if (ids.length === 0) {
    console.error('用法: npm run collect-papers -- --mark 2612.19048,2612.19057 --post 2026-12-16-am-papers');
    process.exit(1);
  }

  const index = loadIndex();
  const { date, iso } = shanghaiTimestamp();
  fs.mkdirSync(PAPERS_DIR, { recursive: true });

  for (const id of ids) {
    const existing = index.papers[id] || {
      arxivId: id,
      url: `https://arxiv.org/abs/${id}`,
      firstSeenAt: iso,
    };
    existing.status = 'published';
    existing.publishedInPost = postSlug || existing.publishedInPost || '';
    existing.publishedAt = date;
    index.papers[id] = existing;
  }

  saveIndex(index);
  console.log(`已将 ${ids.length} 篇论文标记为 published（文章: ${postSlug || '未指定'}）: ${ids.join(', ')}`);
}

async function main() {
  const args = process.argv.slice(2);
  if (args.includes('--mark')) {
    handleMarkMode(args);
    return;
  }

  const dryRun = args.includes('--dry-run');
  const limitArg = args.find((a) => a.startsWith('--limit='));
  const maxCandidates = limitArg ? Number(limitArg.split('=')[1]) || 15 : 15;
  const daysArg = args.find((a) => a.startsWith('--days='));
  const maxAgeDays = daysArg ? Number(daysArg.split('=')[1]) || 30 : 30;
  const cutoffMs = Date.now() - maxAgeDays * 24 * 60 * 60 * 1000;
  const recent7dMs = Date.now() - 7 * 24 * 60 * 60 * 1000;

  console.log('开始抓取最新 AI 论文（聚焦：Skill 优化 & 组织知识库）...');

  const [arxivResults, hfResults] = await Promise.all([
    Promise.all(ARXIV_FEEDS.map(fetchArxivFeed)),
    Promise.all(HF_ENDPOINTS.map(fetchHfEndpoint)),
  ]);

  const merged = new Map();
  for (const res of [...arxivResults, ...hfResults]) {
    if (res.error) {
      console.warn(`[WARN] ${res.name}: ${res.error}`);
    } else {
      console.log(`[OK] ${res.name}: ${res.items.length} 条`);
      for (const item of res.items) {
        const prev = merged.get(item.arxivId);
        if (!prev) {
          merged.set(item.arxivId, { ...item, sources: [item.source] });
        } else {
          prev.sources.push(item.source);
          if (!prev.abstract && item.abstract) prev.abstract = item.abstract;
          if (!prev.authors && item.authors) prev.authors = item.authors;
          if (!prev.published && item.published) prev.published = item.published;
          if (item.hfUrl) prev.hfUrl = item.hfUrl;
          if (item.githubRepo) prev.githubRepo = item.githubRepo;
          prev.upvotes = Math.max(prev.upvotes || 0, item.upvotes || 0);
        }
      }
    }
  }

  const index = loadIndex();
  const candidates = [];

  for (const paper of merged.values()) {
    // 严格去重：跳过本地知识库里已发布或已跳过的论文
    const record = index.papers[paper.arxivId];
    if (record && (record.status === 'published' || record.status === 'skipped')) {
      continue;
    }

    // 时效过滤：只保留最近 maxAgeDays 天内发布的最新论文（arXiv RSS 均为当日最新）
    const pubMs = paper.published ? Date.parse(paper.published) : NaN;
    const isFromArxivRss = paper.sources.some((s) => s.startsWith('arXiv '));
    if (!isFromArxivRss) {
      if (!Number.isNaN(pubMs) && pubMs < cutoffMs) {
        continue;
      }
      if (Number.isNaN(pubMs)) {
        const yy = Number(paper.arxivId.slice(0, 2));
        const mm = Number(paper.arxivId.slice(2, 4));
        const approxMs = Date.UTC(2000 + yy, mm - 1, 28);
        if (approxMs < cutoffMs - 31 * 24 * 60 * 60 * 1000) {
          continue;
        }
      }
    }

    const score = scorePaper(paper.title, paper.abstract);
    // 至少要命中核心主题关键词（score >= 6）才进入精选池
    if (score.totalScore < 6) continue;

    // 社区热度 + 最新时效加权
    const upvoteBoost = Math.min(4, Math.floor((paper.upvotes || 0) / 15));
    const recencyBoost = isFromArxivRss || (!Number.isNaN(pubMs) && pubMs >= recent7dMs) ? 6 : 0;
    candidates.push({
      ...paper,
      ...score,
      finalScore: score.totalScore + upvoteBoost + recencyBoost,
      seenBefore: Boolean(record),
    });
  }

  candidates.sort((a, b) => {
    if (b.finalScore !== a.finalScore) return b.finalScore - a.finalScore;
    return (b.published || '').localeCompare(a.published || '');
  });

  const top = candidates.slice(0, maxCandidates);
  const { date, hour, iso } = shanghaiTimestamp();

  const lines = [
    `# AI 论文候选池（Skill 优化 & 组织知识库）— ${date} ${hour}:00`,
    '',
    `- 原始去重论文总数：${merged.size}`,
    `- 命中核心主题且未发布的新论文：${candidates.length}（展示前 ${top.length} 篇）`,
    `- 本地知识库累计已记录：${Object.keys(index.papers).length} 篇`,
    '',
  ];

  top.forEach((p, idx) => {
    const topicLabel =
      p.topic === 'skill-opt'
        ? 'Skill 优化'
        : p.topic === 'org-kb'
          ? '组织知识库'
          : 'Skill + 知识库交叉';
    lines.push(`## ${idx + 1}. [${p.arxivId}] ${p.title}`);
    lines.push(`- **方向**：${topicLabel}（匹配词：${p.matched.join(', ')}｜评分：${p.finalScore}）`);
    lines.push(`- **日期**：${p.published || '近期'}｜**来源**：${p.sources.join(', ')}${p.upvotes ? `｜HF 👍 ${p.upvotes}` : ''}`);
    if (p.authors) lines.push(`- **作者**：${p.authors}`);
    lines.push(`- **链接**：${p.url}${p.hfUrl ? ` | [HF](${p.hfUrl})` : ''}${p.githubRepo ? ` | [GitHub](${p.githubRepo})` : ''}`);
    lines.push(`- **英文摘要**：${p.abstract || '无'}`);
    lines.push('');
  });

  if (dryRun) {
    console.log('\n[DRY-RUN] 未写入 paper-kb/，预览前 8 篇候选：\n');
    top.slice(0, 8).forEach((p, i) => {
      console.log(`${i + 1}. [${p.arxivId}] (${p.topic}, score=${p.finalScore}) ${p.title}`);
    });
    return;
  }

  // 写入候选索引与候选清单
  for (const p of top) {
    if (!index.papers[p.arxivId]) {
      index.papers[p.arxivId] = {
        arxivId: p.arxivId,
        title: p.title,
        authors: p.authors,
        published: p.published,
        url: p.url,
        hfUrl: p.hfUrl || '',
        githubRepo: p.githubRepo || '',
        topic: p.topic,
        matched: p.matched,
        status: 'candidate',
        firstSeenAt: iso,
        publishedInPost: '',
      };
    }
  }
  saveIndex(index);

  fs.mkdirSync(CANDIDATES_DIR, { recursive: true });
  const outPath = path.join(CANDIDATES_DIR, `${date}-${hour}.md`);
  fs.writeFileSync(outPath, lines.join('\n'), 'utf8');

  console.log(`\n✅ 抓取完成！筛选出 ${top.length} 篇高相关未发布论文，候选清单已保存到：`);
  console.log(outPath);
}

main().catch((err) => {
  console.error('❌ 抓取失败:', err instanceof Error ? err.message : err);
  process.exit(1);
});
