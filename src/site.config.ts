export type CategoryKey = 'papers' | 'news' | 'tutorials';

export interface CategoryMeta {
  key: CategoryKey;
  label: string;
  shortLabel: string;
  description: string;
}

export const CATEGORIES: Record<CategoryKey, CategoryMeta> = {
  papers: {
    key: 'papers',
    label: '论文速递',
    shortLabel: '论文',
    description: '追踪最新 AI 论文，聚焦 Agent Skill 优化与组织知识库，提炼核心方法与可落地启发。',
  },
  news: {
    key: 'news',
    label: '前沿资讯',
    shortLabel: '资讯',
    description: '追踪海外 AI 大模型、开源项目与行业动态，去噪提炼中文要点。',
  },
  tutorials: {
    key: 'tutorials',
    label: '实战教程',
    shortLabel: '教程',
    description: '从 Prompt、Skill 到组织知识库与自动化工作流，拿来就能跑的中文实战指南。',
  },
};

export const CATEGORY_LIST: CategoryMeta[] = Object.values(CATEGORIES);

export const SITE = {
  name: 'AI 脉搏',
  englishName: 'AI Pulse',
  tagline: '面向中文用户的 AI 论文速递、前沿资讯与实战教程',
  description:
    '持续追踪最新 AI 论文（聚焦 Agent Skill 优化与组织知识库）、主流模型更新与可落地的中文实战教程，帮你在信息噪音中抓住真正有用的变化。',
  lang: 'zh-CN',
  siteUrl: (import.meta.env.PUBLIC_SITE_URL || 'https://ai-pulse.pages.dev').replace(/\/$/, ''),
  xHandle: (import.meta.env.PUBLIC_X_HANDLE || 'liq1035355').replace(/^@/, '').trim(),
  contactEmail: (import.meta.env.PUBLIC_CONTACT_EMAIL || '250liuqi@gmail.com').trim(),
  analytics: {
    cfToken: (import.meta.env.PUBLIC_CF_ANALYTICS_TOKEN || '').trim(),
    gaId: (import.meta.env.PUBLIC_GA_MEASUREMENT_ID || '').trim(),
    clarityId: (import.meta.env.PUBLIC_CLARITY_PROJECT_ID || '').trim(),
    umamiScriptUrl: (import.meta.env.PUBLIC_UMAMI_SCRIPT_URL || '').trim(),
    umamiWebsiteId: (import.meta.env.PUBLIC_UMAMI_WEBSITE_ID || '').trim(),
    gscVerification: (import.meta.env.PUBLIC_GSC_VERIFICATION || '').trim(),
  },
  adsenseClient: (import.meta.env.PUBLIC_ADSENSE_CLIENT || '').trim(),
};

export function formatDate(date: Date): string {
  return new Intl.DateTimeFormat('zh-CN', {
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(date);
}

export function estimateReadingMinutes(markdownBody: string): number {
  const plain = markdownBody
    .replace(/```[\s\S]*?```/g, ' ')
    .replace(/[#>*_`[\]()!-]/g, ' ')
    .trim();
  const cjkCount = (plain.match(/[\u4e00-\u9fff]/g) || []).length;
  const wordCount = (plain.replace(/[\u4e00-\u9fff]/g, ' ').match(/[a-zA-Z0-9]+/g) || []).length;
  const totalUnits = cjkCount + wordCount * 1.5;
  return Math.max(1, Math.ceil(totalUnits / 360));
}
