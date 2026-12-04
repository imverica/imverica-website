/**
 * Fixed wording around blog posts, per language. The notice under every
 * post is added here by code, never left to the generator.
 */
const COPY = {
  en: {
    listTitle: 'Immigration & California court stories',
    listDesc: 'Real immigration stories from across the United States and unusual California court cases people won — with links to the original sources.',
    listLead: 'Real stories of immigrants across the United States and unusual California court cases people won — tickets, small claims, consumer and tenant disputes — each with links to the original sources. General information, not legal advice.',
    kicker: 'Imverica blog',
    published: 'Published',
    empty: 'The first posts are on their way.',
    newer: '← Newer', older: 'Older →',
    allPosts: 'All posts',
    cityPage: 'Immigration document preparation in {city}',
    ctaText: 'Imverica prepares the documents you choose, at your direction, for clients throughout California — remotely.',
    ctaBtn: 'Start a request',
    pricing: 'Prices',
    notice: {
      immigration: 'General information, not legal advice. Imverica Legal Solutions is not a law firm and does not choose forms for you: you decide what to file, and we prepare documents at your direction as a registered California immigration consultant (Bus. & Prof. Code §§22440-22448). Always check the official USCIS instructions for the current version and fee.',
      lda: 'General information, not legal advice. Imverica Legal Solutions is not a law firm. As a registered Legal Document Assistant (LDA Reg. No. 2026-010, Sacramento County) we prepare court documents at your direction and under your decisions (Bus. & Prof. Code §§6400-6415). Always check the official California Courts instructions and your court’s local rules.'
    }
  },
  ru: {
    listTitle: 'Истории об иммиграции и калифорнийских судах',
    listDesc: 'Реальные истории иммигрантов по всей Америке и необычные выигранные дела в судах Калифорнии — со ссылками на первоисточники.',
    listLead: 'Реальные истории иммигрантов по всей Америке и необычные дела, выигранные в судах Калифорнии: штрафы, мелкие иски, споры с компаниями и арендодателями. Каждая — со ссылками на первоисточники. Общая информация, не юридическая консультация.',
    kicker: 'Блог Imverica',
    published: 'Опубликовано',
    empty: 'Первые статьи скоро появятся.',
    newer: '← Новее', older: 'Старше →',
    allPosts: 'Все статьи',
    cityPage: 'Подготовка иммиграционных документов в городе {city}',
    ctaText: 'Imverica готовит выбранные вами документы по вашему поручению для клиентов по всей Калифорнии — удалённо.',
    ctaBtn: 'Оставить заявку',
    pricing: 'Цены',
    notice: {
      immigration: 'Общая информация, не юридическая консультация. Imverica Legal Solutions — не юридическая фирма и не выбирает формы за вас: что подавать, решаете вы, а мы готовим документы по вашему поручению как зарегистрированный иммиграционный консультант Калифорнии (Bus. & Prof. Code §§22440-22448). Актуальную версию формы и пошлину всегда проверяйте в официальных инструкциях USCIS.',
      lda: 'Общая информация, не юридическая консультация. Imverica Legal Solutions — не юридическая фирма. Как зарегистрированный помощник по юридическим документам (LDA Reg. No. 2026-010, Sacramento County) мы готовим судебные документы по вашему поручению и по вашим решениям (Bus. & Prof. Code §§6400-6415). Всегда сверяйтесь с официальными инструкциями California Courts и местными правилами вашего суда.'
    }
  },
  uk: {
    listTitle: 'Історії про імміграцію та суди Каліфорнії',
    listDesc: 'Реальні історії іммігрантів по всій Америці та незвичайні виграні справи в судах Каліфорнії — з посиланнями на першоджерела.',
    listLead: 'Реальні історії іммігрантів по всій Америці та незвичайні справи, виграні в судах Каліфорнії: штрафи, дрібні позови, спори з компаніями й орендодавцями. Кожна — з посиланнями на першоджерела. Загальна інформація, не юридична консультація.',
    kicker: 'Блог Imverica',
    published: 'Опубліковано',
    empty: 'Перші статті скоро з’являться.',
    newer: '← Новіші', older: 'Старіші →',
    allPosts: 'Усі статті',
    cityPage: 'Підготовка імміграційних документів у місті {city}',
    ctaText: 'Imverica готує обрані вами документи за вашим дорученням для клієнтів по всій Каліфорнії — дистанційно.',
    ctaBtn: 'Залишити заявку',
    pricing: 'Ціни',
    notice: {
      immigration: 'Загальна інформація, не юридична консультація. Imverica Legal Solutions — не юридична фірма і не обирає форми за вас: що подавати, вирішуєте ви, а ми готуємо документи за вашим дорученням як зареєстрований імміграційний консультант Каліфорнії (Bus. & Prof. Code §§22440-22448). Актуальну версію форми та збір завжди перевіряйте в офіційних інструкціях USCIS.',
      lda: 'Загальна інформація, не юридична консультація. Imverica Legal Solutions — не юридична фірма. Як зареєстрований помічник з юридичних документів (LDA Reg. No. 2026-010, Sacramento County) ми готуємо судові документи за вашим дорученням і за вашими рішеннями (Bus. & Prof. Code §§6400-6415). Завжди звіряйтеся з офіційними інструкціями California Courts і місцевими правилами вашого суду.'
    }
  },
  es: {
    listTitle: 'Historias de inmigración y de las cortes de California',
    listDesc: 'Historias reales de inmigrantes en todo Estados Unidos y casos inusuales ganados en las cortes de California, con enlaces a las fuentes originales.',
    listLead: 'Historias reales de inmigrantes en todo Estados Unidos y casos inusuales ganados en las cortes de California: multas, reclamos menores, disputas con empresas y caseros. Cada una con enlaces a las fuentes originales. Información general, no asesoría legal.',
    kicker: 'Blog de Imverica',
    published: 'Publicado',
    empty: 'Las primeras publicaciones llegarán pronto.',
    newer: '← Más recientes', older: 'Anteriores →',
    allPosts: 'Todas las publicaciones',
    cityPage: 'Preparación de documentos de inmigración en {city}',
    ctaText: 'Imverica prepara los documentos que usted elige, bajo su dirección, para clientes en toda California, de forma remota.',
    ctaBtn: 'Iniciar una solicitud',
    pricing: 'Precios',
    notice: {
      immigration: 'Información general, no asesoría legal. Imverica Legal Solutions no es un bufete de abogados y no elige formularios por usted: usted decide qué presentar y nosotros preparamos los documentos bajo su dirección como consultor de inmigración registrado en California (Bus. & Prof. Code §§22440-22448). Verifique siempre la versión vigente y la tarifa en las instrucciones oficiales de USCIS.',
      lda: 'Información general, no asesoría legal. Imverica Legal Solutions no es un bufete de abogados. Como Asistente de Documentos Legales registrado (LDA Reg. No. 2026-010, Sacramento County) preparamos documentos judiciales bajo su dirección y según sus decisiones (Bus. & Prof. Code §§6400-6415). Consulte siempre las instrucciones oficiales de California Courts y las reglas locales de su corte.'
    }
  }
};

const DATE_LOCALE = { en: 'en-US', ru: 'ru-RU', uk: 'uk-UA', es: 'es-MX' };
const HTML_LANG = { en: 'en', ru: 'ru', uk: 'uk', es: 'es' };

module.exports = { COPY, DATE_LOCALE, HTML_LANG };
