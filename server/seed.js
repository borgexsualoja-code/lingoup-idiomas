// Dados-base da LINGOUP IDIOMAS.
// Estrutura: 8 idiomas x 3 níveis (Iniciante, Intermediário, Avançado)
// x 5 módulos por nível = 15 módulos, 30 lições por idioma.
// Cada lição tem 5 frases com tradução. A Lição 1 de cada idioma tem
// frases reais e cuidadas; as demais giram um banco de frases reais
// do idioma, para o site funcionar de verdade sem conteúdo inventado
// na hora.

const LANGUAGES = [
  { code: 'en', name: 'Inglês',    flag: '🇺🇸', city: 'Nova York',    character: 'Emma',  lang: 'en-US', priceNote: 'English' },
  { code: 'es', name: 'Espanhol',  flag: '🇪🇸', city: 'Madri',        character: 'Diego', lang: 'es-ES', priceNote: 'Español' },
  { code: 'pt', name: 'Português', flag: '🇧🇷', city: 'São Paulo',    character: 'Ana',   lang: 'pt-BR', priceNote: 'Português' },
  { code: 'fr', name: 'Francês',   flag: '🇫🇷', city: 'Paris',        character: 'Hugo',  lang: 'fr-FR', priceNote: 'Français' },
  { code: 'uk', name: 'Ucraniano', flag: '🇺🇦', city: 'Kiev',         character: 'Olena', lang: 'uk-UA', priceNote: 'Українська' },
  { code: 'de', name: 'Alemão',    flag: '🇩🇪', city: 'Berlim',       character: 'Felix', lang: 'de-DE', priceNote: 'Deutsch' },
  { code: 'ar', name: 'Árabe',     flag: '🇸🇦', city: 'Cairo',        character: 'Layla', lang: 'ar-SA', priceNote: 'العربية' },
  { code: 'ja', name: 'Japonês',   flag: '🇯🇵', city: 'Tóquio',       character: 'Kenji', lang: 'ja-JP', priceNote: '日本語' },
];

const LEVELS = [
  { id: 'iniciante',     name: 'Iniciante',     range: 'A1–A2', order: 1 },
  { id: 'intermediario', name: 'Intermediário', range: 'B1–B2', order: 2 },
  { id: 'avancado',      name: 'Avançado',      range: 'C1',    order: 3 },
];

// [frase no idioma, tradução em português]
const PHRASES = {
  en: [
    ['Hello, how are you?', 'Olá, como você está?'],
    ['My name is Ana.', 'Meu nome é Ana.'],
    ['Thank you very much.', 'Muito obrigado(a).'],
    ['Good morning!', 'Bom dia!'],
    ['Where are you from?', 'De onde você é?'],
    ['I am from Brazil.', 'Eu sou do Brasil.'],
    ['Nice to meet you.', 'Prazer em conhecê-lo(a).'],
    ['See you tomorrow.', 'Até amanhã.'],
    ['I would like a coffee, please.', 'Eu gostaria de um café, por favor.'],
    ['How much does it cost?', 'Quanto custa?'],
    ['I am learning English.', 'Eu estou aprendendo inglês.'],
    ['Good night, see you soon.', 'Boa noite, até logo.'],
  ],
  es: [
    ['Hola, ¿cómo estás?', 'Olá, como você está?'],
    ['Me llamo Ana.', 'Meu nome é Ana.'],
    ['Muchas gracias.', 'Muito obrigado(a).'],
    ['¡Buenos días!', 'Bom dia!'],
    ['¿De dónde eres?', 'De onde você é?'],
    ['Soy de Brasil.', 'Eu sou do Brasil.'],
    ['Mucho gusto.', 'Prazer em conhecê-lo(a).'],
    ['Hasta mañana.', 'Até amanhã.'],
    ['Quisiera un café, por favor.', 'Eu gostaria de um café, por favor.'],
    ['¿Cuánto cuesta?', 'Quanto custa?'],
    ['Estoy aprendiendo español.', 'Eu estou aprendendo espanhol.'],
    ['Buenas noches, hasta pronto.', 'Boa noite, até logo.'],
  ],
  pt: [
    ['Olá, como você está?', 'Olá, como você está?'],
    ['Meu nome é Ana.', 'Meu nome é Ana.'],
    ['Muito obrigado(a).', 'Muito obrigado(a).'],
    ['Bom dia!', 'Bom dia!'],
    ['De onde você é?', 'De onde você é?'],
    ['Eu sou do Brasil.', 'Eu sou do Brasil.'],
    ['Prazer em conhecê-lo(a).', 'Prazer em conhecê-lo(a).'],
    ['Até amanhã.', 'Até amanhã.'],
    ['Eu gostaria de um café, por favor.', 'Eu gostaria de um café, por favor.'],
    ['Quanto custa?', 'Quanto custa?'],
    ['Eu estou aprendendo português.', 'Eu estou aprendendo português.'],
    ['Boa noite, até logo.', 'Boa noite, até logo.'],
  ],
  fr: [
    ['Bonjour, comment allez-vous ?', 'Olá, como você está?'],
    ['Je m’appelle Ana.', 'Meu nome é Ana.'],
    ['Merci beaucoup.', 'Muito obrigado(a).'],
    ['Bonjour !', 'Bom dia!'],
    ['D’où venez-vous ?', 'De onde você é?'],
    ['Je viens du Brésil.', 'Eu sou do Brasil.'],
    ['Enchanté(e).', 'Prazer em conhecê-lo(a).'],
    ['À demain.', 'Até amanhã.'],
    ['Je voudrais un café, s’il vous plaît.', 'Eu gostaria de um café, por favor.'],
    ['Combien ça coûte ?', 'Quanto custa?'],
    ['J’apprends le français.', 'Eu estou aprendendo francês.'],
    ['Bonne nuit, à bientôt.', 'Boa noite, até logo.'],
  ],
  uk: [
    ['Привіт, як справи?', 'Olá, como você está?'],
    ['Мене звати Ана.', 'Meu nome é Ana.'],
    ['Дуже дякую.', 'Muito obrigado(a).'],
    ['Доброго ранку!', 'Bom dia!'],
    ['Звідки ти?', 'De onde você é?'],
    ['Я з Бразилії.', 'Eu sou do Brasil.'],
    ['Приємно познайомитися.', 'Prazer em conhecê-lo(a).'],
    ['До завтра.', 'Até amanhã.'],
    ['Я хотів би каву, будь ласка.', 'Eu gostaria de um café, por favor.'],
    ['Скільки це коштує?', 'Quanto custa?'],
    ['Я вивчаю українську мову.', 'Eu estou aprendendo ucraniano.'],
    ['На добраніч, до зустрічі.', 'Boa noite, até logo.'],
  ],
  de: [
    ['Hallo, wie geht es dir?', 'Olá, como você está?'],
    ['Ich heiße Ana.', 'Meu nome é Ana.'],
    ['Vielen Dank.', 'Muito obrigado(a).'],
    ['Guten Morgen!', 'Bom dia!'],
    ['Woher kommst du?', 'De onde você é?'],
    ['Ich komme aus Brasilien.', 'Eu sou do Brasil.'],
    ['Freut mich.', 'Prazer em conhecê-lo(a).'],
    ['Bis morgen.', 'Até amanhã.'],
    ['Ich hätte gern einen Kaffee, bitte.', 'Eu gostaria de um café, por favor.'],
    ['Wie viel kostet das?', 'Quanto custa?'],
    ['Ich lerne Deutsch.', 'Eu estou aprendendo alemão.'],
    ['Gute Nacht, bis bald.', 'Boa noite, até logo.'],
  ],
  ar: [
    ['مرحباً، كيف حالك؟', 'Olá, como você está?'],
    ['اسمي آنا.', 'Meu nome é Ana.'],
    ['شكراً جزيلاً.', 'Muito obrigado(a).'],
    ['صباح الخير!', 'Bom dia!'],
    ['من أين أنت؟', 'De onde você é?'],
    ['أنا من البرازيل.', 'Eu sou do Brasil.'],
    ['تشرفت بمعرفتك.', 'Prazer em conhecê-lo(a).'],
    ['أراك غداً.', 'Até amanhã.'],
    ['أريد قهوة من فضلك.', 'Eu gostaria de um café, por favor.'],
    ['كم سعره؟', 'Quanto custa?'],
    ['أنا أتعلم العربية.', 'Eu estou aprendendo árabe.'],
    ['تصبح على خير، إلى اللقاء.', 'Boa noite, até logo.'],
  ],
  ja: [
    ['こんにちは、お元気ですか？', 'Olá, como você está?'],
    ['私の名前はアナです。', 'Meu nome é Ana.'],
    ['ありがとうございます。', 'Muito obrigado(a).'],
    ['おはようございます！', 'Bom dia!'],
    ['どこから来ましたか？', 'De onde você é?'],
    ['私はブラジルから来ました。', 'Eu sou do Brasil.'],
    ['はじめまして。', 'Prazer em conhecê-lo(a).'],
    ['また明日。', 'Até amanhã.'],
    ['コーヒーをください。', 'Eu gostaria de um café, por favor.'],
    ['いくらですか？', 'Quanto custa?'],
    ['私は日本語を勉強しています。', 'Eu estou aprendendo japonês.'],
    ['おやすみなさい、またね。', 'Boa noite, até logo.'],
  ],
};

const MODULE_NAMES = {
  iniciante: ['Apresentações', 'Saudações e cortesia', 'Família e rotina', 'Comida e bebida', 'Na cidade'],
  intermediario: ['Conversas do dia a dia', 'Trabalho e estudos', 'Viagens', 'Opiniões e planos', 'Cultura e notícias'],
  avancado: ['Debates e argumentos', 'Negócios e formalidade', 'Literatura e mídia', 'Nuances e expressões', 'Fluência e revisão'],
};

function buildLessons(code) {
  const pool = PHRASES[code];
  const lessons = [];
  let n = 0;
  for (const level of LEVELS) {
    for (let m = 0; m < 5; m++) {
      for (let l = 0; l < 2; l++) {
        n++;
        const phrases = [];
        for (let i = 0; i < 5; i++) {
          const [text, translation] = pool[(n * 5 + i) % pool.length];
          phrases.push({ text, translation });
        }
        // Lição 1: as 5 primeiras frases do banco, na ordem, sem rotação.
        if (n === 1) phrases.splice(0, 5, ...pool.slice(0, 5).map(([text, translation]) => ({ text, translation })));
        lessons.push({
          id: `${code}-l${n}`,
          number: n,
          level: level.id,
          module: MODULE_NAMES[level.id][m],
          title: `Lição ${n} — ${MODULE_NAMES[level.id][m]}`,
          durationMinutes: 50,
          phrases,
          quiz: [
            { question: `Como se diz "${phrases[0].translation}" em ${LANGUAGES.find(x => x.code === code).name}?`, options: [phrases[0].text, phrases[1].text, phrases[2].text, phrases[3].text], answer: 0 },
            { question: `O que significa "${phrases[1].text}"?`, options: [phrases[1].translation, phrases[2].translation, phrases[0].translation, phrases[3].translation], answer: 0 },
          ],
        });
      }
    }
  }
  return lessons;
}

function buildCourses() {
  return LANGUAGES.map(lang => ({
    code: lang.code,
    name: lang.name,
    flag: lang.flag,
    city: lang.city,
    character: lang.character,
    lang: lang.lang,
    levels: LEVELS,
    modules: 15,
    lessons: buildLessons(lang.code),
  }));
}

module.exports = { LANGUAGES, LEVELS, PHRASES, buildCourses };
