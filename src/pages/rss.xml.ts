import rss from '@astrojs/rss';
import type { APIRoute } from 'astro';
import { getCollection } from 'astro:content';
import { FACTS, SITE } from '../config/site';

export const GET: APIRoute = async (context) => {
  const notes = (await getCollection('notes')).sort((a, b) =>
    b.data.datePublished.localeCompare(a.data.datePublished)
  );

  return rss({
    title: `${FACTS.entity.name} | Business Notes`,
    description: FACTS.entity.bio,
    site: context.site ?? SITE.domain,
    items: notes.map((note) => ({
      title: note.data.h1,
      pubDate: new Date(`${note.data.datePublished}T00:00:00Z`),
      description: note.data.description,
      link: `/notes/${note.data.noteSlug}/`,
    })),
  });
};
