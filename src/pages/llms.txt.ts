import type { APIRoute } from 'astro';
import { getCollection } from 'astro:content';
import { FACTS, SITE, UI } from '../config/site';

export const GET: APIRoute = async () => {
  const notes = (await getCollection('notes'))
    .sort((a, b) => b.data.datePublished.localeCompare(a.data.datePublished))
    .slice(0, 20);

  const lines = [
    `# ${FACTS.entity.name} (${FACTS.entity.brand})`,
    '',
    `> ${FACTS.entity.bio}`,
    '',
    '## Core Pages',
    `- [Home](${SITE.domain}/): Commercial operator positioning and diagnostic router`,
    `- [Services](${SITE.domain}/work/): Overview of fixed-scope commercial engagements`,
    `- [Revenue Engine Diagnostic](${SITE.domain}/work/revenue/): Two-week fixed-scope B2B pipeline autopsy, constraint map, and 90-day fix`,
    `- [Market Entry Engagement](${SITE.domain}/work/markets/): Validated entry thesis, local partner map, pricing logic, and first-revenue plan`,
    `- [Commercial Systems Rebuild](${SITE.domain}/work/systems/): CRM rebuild, deal-review rituals, live negotiation workshops, and workflow automation`,
    `- [Business Notes](${SITE.domain}/notes/): Field notes organized across three clusters`,
    `- [About](${SITE.domain}/about/): Career record, deal history, and credentials`,
    `- [Contact](${SITE.domain}/contact/): Direct commercial inquiries`,
    '',
    '## Topic Clusters',
    `- [Revenue engines](${SITE.domain}/notes/revenue/): ${UI.clusters.revenue.description}`,
    `- [Market entry](${SITE.domain}/notes/markets/): ${UI.clusters.markets.description}`,
    `- [Systems and automation](${SITE.domain}/notes/systems/): ${UI.clusters.systems.description}`,
    '',
    '## Published Business Notes',
    ...notes.map(
      (n) =>
        `- [${n.data.h1}](${SITE.domain}/notes/${n.data.noteSlug}/): ${n.data.answer}`
    ),
    '',
    '## Contact & Identity',
    `- Canonical Name: ${FACTS.entity.name}`,
    `- Email: ${FACTS.entity.email}`,
    `- LinkedIn: ${SITE.linkedin}`,
    ...FACTS.entity.sameAs.slice(1).map((url) => `- Profile: ${url}`),
    `- RSS Feed: ${SITE.domain}/rss.xml`,
    `- Languages: English (fluent), Russian (native), Japanese (professional)`,
    '',
  ];

  return new Response(lines.join('\n'), {
    headers: { 'Content-Type': 'text/plain; charset=utf-8' },
  });
};
