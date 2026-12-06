import type { APIRoute, GetStaticPaths } from 'astro';
import { getCollection } from 'astro:content';
import path from 'node:path';
import { Resvg } from '@resvg/resvg-js';
import { FACTS, UI } from '../../config/site';

const FONTS_DIR = path.resolve('src/assets/fonts');
const FONT_FILES = [
  path.join(FONTS_DIR, 'IBMPlexSans-Bold.ttf'),
  path.join(FONTS_DIR, 'IBMPlexSans-Regular.ttf'),
  path.join(FONTS_DIR, 'IBMPlexMono-Bold.ttf'),
];

interface OgCardProps {
  kicker: string;
  title: string;
  subtitle: string;
}

function escapeXml(str: string): string {
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function wrapText(text: string, maxChars: number, maxLines: number): string[] {
  const words = text.trim().split(/\s+/).filter(Boolean);
  const lines: string[] = [];
  let current = '';

  for (let i = 0; i < words.length; i++) {
    const word = words[i];
    const candidate = current ? `${current} ${word}` : word;
    if (candidate.length <= maxChars) {
      current = candidate;
    } else if (lines.length < maxLines - 1) {
      if (current) lines.push(current);
      current = word;
    } else {
      const trimmed = current.replace(/[.,;:\-–]+$/, '');
      lines.push(`${trimmed}...`);
      current = '';
      break;
    }
  }
  if (current && lines.length < maxLines) {
    lines.push(current);
  }
  return lines;
}

function renderCardSvg({ kicker, title, subtitle }: OgCardProps): string {
  const titleLines = wrapText(title, 30, 3);
  const subLines = wrapText(subtitle, 66, 2);
  const kickerText = kicker.toUpperCase();
  const pillWidth = Math.max(220, Math.min(520, kickerText.length * 10.5 + 40));

  const titleSvg = titleLines
    .map(
      (line, idx) =>
        `<text x="80" y="${250 + idx * 70}" fill="#0B1221" font-family="IBM Plex Sans" font-size="56" font-weight="700">${escapeXml(line)}</text>`
    )
    .join('\n');

  const subStartY = 250 + titleLines.length * 70 + 22;
  const subSvg = subLines
    .map(
      (line, idx) =>
        `<text x="80" y="${subStartY + idx * 36}" fill="#3B475C" font-family="IBM Plex Sans" font-size="25" font-weight="400">${escapeXml(line)}</text>`
    )
    .join('\n');

  return `<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="630" viewBox="0 0 1200 630">
  <rect width="1200" height="630" fill="#F7F8FA" />
  <rect x="0" y="0" width="1200" height="12" fill="#2563EB" />
  <rect x="44" y="44" width="1112" height="542" rx="22" fill="#FFFFFF" stroke="#E2E8F0" stroke-width="2" />
  <rect x="80" y="96" width="${pillWidth}" height="36" rx="18" fill="#EFF4FF" />
  <text x="98" y="120" fill="#1D4ED8" font-family="IBM Plex Mono" font-size="16" font-weight="700">${escapeXml(kickerText)}</text>
  ${titleSvg}
  ${subSvg}
  <line x1="80" y1="510" x2="1120" y2="510" stroke="#E2E8F0" stroke-width="2" />
  <text x="80" y="554" fill="#0B1221" font-family="IBM Plex Sans" font-size="24" font-weight="700">VLAD/G</text>
  <text x="196" y="554" fill="#2563EB" font-family="IBM Plex Sans" font-size="22" font-weight="700">${escapeXml(FACTS.entity.tagline)}</text>
  <text x="1120" y="554" text-anchor="end" fill="#6B788E" font-family="IBM Plex Mono" font-size="20" font-weight="700">vladgolovin.com</text>
</svg>`;
}

export const getStaticPaths: GetStaticPaths = async () => {
  const staticCards: Array<{ slug: string; props: OgCardProps }> = [
    {
      slug: 'home',
      props: {
        kicker: 'Commercial Operator',
        title: 'Fixing stalled B2B revenue and market entry.',
        subtitle: FACTS.entity.shortBio,
      },
    },
    {
      slug: 'about',
      props: {
        kicker: 'About Vlad Golovin',
        title: 'The record, without brochure language.',
        subtitle: FACTS.entity.shortBio,
      },
    },
    {
      slug: 'work',
      props: {
        kicker: 'Services',
        title: 'Three doors. One diagnostic method.',
        subtitle: 'Revenue engine diagnostics, market entry execution, and commercial systems rebuilds.',
      },
    },
    {
      slug: 'work/revenue',
      props: {
        kicker: '01 / Revenue Engine',
        title: 'Find the one thing actually blocking revenue.',
        subtitle: 'Two-week fixed-scope B2B pipeline diagnostic and deal-process rebuild.',
      },
    },
    {
      slug: 'work/markets',
      props: {
        kicker: '02 / Market Entry',
        title: 'Open a new geography without business tourism.',
        subtitle: 'Distribution theory, local partner maps, price anchors, and first-revenue execution.',
      },
    },
    {
      slug: 'work/systems',
      props: {
        kicker: '03 / Systems Rebuild',
        title: 'People are rational. Systems make them absurd.',
        subtitle: 'CRM that survives, pipeline exit criteria, enablement, and workflow automation.',
      },
    },
    {
      slug: 'notes',
      props: {
        kicker: 'Business Notes',
        title: 'Field notes from real B2B deals and failures.',
        subtitle: 'Three clusters: revenue engines, market entry, and commercial systems.',
      },
    },
    {
      slug: 'notes/revenue',
      props: {
        kicker: 'Cluster 01 / Notes',
        title: UI.clusters.revenue.title,
        subtitle: UI.clusters.revenue.description,
      },
    },
    {
      slug: 'notes/markets',
      props: {
        kicker: 'Cluster 02 / Notes',
        title: UI.clusters.markets.title,
        subtitle: UI.clusters.markets.description,
      },
    },
    {
      slug: 'notes/systems',
      props: {
        kicker: 'Cluster 03 / Notes',
        title: UI.clusters.systems.title,
        subtitle: UI.clusters.systems.description,
      },
    },
    {
      slug: 'contact',
      props: {
        kicker: 'Contact',
        title: 'Bring the mess.',
        subtitle: 'Direct email or LinkedIn. Fast clarity, zero proposal theatre.',
      },
    },
  ];

  const notes = await getCollection('notes');
  const noteCards = notes.map((note) => ({
    slug: `notes/${note.data.noteSlug}`,
    props: {
      kicker: `Notes / ${UI.clusters[note.data.cluster].label}`,
      title: note.data.h1,
      subtitle: note.data.summary,
    },
  }));

  return [...staticCards, ...noteCards].map(({ slug, props }) => ({
    params: { slug },
    props,
  }));
};

export const GET: APIRoute = ({ props }) => {
  const svg = renderCardSvg(props as OgCardProps);
  const resvg = new Resvg(svg, {
    fitTo: { mode: 'width', value: 1200 },
    font: {
      fontFiles: FONT_FILES,
      loadSystemFonts: false,
      defaultFontFamily: 'IBM Plex Sans',
    },
  });
  const png = resvg.render().asPng();

  return new Response(new Uint8Array(png), {
    headers: { 'Content-Type': 'image/png' },
  });
};
