import { defineCollection, z } from 'astro:content';
import facts from '../data/facts.json';

const VALID_FACT_IDS = Object.keys(facts.verifiedFacts) as [string, ...string[]];

const STOPWORDS = new Set([
  'a',
  'an',
  'the',
  'of',
  'for',
  'to',
  'in',
  'on',
  'at',
  'by',
  'with',
  'how',
  'your',
  'is',
  'not',
]);

function countWords(text: string): number {
  return text
    .trim()
    .split(/\s+/)
    .filter(Boolean).length;
}

const notes = defineCollection({
  type: 'content',
  schema: z
    .object({
      cluster: z.enum(['revenue', 'markets', 'systems']),
      articleType: z.enum(['answer', 'standard', 'pillar', 'comparison']).default('answer'),
      noteSlug: z
        .string()
        .regex(/^[a-z0-9]+(?:-[a-z0-9]+){2,5}$/, 'Slug must be 3 to 6 lowercase hyphenated words')
        .refine((s) => !/\b20\d\d\b/.test(s), 'Slug must not contain years or dates')
        .refine(
          (s) => s.split('-').every((w) => !STOPWORDS.has(w)),
          'Slug must not contain stopwords (a, an, the, of, for, to, in, on, at, by, with, how, your, is, not)'
        ),
      seoTitle: z
        .string()
        .min(50, 'seoTitle must be 50 to 60 characters')
        .max(60, 'seoTitle must be 50 to 60 characters')
        .refine(
          (t) => !t.toLowerCase().includes('vlad golovin'),
          'seoTitle must not append site or author name'
        ),
      h1: z.string().min(15).max(90),
      description: z
        .string()
        .min(140, 'Meta description must be 140 to 160 characters')
        .max(160, 'Meta description must be 140 to 160 characters'),
      summary: z.string().min(40).max(200),
      answer: z
        .string()
        .refine(
          (a) => {
            const words = countWords(a);
            return words >= 40 && words <= 80;
          },
          'Answer-first block must be between 40 and 80 words'
        )
        .refine(
          (a) => !/^(in this article|in this guide|today we will|welcome to)/i.test(a.trim()),
          'Answer-first block must not start with throat-clearing phrases'
        ),
      factIds: z.array(z.enum(VALID_FACT_IDS)).min(1, 'At least one verified factId from facts.json is required'),
      datePublished: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
      dateModified: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional(),
      readingTime: z.number().int().min(1).max(30).default(5),
      faqs: z
        .array(
          z.object({
            q: z.string().min(5),
            a: z.string().min(15),
          })
        )
        .min(3, 'Include at least 3 FAQs when faqs frontmatter is provided')
        .optional(),
    })
    .refine((data) => data.h1.trim().toLowerCase() !== data.seoTitle.trim().toLowerCase(), {
      message: 'h1 must not duplicate seoTitle verbatim',
      path: ['h1'],
    }),
});

export const collections = { notes };
