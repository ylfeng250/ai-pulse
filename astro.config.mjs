import fs from 'node:fs';
import path from 'node:path';
import { defineConfig } from 'astro/config';
import sitemap from '@astrojs/sitemap';

function readSiteUrlFromDotEnv() {
  const envPath = path.resolve(process.cwd(), '.env');
  if (!fs.existsSync(envPath)) return '';
  const content = fs.readFileSync(envPath, 'utf8');
  const match = content.match(/^PUBLIC_SITE_URL\s*=\s*(.+)$/m);
  return match ? match[1].trim().replace(/^["']|["']$/g, '') : '';
}

const siteUrl = (
  process.env.PUBLIC_SITE_URL ||
  readSiteUrlFromDotEnv() ||
  'https://ai-pulse-b3e.pages.dev'
).replace(/\/$/, '');

export default defineConfig({
  site: siteUrl,
  output: 'static',
  integrations: [sitemap()],
  markdown: {
    shikiConfig: {
      theme: 'github-dark',
      wrap: true,
    },
  },
});
