import type { APIRoute } from 'astro';
import { getCollection } from 'astro:content';
import { FACTS, SITE, UI, type ClusterKey } from '../config/site';

export const GET: APIRoute = async () => {
  const allNotes = (await getCollection('notes')).sort((a, b) =>
    b.data.datePublished.localeCompare(a.data.datePublished)
  );

  const clusterOrder: ClusterKey[] = ['revenue', 'markets', 'systems'];
  const notesByClusterLines: string[] = [];

  for (const cluster of clusterOrder) {
    const clusterNotes = allNotes.filter((n) => n.data.cluster === cluster);
    notesByClusterLines.push(
      `### ${UI.clusters[cluster].title} (${clusterNotes.length} notes)`,
      ...clusterNotes.map(
        (n) => `- [${n.data.h1}](${SITE.domain}/notes/${n.data.noteSlug}/): ${n.data.answer}`
      ),
      ''
    );
  }

  const lines = [
    `# ${FACTS.entity.name} (${FACTS.entity.brand})`,
    '',
    `> ${FACTS.entity.bio}`,
    '',
    '## Complete Text Corpus for LLMs',
    `- [Full Markdown Corpus](${SITE.domain}/llms-full.txt): Complete entity record, verified career facts, service scopes, and full text of all ${allNotes.length} published business notes`,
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
    '## Russian Pages (core pages translated, notes are English)',
    `- [Главная](${SITE.domain}/ru/): Коммерческий оператор: продажи, рынки, системы`,
    `- [Услуги](${SITE.domain}/ru/work/): Три формата работы с фиксированным объёмом`,
    `- [Диагностика двигателя выручки](${SITE.domain}/ru/work/revenue/): Двухнедельная диагностика B2B-воронки`,
    `- [Выход на новый рынок](${SITE.domain}/ru/work/markets/): Тезис входа, партнёры, цены, первая выручка`,
    `- [Пересборка коммерческих систем](${SITE.domain}/ru/work/systems/): CRM, процессы, воркшопы, автоматизация`,
    `- [Заметки](${SITE.domain}/ru/notes/): Кластеры заметок (тексты статей на английском)`,
    `- [Обо мне](${SITE.domain}/ru/about/): Послужной список и опыт`,
    `- [Контакты](${SITE.domain}/ru/contact/): Прямая связь`,
    '',
    '## Japanese Pages (core pages translated, notes are English)',
    `- [ホーム](${SITE.domain}/ja/): B2Bの売上と海外進出を支援`,
    `- [サービス](${SITE.domain}/ja/work/): 範囲を固定した3つの支援`,
    `- [売上エンジン診断](${SITE.domain}/ja/work/revenue/): 2週間のB2Bパイプライン診断`,
    `- [海外市場参入](${SITE.domain}/ja/work/markets/): 参入テーゼ、パートナー、価格、最初の売上`,
    `- [仕組みの再構築](${SITE.domain}/ja/work/systems/): CRM、プロセス、研修、自動化`,
    `- [ノート](${SITE.domain}/ja/notes/): クラスター別ノート (本文は英語)`,
    `- [プロフィール](${SITE.domain}/ja/about/): 経歴と実績`,
    `- [お問い合わせ](${SITE.domain}/ja/contact/): 直接の相談`,
    '',
    `## Published Business Notes (${allNotes.length} total)`,
    '',
    ...notesByClusterLines,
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
