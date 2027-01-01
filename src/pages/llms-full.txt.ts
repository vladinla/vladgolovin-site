import type { APIRoute } from 'astro';
import { getCollection } from 'astro:content';
import { FACTS, SITE, UI } from '../config/site';

function cleanMarkdownBody(raw: string): string {
  return raw
    .replace(/<figure[\s\S]*?<figcaption[^>]*>([\s\S]*?)<\/figcaption>[\s\S]*?<\/figure>/gi, (_m, cap) => {
      const text = String(cap).replace(/<[^>]+>/g, '').replace(/\s+/g, ' ').trim();
      return text ? `[Figure: ${text}]` : '';
    })
    .replace(/<figure[\s\S]*?<\/figure>/gi, '')
    .replace(/<svg[\s\S]*?<\/svg>/gi, '')
    .replace(/\r\n/g, '\n')
    .replace(/\n{3,}/g, '\n\n')
    .trim();
}

export const GET: APIRoute = async () => {
  const notes = (await getCollection('notes')).sort((a, b) =>
    b.data.datePublished.localeCompare(a.data.datePublished)
  );

  const lines: string[] = [
    `# ${FACTS.entity.name} (${FACTS.entity.brand}) - Complete Site Corpus`,
    '',
    `> ${FACTS.entity.bio}`,
    '',
    '## Entity Profile',
    `- Canonical Name: ${FACTS.entity.name}`,
    `- Alternate Names: ${FACTS.entity.alternateName.join(', ')}`,
    `- Role: ${FACTS.entity.jobTitle}`,
    `- Website: ${SITE.domain}/`,
    `- Email: ${FACTS.entity.email}`,
    `- Languages: English (fluent), Russian (native), Japanese (professional)`,
    `- Education: ${FACTS.entity.alumniOf.name} (${FACTS.entity.alumniOf.url})`,
    `- Focus Areas: ${FACTS.entity.knowsAbout.join(', ')}`,
    ...FACTS.entity.sameAs.map((url) => `- Profile: ${url}`),
    '',
    '## Verified Track Record',
    ...Object.values(FACTS.verifiedFacts).map(
      (item) => `- **${item.organization}** (${item.market}): ${item.summary}`
    ),
    '',
    '## Client & Partner Endorsements',
    ...FACTS.testimonials.map(
      (t) => `- "${t.quote}" (${t.author}, ${t.role} | ${t.context})`
    ),
    '',
    '## Fixed-Scope Commercial Services',
    `- **Revenue Engine Diagnostic** (${SITE.domain}/work/revenue/): Two-week fixed-scope B2B pipeline autopsy, single-constraint diagnosis, and 90-day fix sequence for $1M to $20M B2B companies.`,
    `- **Market Entry Engagement** (${SITE.domain}/work/markets/): Zero-to-one entry thesis, local partner shortlist, local pricing architecture, and first-revenue execution for US, Japan, and international expansion.`,
    `- **Commercial Systems Rebuild** (${SITE.domain}/work/systems/): CRM stage exit criteria, marketing-to-sales handoffs, live enterprise negotiation workshops, and practical workflow automation.`,
    '',
    `## Complete Published Business Notes (${notes.length} notes)`,
    '',
  ];

  for (const note of notes) {
    const clusterInfo = UI.clusters[note.data.cluster];
    const url = `${SITE.domain}/notes/${note.data.noteSlug}/`;
    const body = cleanMarkdownBody(note.body || '');

    lines.push(
      '---',
      '',
      `### ${note.data.h1}`,
      `- URL: ${url}`,
      `- Cluster: ${clusterInfo.title} (${SITE.domain}/notes/${note.data.cluster}/)`,
      `- Published: ${note.data.datePublished}`,
      `- Summary: ${note.data.answer}`,
      '',
      body,
      ''
    );

    if (note.data.faqs && note.data.faqs.length > 0) {
      lines.push('#### Frequently Asked Questions');
      for (const faq of note.data.faqs) {
        lines.push(`- **${faq.q}** ${faq.a}`);
      }
      lines.push('');
    }
  }

  return new Response(lines.join('\n'), {
    headers: { 'Content-Type': 'text/plain; charset=utf-8' },
  });
};
