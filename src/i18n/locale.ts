import type { ClusterKey } from '../config/site';

export type Locale = 'en' | 'ru';

/**
 * Core pages that exist in both English and Russian.
 * English sits at root, Russian at /ru/<same path>/.
 * Articles are English-only, so they are not listed here.
 */
export const CORE_PATHS = [
  '/',
  '/about/',
  '/contact/',
  '/work/',
  '/work/revenue/',
  '/work/markets/',
  '/work/systems/',
  '/notes/',
  '/notes/revenue/',
  '/notes/markets/',
  '/notes/systems/',
];

export function normalizePath(pathname: string): string {
  if (!pathname) return '/';
  return pathname.endsWith('/') ? pathname : `${pathname}/`;
}

export function localeFromPath(pathname: string): Locale {
  return normalizePath(pathname).startsWith('/ru/') ? 'ru' : 'en';
}

export function enPathFrom(pathname: string): string {
  const p = normalizePath(pathname);
  if (p === '/ru/') return '/';
  if (p.startsWith('/ru/')) return p.slice(3);
  return p;
}

export function ruPathFrom(enPath: string): string {
  return enPath === '/' ? '/ru/' : `/ru${enPath}`;
}

export function hasAlternate(enPath: string): boolean {
  return CORE_PATHS.includes(enPath);
}

export const RU = {
  brandTag: 'убираю утечки выручки',
  ctaLabel: 'Обсудить задачу',
  linkedinLabel: 'LinkedIn',
  nav: {
    home: 'Главная',
    work: 'Услуги',
    notes: 'Заметки',
    about: 'Обо мне',
    contact: 'Контакты',
  },
  clusters: {
    revenue: {
      label: 'Выручка',
      kicker: 'Кластер 01',
      title: 'Двигатель выручки',
      seoTitle: 'B2B заметки: диагностика выручки и переговоры',
      description:
        'Полевые заметки о B2B-позиционировании, архитектуре предложения, застрявших воронках, сложных переговорах и превращении маркетинга и продаж в выручку.',
      serviceHref: '/ru/work/revenue/',
      serviceLabel: 'Диагностика двигателя выручки',
    },
    markets: {
      label: 'Новые рынки',
      kicker: 'Кластер 02',
      title: 'Выход на новые рынки',
      seoTitle: 'B2B стратегия выхода на рынок и дистрибуция',
      description:
        'Заметки о выходе на рынки США, Японии и Юго-Восточной Азии без бизнес-туризма: позиционирование, партнёрский маркетинг, ценовые якоря и первая выручка.',
      serviceHref: '/ru/work/markets/',
      serviceLabel: 'Выход на новый рынок',
    },
    systems: {
      label: 'Системы',
      kicker: 'Кластер 03',
      title: 'Системы и автоматизация',
      seoTitle: 'B2B системы продаж, CRM, воркшопы и автоматизация',
      description:
        'Заметки о связке маркетинга и продаж, передаче лидов в CRM, вооружении покупателя, живых воркшопах и автоматизации, чтобы выручка росла без героизма.',
      serviceHref: '/ru/work/systems/',
      serviceLabel: 'Пересборка систем',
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
  closing: {
    reassuranceMain:
      'Полированный бриф не нужен. Опишите проблему как есть. Быстрее всего письмом на почту, обычно отвечаю в течение 48 часов.',
    reassuranceFilter:
      'Лучше всего подходит основателям и коммерческим директорам с живым узким местом в выручке, выходе на рынок или системе продаж.',
  },
  testimonials: {
    kicker: 'Отзывы',
    heading: 'Что говорят люди, с которыми я работал.',
    note: 'Цитаты приведены на языке оригинала.',
  },
  proof: {
    eyebrow: 'ПОДТВЕРЖДЁННЫЙ ОПЫТ',
    defaultHeading: 'Подтверждённый опыт',
    facts: {
      'nippon-oil-eneos': {
        market: 'США (Чикаго и Лос-Анджелес)',
        summary: 'Запустил японское моторное масло ENEOS с нуля в B2B- и B2C-каналы дистрибуции в США.',
      },
      'nippon-oil-brazil': {
        market: 'Бразилия и Южная Америка',
        summary: 'Выстроил каналы дистрибуции и локальный маркетинг на месте в Бразилии и Южной Америке.',
      },
      'shell-lng': {
        market: 'Япония, Европа и СНГ',
        summary:
          'Коммерческий менеджер проекта СПГ стоимостью $20B в Shell: связывал коммерческие и технические команды в глобальном BD и переговорах по контрактам.',
      },
      'petrofac-cis': {
        market: 'Ближний Восток (Дубай), Восточная Европа и СНГ',
        summary: 'Продавал многомиллионные контракты на инжиниринг и обучение в Восточной Европе и СНГ.',
      },
      'hilti-se-asia': {
        market: 'Лихтенштейн (штаб-квартира DACH) и 6 стран Юго-Восточной Азии',
        summary:
          'Работал в штаб-квартире Hilti в Лихтенштейне и отвечал за энергетический сектор в шести странах Юго-Восточной Азии.',
      },
      'gap-partnership-negotiation': {
        market: 'США и Канада',
        summary:
          'Штатный старший консультант: проводил интенсивные корпоративные воркшопы по переговорам в США и Канаде, отвечая за фасилитацию, тестирование и поведенческую обратную связь.',
      },
      'workshops-enablement': {
        market: 'Северная Америка, Европа, Азия и СНГ',
        summary:
          'Разработал и провёл практические воркшопы по корпоративным переговорам, B2B-продажам, онбордингу, цифровому маркетингу и коммерческим навыкам.',
      },
      'powering-leadership': {
        market: 'США, Япония и СНГ',
        summary:
          'Девять лет в роли директора по эффективности продаж и маркетинга: временное руководство продажами, перестройка воронки, внедрение CRM и обучение.',
      },
      'diy-retailer-turnaround': {
        market: 'СНГ (6 региональных филиалов)',
        summary:
          'В одиночку провёл коммерческий разворот в шести филиалах под сильным ценовым давлением китайских конкурентов: GTM, цены, дистрибуция, партнёрские соглашения, CRM и обучение продажам.',
      },
      'mena-frontier-deals': {
        market: 'ОАЭ, Саудовская Аравия, Ливия, Ливан и Египет',
        summary:
          'Закрывал сложные корпоративные и государственные коммерческие соглашения на фронтирных и высокорисковых рынках Ближнего Востока и Северной Африки.',
      },
      'lexxpluss-us-entry': {
        market: 'США',
        summary:
          'Возглавил выход на рынок США с нуля для промышленных гибридных AMR (робототехника): продажи, маркетинг, стратегия, найм и партнёрские каналы.',
      },
      'tokenized-real-estate-gtm': {
        market: 'Глобально',
        summary:
          'Помог компании токенизированной недвижимости выйти в верхний сегмент и выстроить международные B2B-продажи и маркетинг.',
      },
      'b2b-payments-infra-gtm': {
        market: 'Глобально',
        summary:
          'Выстроил глобальные B2B-продажи, маркетинг и выход на рынок с нуля для провайдера инфраструктуры цифровых активов и платежей.',
      },
      'career-totals': {
        market: '~20 стран: Северная Америка, Европа, Азия, MENA, Южная Америка и СНГ',
        summary:
          'Более 20 лет и $10M+ закрытых B2B-, SaaS-, робототехнических и промышленных сделок в ~20 странах.',
      },
    } as Record<string, { market: string; summary: string }>,
  },
  notes: {
    englishNotice:
      'Тексты заметок сейчас на английском. Интерфейс и навигация переведены, сами статьи открываются в оригинале.',
    englishTag: 'На английском',
  },
};
