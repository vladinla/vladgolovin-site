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
  const titleLines = wrapText(title, 31, 3);
  const subLines = wrapText(subtitle, 68, 2);
  const kickerText = kicker.toUpperCase();

  const titleSvg = titleLines
    .map(
      (line, idx) =>
        `<text x="96" y="${196 + idx * 60}" fill="#171914" font-family="IBM Plex Sans" font-size="50" font-weight="700">${escapeXml(line)}</text>`
    )
    .join('\n');

  const subStartY = 196 + titleLines.length * 60 + 16;
  const subSvg = subLines
    .map(
      (line, idx) =>
        `<text x="96" y="${subStartY + idx * 33}" fill="#27312C" font-family="IBM Plex Sans" font-size="24" font-weight="400">${escapeXml(line)}</text>`
    )
    .join('\n');

  return `<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="630" viewBox="0 0 1200 630">
  <rect width="1200" height="630" fill="#F4EFE4" />
  <rect x="0" y="0" width="1200" height="10" fill="#1E4C56" />
  <rect x="58" y="54" width="1104" height="534" fill="#E3DAC8" />
  <rect x="48" y="44" width="1104" height="534" fill="#FFFAF1" stroke="#D3C8B4" stroke-width="1.5" />
  <text x="96" y="110" fill="#D94F35" font-family="IBM Plex Mono" font-size="16" font-weight="700" letter-spacing="2">${escapeXml(kickerText)}</text>
  <rect x="96" y="124" width="42" height="2" fill="#D94F35" />
  ${titleSvg}
  ${subSvg}
  <line x1="96" y1="482" x2="1104" y2="482" stroke="#D3C8B4" stroke-width="1.5" />
  <circle cx="120" cy="530" r="24" fill="#FFFAF1" stroke="#171914" stroke-width="1.8" />
  <text x="120" y="536" text-anchor="middle" fill="#171914" font-family="IBM Plex Mono" font-size="16" font-weight="700">VG</text>
  <text x="160" y="525" fill="#171914" font-family="IBM Plex Sans" font-size="21" font-weight="700">Vlad Golovin</text>
  <text x="160" y="547" fill="#6B7067" font-family="IBM Plex Mono" font-size="12.5" font-weight="700" letter-spacing="1.2">COMMERCIAL OPERATOR / GLOBAL GTM</text>
  <text x="1104" y="536" text-anchor="end" fill="#1E4C56" font-family="IBM Plex Mono" font-size="18" font-weight="700">vladgolovin.com</text>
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
