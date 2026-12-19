import type { ClusterKey } from '../config/site';

export type Locale = 'en' | 'ru' | 'ja';

/**
 * Core pages that exist in English, Russian, and Japanese.
 * English sits at root, Russian at /ru/<same path>/, Japanese at /ja/<same path>/.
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

export const LOCALES: Locale[] = ['en', 'ru', 'ja'];
export const LOCALE_LABEL: Record<Locale, string> = { en: 'EN', ru: 'RU', ja: 'JA' };
export const LOCALE_NAME: Record<Locale, string> = { en: 'English', ru: 'Русский', ja: '日本語' };
export const LOCALE_OG: Record<Locale, string> = { en: 'en_US', ru: 'ru_RU', ja: 'ja_JP' };

export function normalizePath(pathname: string): string {
  if (!pathname) return '/';
  return pathname.endsWith('/') ? pathname : `${pathname}/`;
}

export function localeFromPath(pathname: string): Locale {
  const p = normalizePath(pathname);
  if (p.startsWith('/ru/')) return 'ru';
  if (p.startsWith('/ja/')) return 'ja';
  return 'en';
}

export function enPathFrom(pathname: string): string {
  const p = normalizePath(pathname);
  if (p === '/ru/' || p === '/ja/') return '/';
  if (p.startsWith('/ru/')) return p.slice(3);
  if (p.startsWith('/ja/')) return p.slice(3);
  return p;
}

export function ruPathFrom(enPath: string): string {
  return enPath === '/' ? '/ru/' : `/ru${enPath}`;
}

export function jaPathFrom(enPath: string): string {
  return enPath === '/' ? '/ja/' : `/ja${enPath}`;
}

export function pathForLocale(locale: Locale, enPath: string): string {
  if (locale === 'ru') return ruPathFrom(enPath);
  if (locale === 'ja') return jaPathFrom(enPath);
  return enPath;
}

export function otherLocales(locale: Locale): Locale[] {
  return LOCALES.filter((l) => l !== locale);
}

export function hasAlternate(enPath: string): boolean {
  return CORE_PATHS.includes(enPath);
}

export function dictFor(locale: Locale) {
  if (locale === 'ru') return RU;
  if (locale === 'ja') return JA;
  return null;
}

export const RU = {
  brandTag: 'убираю утечки выручки',
  ctaLabel: 'Обсудить задачу',
  linkedinLabel: 'LinkedIn',
  navAria: 'Основная навигация',
  menuAria: 'Открыть меню',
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
  noteBar: {
    all: 'Все заметки',
    prev: 'Предыдущая заметка',
    next: 'Следующая заметка',
    minSuffix: ' мин',
  },
  drawer: {
    kicker: 'ИНДЕКС БИЗНЕС-ЗАМЕТОК',
    title: 'Все заметки ({n})',
    close: 'Закрыть индекс заметок',
    filterAria: 'Фильтр заметок по темам',
    tabs: {
      all: 'Все',
      revenue: 'Выручка',
      markets: 'Рынки',
      systems: 'Системы',
    },
    hub: 'Открыть хаб бизнес-заметок →',
  },
};

export const JA = {
  brandTag: '売上の漏れを止める',
  ctaLabel: '相談を始める',
  linkedinLabel: 'LinkedIn',
  navAria: 'メインナビゲーション',
  menuAria: 'メニューを開く',
  nav: {
    home: 'ホーム',
    work: 'サービス',
    notes: 'ノート',
    about: 'プロフィール',
    contact: 'お問い合わせ',
  },
  clusters: {
    revenue: {
      label: '売上エンジン',
      kicker: 'クラスター 01',
      title: '売上エンジン',
      seoTitle: 'B2Bの売上エンジン診断と商談・価格交渉の現場ノート（米国・日本・欧州）',
      description:
        'B2Bのポジショニング、オファー設計、止まったパイプライン、企業間交渉、そしてマーケティングと営業を回収できる売上に変える実務についての現場ノート。数字と失敗パターンから仕組みを読み解き、現場で使える判断基準と手順に落とし込みます。失注の原因を感覚ではなく証拠で特定し、再発を防ぐ手順まで扱います。',
      serviceHref: '/ja/work/revenue/',
      serviceLabel: '売上エンジン診断',
    },
    markets: {
      label: '海外進出',
      kicker: 'クラスター 02',
      title: '新市場への進出',
      seoTitle: 'B2B海外市場参入の戦略と販売チャネル設計の現場ノート（米国・日本・東南アジア）',
      description:
        '米国、日本、東南アジアへの進出を「視察」で終わらせないための現場ノート。現地のポジショニング、パートナーマーケティング、価格の基準点、そして最初の売上を作る実行順序を扱います。進出先でよく起きる失敗と回避策も具体的に解説します。パートナー選びで失敗しないための見極め方と、現地価格の作り方を具体的に扱います。',
      serviceHref: '/ja/work/markets/',
      serviceLabel: '海外市場参入プロジェクト',
    },
    systems: {
      label: '仕組みと自動化',
      kicker: 'クラスター 03',
      title: '仕組みと自動化',
      seoTitle: 'B2B営業の仕組み化、CRM、現場研修、AI自動化の実践ノート',
      description:
        '営業とマーケティングの連携、CRMでのリード受け渡し、購買担当者の意思決定支援、現場研修、AIによる自動化まで。属人的な頑張りに頼らず売上を伸ばす仕組みを扱う現場ノートです。責任分界や商談レビューの設計など、詰まりやすい論点を解説します。営業とマーケティングの責任分界を明確にし、属人的な働き方を減らします。',
      serviceHref: '/ja/work/systems/',
      serviceLabel: '仕組みの再構築',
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
      '整った企画書は不要です。問題をそのままの形で送ってください。一番早いのはメールで、通常48時間以内に返信します。',
    reassuranceFilter:
      '売上、海外進出、営業の仕組みのどこかで詰まっている創業者や事業責任者のための内容です。',
  },
  testimonials: {
    kicker: '推薦の言葉',
    heading: '一緒に働いた人たちの評価。',
    note: '引用は原文のまま掲載しています。',
  },
  proof: {
    eyebrow: '確認済みの実績',
    defaultHeading: '確認済みの実績',
    facts: {
      'nippon-oil-eneos': {
        market: '米国（シカゴ、ロサンゼルス）',
        summary: 'ENEOSのプレミアム・モーターオイルを米国のB2B・B2C流通チャネルにゼロから立ち上げた。',
      },
      'nippon-oil-brazil': {
        market: 'ブラジル・南米',
        summary: 'ブラジルと南米の現場で流通チャネルとローカルマーケティングを構築した。',
      },
      'shell-lng': {
        market: '日本・欧州・CIS',
        summary:
          'Shellの総額$20BのLNGプロジェクトで商業マネージャーを担当し、グローバルBDと契約交渉において商業チームと技術チームを橋渡しした。',
      },
      'petrofac-cis': {
        market: '中東（ドバイ）・東欧・CIS',
        summary: '東欧とCISで数百万ドル規模のエンジニアリングおよび研修契約を成約した。',
      },
      'hilti-se-asia': {
        market: 'リヒテンシュタイン（DACH本社）と東南アジア6カ国',
        summary: 'Hiltiのリヒテンシュタイン本社を拠点に、東南アジア6カ国のエネルギー分野ビジネスを統括した。',
      },
      'gap-partnership-negotiation': {
        market: '米国・カナダ',
        summary:
          '常勤シニアコンサルタントとして、米国とカナダで大手企業向けの高強度な交渉研修を実施。ファシリテーション、実践テスト、行動フィードバックまで一貫して担当した。',
      },
      'workshops-enablement': {
        market: '北米・欧州・アジア・CIS',
        summary:
          '企業間交渉、B2B営業、オンボーディング、デジタルマーケティング、商業スキルに関する実践研修を設計・実施した。',
      },
      'powering-leadership': {
        market: '米国・日本・CIS',
        summary:
          'Poweringで9年間、営業・マーケティング効率化のディレクターとして、営業の暫定リーダー、パイプライン再構築、CRM導入、人材育成を主導した。',
      },
      'diy-retailer-turnaround': {
        market: 'CIS（地域6拠点）',
        summary:
          '中国勢の厳しい価格圧力の下、フランス大手DIY小売チェーンの6拠点で単独で商業立て直しを実行。GTM、価格、流通、パートナー契約、CRM、営業研修を再構築した。',
      },
      'mena-frontier-deals': {
        market: 'UAE・サウジアラビア・リビア・レバノン・エジプト',
        summary:
          '中東・北アフリカのフロンティアかつ高リスクな市場で、企業や政府レベルの複雑な商業契約をまとめた。',
      },
      'lexxpluss-us-entry': {
        market: '米国',
        summary:
          '産業用ハイブリッドAMR（ロボティクス）の米国市場進出をゼロから統括。営業、マーケティング、戦略、採用、パートナーチャネルを担当した。',
      },
      'tokenized-real-estate-gtm': {
        market: 'グローバル',
        summary: 'トークン化不動産企業のアップマーケット移行と、国際的なB2B営業・マーケティング体制の構築を支援した。',
      },
      'b2b-payments-infra-gtm': {
        market: 'グローバル',
        summary:
          'デジタル資産ウォレットと決済インフラのプロバイダー向けに、グローバルB2B営業、マーケティング、GTMをゼロから構築した。',
      },
      'career-totals': {
        market: '約20カ国：北米、欧州、アジア、中東、南米、CIS',
        summary:
          '20年以上にわたり、約20カ国でB2B、SaaS、ロボティクス、産業機器の成約を$10M+積み上げた。',
      },
    } as Record<string, { market: string; summary: string }>,
  },
  notes: {
    englishNotice:
      'ノート本文は現在英語です。ナビゲーションと画面は日本語化していますが、記事は英語の原文で開きます。',
    englishTag: '英語',
  },
  noteBar: {
    all: 'ノート一覧',
    prev: '前のノート',
    next: '次のノート',
    minSuffix: '分',
  },
  drawer: {
    kicker: 'ビジネスノート インデックス',
    title: '全ノート（{n}）',
    close: 'ノート一覧を閉じる',
    filterAria: 'テーマでノートを絞り込む',
    tabs: {
      all: 'すべて',
      revenue: '売上エンジン',
      markets: '海外進出',
      systems: '仕組みと自動化',
    },
    hub: 'ノート一覧ページを開く →',
  },
};
