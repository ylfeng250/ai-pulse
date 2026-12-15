#!/usr/bin/env node
/**
 * Mac Mini 本地前端组件库/工程方案知识库与去重索引工具（component-kb/）
 *
 * 用法：
 *   npm run component-kb -- --list
 *   npm run component-kb -- --check radix-ui
 *   npm run component-kb -- --add --id sonner --name "Sonner" --pkg "sonner" --repo "https://github.com/emilkowalski/sonner" --kind "ui" --post "2026-12-16-sonner" --demo "/demos/sonner/"
 */
import fs from 'node:fs';
import path from 'node:path';

const KB_DIR = path.resolve(process.cwd(), 'component-kb');
const INDEX_PATH = path.join(KB_DIR, 'index.json');
const LIBS_DIR = path.join(KB_DIR, 'libs');

function normalizeKey(str) {
  return String(str || '')
    .trim()
    .toLowerCase()
    .replace(/^@/, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

function loadIndex() {
  if (!fs.existsSync(INDEX_PATH)) {
    return { updatedAt: null, items: {} };
  }
  try {
    return JSON.parse(fs.readFileSync(INDEX_PATH, 'utf8'));
  } catch {
    return { updatedAt: null, items: {} };
  }
}

function saveIndex(index) {
  fs.mkdirSync(KB_DIR, { recursive: true });
  fs.mkdirSync(LIBS_DIR, { recursive: true });
  index.updatedAt = new Date().toISOString();
  fs.writeFileSync(INDEX_PATH, JSON.stringify(index, null, 2) + '\n', 'utf8');
}

function getArg(args, flag) {
  const idx = args.indexOf(flag);
  if (idx === -1) return '';
  return args[idx + 1] || '';
}

function findExisting(index, query) {
  const needle = normalizeKey(query);
  if (!needle) return null;
  for (const [id, item] of Object.entries(index.items)) {
    const keys = [id, item.name, item.npmPackage, item.repoUrl]
      .map(normalizeKey)
      .filter(Boolean);
    if (keys.some((k) => k === needle || (needle.length >= 4 && k.includes(needle)))) {
      return item;
    }
  }
  return null;
}

function main() {
  const args = process.argv.slice(2);
  const index = loadIndex();

  if (args.includes('--list') || args.length === 0) {
    const entries = Object.values(index.items);
    if (entries.length === 0) {
      console.log('本地组件库知识库目前为空（0 条记录）。');
      return;
    }
    console.log(`本地组件库知识库累计已推荐 ${entries.length} 个：\n`);
    for (const item of entries) {
      console.log(
        `- [${item.id}] ${item.name} (${item.kind || 'ui'}) | pkg: ${item.npmPackage || '-'} | post: ${item.postSlug || '-'}${item.demoPath ? ` | demo: ${item.demoPath}` : ''}`,
      );
    }
    return;
  }

  if (args.includes('--check')) {
    const query = getArg(args, '--check');
    const hit = findExisting(index, query);
    if (hit) {
      console.log(JSON.stringify({ exists: true, item: hit }, null, 2));
      process.exit(2);
    }
    console.log(JSON.stringify({ exists: false, query }, null, 2));
    return;
  }

  if (args.includes('--add')) {
    const id = normalizeKey(getArg(args, '--id') || getArg(args, '--name'));
    const name = getArg(args, '--name') || id;
    const npmPackage = getArg(args, '--pkg');
    const repoUrl = getArg(args, '--repo');
    const docsUrl = getArg(args, '--docs');
    const kind = getArg(args, '--kind') || 'ui';
    const postSlug = getArg(args, '--post');
    const demoPath = getArg(args, '--demo');

    if (!id) {
      console.error('缺少 --id 或 --name 参数');
      process.exit(1);
    }

    const today = new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Shanghai' }).format(
      new Date(),
    );

    index.items[id] = {
      id,
      name,
      kind,
      npmPackage,
      repoUrl,
      docsUrl,
      postSlug,
      demoPath,
      publishedAt: today,
    };

    saveIndex(index);
    console.log(`✅ 已入库并加锁去重: [${id}] ${name} (post=${postSlug || '-'})`);
    return;
  }

  console.error('用法: npm run component-kb -- [--list | --check <name> | --add --id ... --name ... --pkg ... --repo ... --kind ... --post ... --demo ...]');
  process.exit(1);
}

main();
