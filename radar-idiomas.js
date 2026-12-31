import { supportedLocales } from './i18n.js';

const preferenceKey = 'bravacode.locale';
const codes = ['pt-BR', 'en', 'zh-CN', 'ru'];
export const radarLocales = codes.map(code => supportedLocales.find(item => item.code === code));

export function radarLocale(requested, storage) {
  if (codes.includes(requested)) return requested;
  try {
    const saved = JSON.parse(storage.getItem(preferenceKey));
    if (codes.includes(saved)) return saved;
  } catch { /* Storage may be unavailable. */ }
  return 'pt-BR';
}

export function saveRadarLocale(locale, storage) {
  if (!codes.includes(locale)) return false;
  try { storage.setItem(preferenceKey, JSON.stringify(locale)); } catch { /* Page still switches language. */ }
  return true;
}

const rows = {
  language: ['Idioma', 'Language', '语言', 'Язык'],
  scope: ['O idioma muda o Radar e as traduções disponíveis. Não traduz lições, placares e a área de comentários.', 'This changes Radar menus and available translations. It does not translate lessons, live scores or the comments area.', '切换雷达新闻的菜单和已有译文的报道。不翻译课程内容、实时比分和评论区。', 'Язык меняется в меню Radar и в доступных переводах. Уроки, текущие результаты и раздел комментариев не переводятся.'],
  browserTitle: ['Como traduzir outras páginas', 'How to translate other pages', '如何翻译其他页面', 'Как перевести другие страницы'],
  browserHelp: ['Se o seu navegador oferecer “Traduzir página”, você pode ativar a tradução automática por lá. O navegador pode usar seu próprio serviço de tradução.', 'If your browser offers “Translate page”, you can turn on machine translation there. Your browser may use its own translation service.', '如果浏览器提供“翻译网页”功能，可以在浏览器中开启自动翻译。浏览器可能使用自己的翻译服务。', 'Если в браузере есть функция «Перевести страницу», её можно включить для машинного перевода. Браузер может использовать собственный сервис перевода.'],
  originalInPortuguese: ['Ler o original em português', 'Read the original in Portuguese', '阅读葡萄牙语原文', 'Читать оригинал на португальском'],
  untranslated: ['Disponível apenas em português.', 'Available in Portuguese only.', '仅提供葡萄牙语原文。', 'Доступно только на португальском.'],
  skip: ['Ir ao conteúdo', 'Skip to content', '跳至正文', 'К основному содержанию'],
  moreNav: ['Mais', 'More', '更多', 'Ещё'],
  menuButton: ['Menu', 'Menu', '菜单', 'Меню'],
  newTab: [' (abre em nova aba)', ' (opens in a new tab)', '（在新标签页打开）', ' (откроется в новой вкладке)'],
  brand: ['Radar em Foco, início', 'Radar em Foco, home', 'Radar em Foco，首页', 'Radar em Foco, главная'],
  menu: ['Menu principal', 'Main menu', '主菜单', 'Главное меню'],
  cursos: ['Cursos', 'Courses', '课程', 'Курсы'],
  radio: ['Rádio ao vivo', 'Live radio', '直播电台', 'Радио в прямом эфире'],
  sport: ['Radar do Esporte', 'Sports Radar', '体育雷达', 'Спортивный радар'],
  progress: ['Progresso', 'Progress', '学习进度', 'Прогресс'],
  pix: ['Apoie via Pix', 'Support via Pix', '通过 Pix 支持', 'Поддержать через Pix'],
  english: ['Inglês', 'English practice', '英语练习', 'Практика английского'],
  jobs: ['Vagas', 'Jobs', '职位', 'Вакансии'],
  help: ['Ajuda', 'Help', '帮助', 'Помощь'],
  account: ['Conta', 'Account', '账户', 'Аккаунт'],
  eyebrow: ['Política, economia, esportes, tecnologia e IA', 'Politics, economy, sports, technology and AI', '政治、经济、体育、科技与人工智能', 'Политика, экономика, спорт, технологии и ИИ'],
  intro: ['O que aconteceu no Brasil e no mundo, por que importa e onde conferir. Abra a notícia para ler nossa apuração e acessar as fontes.', 'What happened in Brazil and around the world, why it matters and where to verify it. Open any story to read our reporting and its sources.', '了解巴西与世界发生了什么、为什么重要，以及如何查证。打开报道即可查看原文与来源。', 'Что произошло в Бразилии и мире, почему это важно и где проверить факты. Откройте статью, чтобы прочитать материал и свериться с источниками.'],
  edition: ['Curadoria original · Fontes em cada notícia', 'Original reporting · Sources in every story', '原创报道 · 每篇提供来源', 'Собственные материалы · Источники в каждой статье'],
  whatsapp: ['Seguir no WhatsApp', 'Follow on WhatsApp', '在 WhatsApp 上关注', 'Подписаться в WhatsApp'],
  fifaEvents: ['Eventos da FIFA', 'FIFA events', '国际足联赛事', 'Турниры ФИФА'],
  brazilBy: ['Brasil por região', 'Brazil by region', '按地区浏览巴西', 'Регионы Бразилии'],
  worldBy: ['Mundo por país', 'World by country', '按国家浏览国际新闻', 'Новости мира по странам'],
  regionLabel: ['País ou região', 'Country or region', '国家或地区', 'Страна или регион'],
  allRegions: ['Todas as regiões', 'All regions', '所有地区', 'Все регионы'],
  topic: ['Tema', 'Category', '主题', 'Рубрика'],
  allTopics: ['Todos os temas', 'All categories', '所有主题', 'Все рубрики'],
  brasil: ['Brasil', 'Brazil', '巴西', 'Бразилия'],
  mundo: ['Mundo', 'World', '国际', 'Мир'],
  allWorld: ['Todo o mundo', 'All world news', '全部国际新闻', 'Все новости мира'],
  china: ['China', 'China', '中国', 'Китай'],
  russia: ['Rússia', 'Russia', '俄罗斯', 'Россия'],
  eua: ['EUA', 'USA', '美国', 'США'],
  norte: ['Norte', 'North', '北部', 'Север'],
  nordeste: ['Nordeste', 'Northeast', '东北部', 'Северо-Восток'],
  'centro-oeste': ['Centro-Oeste', 'Central-West', '中西部', 'Центр-Запад'],
  sudeste: ['Sudeste', 'Southeast', '东南部', 'Юго-Восток'],
  sul: ['Sul', 'South', '南部', 'Юг'],
  leste: ['Leste', 'East', '东部', 'Восток'],
  centro: ['Centro', 'Central', '中部', 'Центр'],
  oeste: ['Oeste', 'West', '西部', 'Запад'],
  central: ['Central', 'Central', '中央', 'Центральный'],
  noroeste: ['Noroeste', 'Northwest', '西北', 'Северо-Запад'],
  'caucaso-norte': ['Cáucaso do Norte', 'North Caucasus', '北高加索', 'Северный Кавказ'],
  volga: ['Volga', 'Volga', '伏尔加', 'Приволжье'],
  urais: ['Urais', 'Urals', '乌拉尔', 'Урал'],
  siberia: ['Sibéria', 'Siberia', '西伯利亚', 'Сибирь'],
  'extremo-oriente': ['Extremo Oriente', 'Far East', '远东', 'Дальний Восток'],
  'meio-oeste': ['Meio-Oeste', 'Midwest', '中西部', 'Средний Запад'],
  filosofia: ['Filosofia', 'Philosophy', '哲学', 'Философия'],
  politica: ['Política', 'Politics', '政治', 'Политика'],
  economia: ['Economia', 'Economy', '经济', 'Экономика'],
  esportes: ['Esportes', 'Sports', '体育', 'Спорт'],
  entretenimento: ['Entretenimento', 'Entertainment', '娱乐', 'Развлечения'],
  tech: ['RadarCode', 'RadarCode', 'RadarCode', 'RadarCode'],
  ia: ['Inteligência artificial', 'Artificial intelligence', '人工智能', 'Искусственный интеллект'],
  shareOptions: ['Opções para compartilhar', 'Sharing options', '分享选项', 'Варианты отправки'],
  shareApps: ['Mais apps', 'More apps', '更多应用', 'Другие приложения'],
  shareCopy: ['Copiar link', 'Copy link', '复制链接', 'Скопировать ссылку'],
  shareLink: ['Link desta notícia', 'Link to this story', '本篇报道的链接', 'Ссылка на статью'],
  shareDone: ['Compartilhamento concluído.', 'Sharing complete.', '分享完成。', 'Ссылка отправлена.'],
  shareCopied: ['Link copiado.', 'Link copied.', '链接已复制。', 'Ссылка скопирована.'],
  shareManual: ['Copie o link selecionado para compartilhar.', 'Copy the selected link to share it.', '复制已选中的链接即可分享。', 'Скопируйте выделенную ссылку, чтобы поделиться ею.'],
  retry: ['Tentar novamente', 'Try again', '重试', 'Повторить'],
  more: ['Mostrar mais notícias', 'Show more stories', '查看更多报道', 'Показать ещё'],
  channels: ['Canais do Radar em Foco', 'Radar em Foco channels', 'Radar em Foco 频道', 'Каналы Radar em Foco'],
  listen: ['Ouvir Rádio ao vivo', 'Listen to live radio', '收听直播电台', 'Слушать радио в прямом эфире'],
  about: ['Sobre as fontes', 'About our sources', '关于消息来源', 'О наших источниках'],
  policy: ['O Radar em Foco escreve os próprios títulos, resumos e explicações. Cada notícia traz os links usados para verificar os fatos. O selo “Última hora” aparece só para novidades recentes confirmadas por pelo menos duas fontes independentes.', 'Radar em Foco writes its own headlines, summaries and explanations. Every story links to its sources. “Breaking news” is reserved for recent developments confirmed by at least two independent sources.', 'Radar em Foco 自行撰写标题、摘要与解析。每篇报道均附核实用的来源链接。“突发新闻”仅用于至少两家独立来源已证实的最新进展。', 'Radar em Foco пишет собственные заголовки, сводки и пояснения. В каждой статье есть ссылки на источники. Меткой «Срочно» отмечаются только свежие события, подтверждённые как минимум двумя независимыми источниками.'],
  portal: ['Radar em Foco · Portal gratuito de educação e carreira em tecnologia.', 'Radar em Foco · Free technology education and career resources.', 'Radar em Foco · 免费科技教育与职业资源。', 'Radar em Foco · Бесплатные ресурсы по образованию и карьере в технологиях.'],
  disclaimer: ['Curso livre; não equivale a diploma reconhecido pelo MEC.', 'These independent courses are not diplomas accredited by Brazil’s Ministry of Education.', '这些开放课程不等同于巴西教育部认可的文凭。', 'Эти независимые курсы не равнозначны диплому, признанному Министерством образования Бразилии.'],
  title: ['Radar em Foco | Notícias do Brasil e do mundo', 'Radar em Foco | Brazil and world news', 'Radar em Foco｜巴西与世界新闻', 'Radar em Foco | Новости Бразилии и мира'],
  archive: ['Arquivo de notícias', 'News archive', '新闻存档', 'Архив новостей'],
  older: ['Notícias mais antigas', 'Older stories', '更早的报道', 'Более ранние новости'],
  latest: ['Últimas notícias', 'Latest news', '最新报道', 'Последние новости'],
  breaking: ['Última hora', 'Breaking news', '突发新闻', 'Срочно'],
  featured: ['Destaque', 'Featured', '重点报道', 'Главное'],
  editors: ['Redação Radar em Foco', 'Radar em Foco newsroom', 'Radar em Foco 编辑部', 'Редакция Radar em Foco'],
  read: ['Ler notícia', 'Read story', '阅读报道', 'Читать статью'],
  back: ['← Voltar às notícias', '← Back to news', '← 返回新闻', '← К новостям'],
  notFound: ['Notícia fora da edição atual', 'Story not in this edition', '本期没有这篇报道', 'Статьи нет в текущем выпуске'],
  returnRadar: ['Esta notícia não está na edição atual. Volte ao Radar para ler as notícias disponíveis.', 'This story is not in the current edition. Return to Radar for available stories.', '本期没有这篇报道。请返回雷达新闻查看其他报道。', 'Этой статьи нет в текущем выпуске. Вернитесь в Radar, чтобы прочитать доступные материалы.'],
  source: ['Fonte principal', 'Primary source', '主要来源', 'Основной источник'],
  happened: ['O que aconteceu', 'What happened', '发生了什么', 'Что произошло'],
  matters: ['Por que importa', 'Why it matters', '为何重要', 'Почему это важно'],
  sources: ['Fontes para conferir', 'Sources to verify', '查阅来源', 'Источники для проверки'],
  pending: ['Carregando a edição do Radar em Foco…', 'Loading the Radar em Foco edition…', '正在加载 Radar em Foco 新闻…', 'Загружается выпуск Radar em Foco…'],
  failed: ['Não foi possível carregar a edição agora. Tente novamente.', 'This edition could not be loaded. Try again.', '暂时无法加载本期报道，请重试。', 'Не удалось загрузить выпуск. Попробуйте ещё раз.'],
  empty: ['Nenhuma notícia neste filtro.', 'No stories match this filter.', '此筛选条件下没有报道。', 'По этому фильтру нет статей.'],
  dateNote: ['Edição atualizada em {date} (horário de Brasília).', 'Edition updated {date} (Brasília time).', '更新于 {date}（巴西利亚时间）。', 'Выпуск обновлён {date} (по времени Бразилиа).'],
  regionTitle: ['Notícias · {place}', '{place} news', '{place}新闻', 'Новости: {place}'],
  worldTitle: ['Notícias do mundo', 'World news', '国际新闻', 'Новости мира'],
  regionsOf: ['Regiões · {place}', 'Regions of {place}', '{place}各地区', 'Регионы: {place}'],
  light: ['Claro', 'Light', '浅色', 'Светлая'],
  dark: ['Escuro', 'Dark', '深色', 'Тёмная'],
  theme: ['Ativar tema {name}', 'Switch to {name} theme', '切换至{name}主题', 'Переключить тему: {name}'],
};

export const radarText = (locale, key) => rows[key]?.[codes.indexOf(locale)] ?? rows[key]?.[0] ?? key;

export function radarCount(locale, n) {
  const category = new Intl.PluralRules(locale).select(n);
  const forms = {
    'pt-BR': { one: 'notícia', other: 'notícias' },
    en: { one: 'story', other: 'stories' },
    ru: { one: 'статья', few: 'статьи', many: 'статей', other: 'статьи' },
  };
  if (locale === 'zh-CN') return n + ' 篇报道。';
  const selected = forms[locale] ?? forms['pt-BR'];
  return n + ' ' + (selected[category] ?? selected.other) + '.';
}
