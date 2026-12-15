export type CategoryKey = 'papers' | 'notes' | 'components';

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
  notes: {
    key: 'notes',
    label: '我的心得',
    shortLabel: '心得',
    description: '记录日常使用 AI、搭建工作流与独立开发过程中的真实思考、踩坑复盘与经验沉淀。',
  },
  components: {
    key: 'components',
    label: '组件库推荐',
    shortLabel: '组件库',
    description: '精选高颜值、好上手的前端与 AI 应用组件库、UI 套件和开发工具，帮你少造轮子。',
  },
};

export const CATEGORY_LIST: CategoryMeta[] = Object.values(CATEGORIES);

export const SITE = {
  name: 'AI 脉搏',
  englishName: 'AI Pulse',
  tagline: 'AI 论文速递、个人实战心得与精选组件库推荐',
  description:
    '持续追踪最新 AI 论文（聚焦 Agent Skill 优化与组织知识库），分享一线实践心得，并精选高效率开发与 UI 组件库。',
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
