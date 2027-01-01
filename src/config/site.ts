import facts from '../data/facts.json';

export type ClusterKey = 'revenue' | 'markets' | 'systems';

export const FACTS = facts;

export const SITE = {
  domain: facts.entity.siteUrl,
  name: facts.entity.name,
  brand: facts.entity.brand,
  tagline: facts.entity.tagline,
  email: facts.entity.email,
  ctaHref: facts.entity.ctaHref,
  linkedin: facts.entity.sameAs[0],
  defaultOgImage: '/og/home.png',
  copyright: facts.entity.copyright,
} as const;

export const PERSON_SCHEMA = {
  '@context': 'https://schema.org',
  '@type': 'Person',
  '@id': facts.entity.id,
  name: facts.entity.name,
  alternateName: facts.entity.alternateName,
  jobTitle: facts.entity.jobTitle,
  description: facts.entity.bio,
  url: facts.entity.url,
  image: facts.entity.image,
  alumniOf: facts.entity.alumniOf,
  knowsAbout: facts.entity.knowsAbout,
  sameAs: facts.entity.sameAs,
  knowsLanguage: facts.entity.knowsLanguage,
} as const;

export interface BreadcrumbItem {
  name: string;
  href: string;
}

export function buildBreadcrumbSchema(items: BreadcrumbItem[]) {
  return {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: items.map((item, idx) => ({
      '@type': 'ListItem',
      position: idx + 1,
      name: item.name,
      item: `${SITE.domain}${item.href}`,
    })),
  };
}

export interface ServiceSchemaInput {
  name: string;
  serviceType: string;
  description: string;
  href: string;
  areaServed?: string[];
}

export function buildServiceSchema(input: ServiceSchemaInput) {
  return {
    '@context': 'https://schema.org',
    '@type': 'Service',
    '@id': `${SITE.domain}${input.href}#service`,
    name: input.name,
    serviceType: input.serviceType,
    description: input.description,
    url: `${SITE.domain}${input.href}`,
    provider: {
      '@id': facts.entity.id,
    },
    ...(input.areaServed ? { areaServed: input.areaServed } : {}),
  };
}

export const UI = {
  name: facts.entity.name,
  tagline: facts.entity.tagline,
  ctaLabel: "Let's discuss",
  linkedinLabel: 'LinkedIn',
  nav: {
    home: 'Home',
    work: 'Services',
    notes: 'Business Notes',
    about: 'About',
    contact: 'Contact',
  },
  clusters: {
    revenue: {
      label: 'Revenue engines',
      kicker: 'Cluster 01',
      title: 'Revenue engines',
      seoTitle: 'B2B Revenue Engine Diagnosis and Deal Negotiation Notes',
      description:
        'Field notes on B2B positioning, offer architecture, stalled pipelines, enterprise negotiation, and turning marketing and sales into collected revenue.',
      serviceHref: '/work/revenue/',
      serviceLabel: 'Revenue engine diagnostic',
    },
    markets: {
      label: 'Market entry',
      kicker: 'Cluster 02',
      title: 'Market entry',
      seoTitle: 'B2B Market Entry Strategy and Distribution Field Notes',
      description:
        'Field notes on entering the US, Japan, and SE Asia without tourism: local positioning, partner marketing, price anchors, and first-revenue execution.',
      serviceHref: '/work/markets/',
      serviceLabel: 'Market entry engagement',
    },
    systems: {
      label: 'Systems and automation',
      kicker: 'Cluster 03',
      title: 'Systems and automation',
      seoTitle: 'B2B Sales Systems, Workshops, CRM, and AI Automation Notes',
      description:
        'Field notes on B2B sales and marketing alignment, CRM handoffs, buyer enablement, live workshops, and AI workflows so revenue scales without heroics.',
      serviceHref: '/work/systems/',
      serviceLabel: 'Systems rebuild',
    },
  } satisfies Record<
    ClusterKey,
    {
      label: string;
      kicker: string;
      title: string;
      seoTitle: string;
      description: string;
      serviceHref: string;
      serviceLabel: string;
    }
  >,
  article: {
    prefix: 'BUSINESS NOTES',
    minSuffix: 'MIN READ',
    faqTitle: 'Frequently asked questions',
    relatedTitle: 'Continue reading',
    clusterPrefix: 'Cluster',
  },
} as const;
