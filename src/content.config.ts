import { defineCollection, z } from 'astro:content';
import { glob } from 'astro/loaders';

const posts = defineCollection({
  loader: glob({ pattern: '**/*.md', base: './src/content/posts' }),
  schema: z.object({
    title: z.string(),
    description: z.string(),
    pubDate: z.coerce.date(),
    updatedDate: z.coerce.date().optional(),
    category: z
      .enum(['papers', 'notes', 'components', 'news'])
      .transform((v): 'papers' | 'notes' | 'components' => (v === 'news' ? 'papers' : v)),
    tags: z.array(z.string()).default([]),
    featured: z.boolean().default(false),
    draft: z.boolean().default(false),
    sourceUrl: z.string().url().optional(),
    repoUrl: z.string().url().optional(),
    docsUrl: z.string().url().optional(),
    npmPackage: z.string().optional(),
    demoPath: z.string().optional(),
    agentPrompt: z.string().optional(),
    xHook: z.string().optional(),
    coverImage: z.string().optional(),
  }),
});

export const collections = { posts };
