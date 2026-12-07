// Dados-base da LINGOUP IDIOMAS.
// Estrutura: 10 cursos (8 idiomas para adultos + 2 Kids, 9 a 10 anos)
// x 3 níveis (Iniciante, Intermediário, Avançado)
// x 5 módulos por nível = 15 módulos, 30 lições por idioma.
// Cada uma das 30 lições tem 12 frases com tradução, quiz com 4
// perguntas e um mini-diálogo do módulo. O Avançado mantém o exercício
// de digitação no quiz. A Lição 1 de cada idioma tem frases reais e
// cuidadas; as demais giram um banco de frases reais do idioma, para o
// site funcionar de verdade sem conteúdo inventado na hora.

const LANGUAGES = [
  { code: 'en', name: 'Inglês',    flag: '🇺🇸', city: 'Nova York',    character: 'Emma',  characterGender: 'female', lang: 'en-US', priceNote: 'English' },
  { code: 'es', name: 'Espanhol',  flag: '🇪🇸', city: 'Madri',        character: 'Diego', characterGender: 'male',   lang: 'es-ES', priceNote: 'Español' },
  { code: 'pt', name: 'Português', flag: '🇧🇷', city: 'São Paulo',    character: 'Ana',   characterGender: 'female', lang: 'pt-BR', priceNote: 'Português' },
  { code: 'fr', name: 'Francês',   flag: '🇫🇷', city: 'Paris',        character: 'Hugo',  characterGender: 'male',   lang: 'fr-FR', priceNote: 'Français' },
  { code: 'uk', name: 'Ucraniano', flag: '🇺🇦', city: 'Kiev',         character: 'Olena', characterGender: 'female', lang: 'uk-UA', priceNote: 'Українська' },
  { code: 'de', name: 'Alemão',    flag: '🇩🇪', city: 'Berlim',       character: 'Felix', characterGender: 'male',   lang: 'de-DE', priceNote: 'Deutsch' },
  { code: 'ar', name: 'Árabe',     flag: '🇸🇦', city: 'Cairo',        character: 'Layla', characterGender: 'female', lang: 'ar-SA', priceNote: 'العربية' },
  { code: 'ja', name: 'Japonês',   flag: '🇯🇵', city: 'Tóquio',       character: 'Kenji', characterGender: 'male',   lang: 'ja-JP', priceNote: '日本語' },
  { code: 'enk', name: 'Inglês Kids', flag: '🇺🇸', city: 'Nova York',    character: 'Lili',  characterGender: 'female', lang: 'en-US', priceNote: 'English Kids', kids: true, ageRange: '9 a 10 anos' },
  { code: 'esk', name: 'Espanhol Kids', flag: '🇪🇸', city: 'Madri',       character: 'Max',   characterGender: 'male',   lang: 'es-ES', priceNote: 'Español Kids', kids: true, ageRange: '9 a 10 anos' },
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
  enk: [
    ['Hello! How are you?', 'Olá! Como você está?'],
    ['I am happy today!', 'Eu estou feliz hoje!'],
    ['My favorite color is blue.', 'Minha cor favorita é azul.'],
    ['I have a dog.', 'Eu tenho um cachorro.'],
    ['The cat is white.', 'O gato é branco.'],
    ['This is my family.', 'Esta é a minha família.'],
    ['I go to school every day.', 'Eu vou à escola todos os dias.'],
    ['I like to play with my ball.', 'Eu gosto de brincar com a minha bola.'],
    ['I love ice cream!', 'Eu amo sorvete!'],
    ['One, two, three, four, five!', 'Um, dois, três, quatro, cinco!'],
    ['Thank you very much!', 'Muito obrigado(a)!'],
    ['Good night! See you tomorrow!', 'Boa noite! Até amanhã!'],
  ],
  esk: [
    ['¡Hola! ¿Cómo estás?', 'Olá! Como você está?'],
    ['Estoy muy feliz hoy.', 'Eu estou muito feliz hoje.'],
    ['Mi color favorito es el azul.', 'Minha cor favorita é azul.'],
    ['Tengo un perro.', 'Eu tenho um cachorro.'],
    ['El gato es blanco.', 'O gato é branco.'],
    ['Esta es mi familia.', 'Esta é a minha família.'],
    ['Voy a la escuela todos los días.', 'Eu vou à escola todos os dias.'],
    ['Me gusta jugar con mi pelota.', 'Eu gosto de brincar com a minha bola.'],
    ['¡Me encanta el helado!', 'Eu amo sorvete!'],
    ['¡Uno, dos, tres, cuatro, cinco!', 'Um, dois, três, quatro, cinco!'],
    ['¡Muchas gracias!', 'Muito obrigado(a)!'],
    ['¡Buenas noches! ¡Hasta mañana!', 'Boa noite! Até amanhã!'],
  ],
};


// ---------- Como se pronuncia ----------
// Guia de pronúncia das 12 frases do banco, escrito para quem fala
// português — só para os idiomas mais difíceis (alemão, ucraniano,
// japonês, árabe e francês). Nos idiomas em outro alfabeto (ucraniano,
// japonês, árabe), vem primeiro a transliteração (como a frase se
// escreve com letras latinas) e depois o "lê-se", a aproximação do som.
// Inglês, espanhol e português não precisam: a leitura já é próxima
// da escrita para um brasileiro. Os cursos Kids (enk/esk) TÊM guia,
// bem simples, porque a criança aprende ouvindo e repetindo o som.
const PRONUNCIATION = {
  fr: [
    'bon-júr, com-mã ta-lê vú',
    "je ma-pél ána",
    'mér-si bô-cú',
    'bon-júr',
    'du ve-nê vú',
    'je vi-ã du brê-zíl',
    'ãn-chan-tê',
    'a de-mã',
    "je vu-drê ã ca-fê, síl vu plê",
    'com-bi-ã sa cút',
    'ja-prã le frãn-sê',
    'bón nuí, a bi-ãn-tô',
  ],
  uk: [
    'Pryvit, yak spravy? (lê-se: prí-vit, iák sprá-vi)',
    'Mene zvaty Ana. (lê-se: mê-ne zvá-ti ána)',
    'Duzhe dyakuyu. (lê-se: dú-je di-a-kú-iu)',
    'Dobroho ranku! (lê-se: dô-bro-rô rán-ku)',
    'Zvidky ty? (lê-se: zvíd-ki ti)',
    'Ya z Brazyliyi. (lê-se: iá z bra-zí-lii)',
    'Pryyemno poznayomytysya. (lê-se: pri-iêm-no poz-na-iô-mi-ti-sia)',
    'Do zavtra. (lê-se: do záv-tra)',
    'Ya khotiv by kavu, bud laska. (lê-se: iá ro-tív bi ká-vu, bud lás-ka)',
    'Skilky tse koshtuye? (lê-se: skíl-ki tsê kosh-tú-ie)',
    'Ya vyvchayu ukrayinsku movu. (lê-se: iá viv-tchá-iu u-kra-ín-sku mô-vu)',
    'Na dobranich, do zustrichi. (lê-se: na do-brá-nitch, do zús-trit-chi)',
  ],
  de: [
    'rálô, vi guêt es dir?',
    'irr rái-se ána',
    'fílen dank',
    'gúten mórguen',
    'vô-rér komst du?',
    'irr kôme aus bra-zílien',
    'fróit mir',
    'bis mórguen',
    'irr réte guérn áinen kafê, bíte',
    'vi fil kóstet das?',
    'irr lérne dóitch',
    'gúte narrt, bis balt',
  ],
  ar: [
    "Marhaban, kaifa haluk? (lê-se: mar-rá-bam, kêifa rá-luk)",
    'Ismi Ana. (lê-se: ís-mi ána)',
    'Shukran jazeelan. (lê-se: chuc-rán dja-zí-lam)',
    'Sabah al-khair! (lê-se: sa-bá al-ráir)',
    'Min ayna anta? (lê-se: min ái-na ân-ta)',
    'Ana min al-Brazil. (lê-se: ána min al-bra-zíl)',
    "Tasharraftu bima'rifatik. (lê-se: ta-char-ráf-tu bi-ma-ri-fá-tik)",
    'Araka ghadan. (lê-se: a-rá-ka rá-dam)',
    'Uridu qahwa min fadlik. (lê-se: u-rí-du cá-rua min fád-lik)',
    "Kam si'ruh? (lê-se: kam si-rú)",
    "Ana ata'allamu al-'arabiyya. (lê-se: ána a-ta-á-la-mu al-a-ra-bí-ia)",
    "Tusbihu 'ala khair, ila al-liqa. (lê-se: tus-bí-ru ála rair, íla al-li-cá)",
  ],
  ja: [
    'Konnichiwa, ogenki desu ka? (lê-se: con-níti-uá, ô-guên-ki dês ká)',
    'Watashi no namae wa Ana desu. (lê-se: uá-tá-chi nô na-máe uá ána dês)',
    'Arigatou gozaimasu. (lê-se: a-ri-gá-tô go-zái-más)',
    'Ohayou gozaimasu! (lê-se: ô-rái-ô go-zái-más)',
    'Doko kara kimashita ka? (lê-se: dô-ko ká-ra ki-má-chi-tá ká)',
    'Watashi wa Burajiru kara kimashita. (lê-se: uá-tá-chi uá bu-rá-jí-ru ká-ra ki-má-chi-tá)',
    'Hajimemashite. (lê-se: rá-dji-mê-má-chi-tê)',
    'Mata ashita. (lê-se: má-tá a-chi-tá)',
    'Koohii o kudasai. (lê-se: kô-ríi ô ku-dá-sái)',
    'Ikura desu ka? (lê-se: i-kú-ra dês ká)',
    'Watashi wa Nihongo o benkyou shiteimasu. (lê-se: uá-tá-chi uá ni-rôn-gô ô bên-kiô chi-têi-más)',
    'Oyasuminasai, mata ne. (lê-se: ô-iá-su-mi-ná-sái, má-tá nê)',
  ],
  enk: [
    'rélou! ráu ár iu?',
    'ái ém répi tu-dêi',
    'mái fêi-vo-rit cô-lor íz blú',
    'ái rév a dóg',
    'dê két íz uáit',
    'dís íz mái fê-mi-li',
    'ái gôu tu scúl év-ri dêi',
    'ái láik tu plêi uíf mái ból',
    'ái lóv áis crím',
    'uân, tu, trrí, fór, fáiv',
    'tchênk iu véri mâtch',
    'gud náit! sí iu tu-mó-rou',
  ],
  esk: [
    'óla! cô-mo ês-tás?',
    'ês-tói múi fê-líz ói',
    'mi cô-lór fa-vo-rí-to ês êl a-zúl',
    'tén-go un pé-rro',
    'êl gá-to ês blán-co',
    'ês-ta ês mi fa-mí-lia',
    'bói a la ês-cuê-la tô-dos los dí-as',
    'mê gús-ta ju-gár con mi pê-ló-ta',
    'mê ên-cán-ta êl ê-lá-do',
    'ú-no, dós, trêis, cuá-tro, sín-co',
    'mú-tchas grá-cias',
    'buê-nas nô-tches! ás-ta ma-nhá-na',
  ],
};

// ---------- Iniciante ampliado ----------
// 8 frases novas por idioma, somadas às 12 do banco original: o
// Iniciante passa a ter 20 frases por idioma e cada lição 1–10 traz
// 12 frases, quiz com 4 perguntas e um mini-diálogo do módulo.
const BEGINNER_EXTRA = {
  en: [
    ["One, two, three.", "Um, dois, três."],
    ["What time is it?", "Que horas são?"],
    ["This is my family.", "Esta é a minha família."],
    ["I like bread and cheese.", "Eu gosto de pão e queijo."],
    ["Where is the station?", "Onde fica a estação?"],
    ["It is sunny today.", "Hoje está ensolarado."],
    ["I live in São Paulo.", "Eu moro em São Paulo."],
    ["Excuse me, please.", "Com licença, por favor."]
  ],
  es: [
    ["Uno, dos, tres.", "Um, dois, três."],
    ["¿Qué hora es?", "Que horas são?"],
    ["Esta es mi familia.", "Esta é a minha família."],
    ["Me gusta el pan y el queso.", "Eu gosto de pão e queijo."],
    ["¿Dónde está la estación?", "Onde fica a estação?"],
    ["Hoy hace sol.", "Hoje está ensolarado."],
    ["Vivo en São Paulo.", "Eu moro em São Paulo."],
    ["Disculpe, por favor.", "Com licença, por favor."]
  ],
  pt: [
    ["Um, dois, três.", "Um, dois, três."],
    ["Que horas são?", "Que horas são?"],
    ["Esta é a minha família.", "Esta é a minha família."],
    ["Eu gosto de pão e queijo.", "Eu gosto de pão e queijo."],
    ["Onde fica a estação?", "Onde fica a estação?"],
    ["Hoje está ensolarado.", "Hoje está ensolarado."],
    ["Eu moro em São Paulo.", "Eu moro em São Paulo."],
    ["Com licença, por favor.", "Com licença, por favor."]
  ],
  fr: [
    ["Un, deux, trois.", "Um, dois, três."],
    ["Quelle heure est-il ?", "Que horas são?"],
    ["Voici ma famille.", "Esta é a minha família."],
    ["J’aime le pain et le fromage.", "Eu gosto de pão e queijo."],
    ["Où est la gare ?", "Onde fica a estação?"],
    ["Il fait beau aujourd’hui.", "Hoje está ensolarado."],
    ["J’habite à São Paulo.", "Eu moro em São Paulo."],
    ["Excusez-moi, s’il vous plaît.", "Com licença, por favor."]
  ],
  uk: [
    ["Один, два, три.", "Um, dois, três."],
    ["Котра година?", "Que horas são?"],
    ["Це моя родина.", "Esta é a minha família."],
    ["Я люблю хліб і сир.", "Eu gosto de pão e queijo."],
    ["Де знаходиться вокзал?", "Onde fica a estação?"],
    ["Сьогодні сонячно.", "Hoje está ensolarado."],
    ["Я живу в Сан-Паулу.", "Eu moro em São Paulo."],
    ["Вибачте, будь ласка.", "Com licença, por favor."]
  ],
  de: [
    ["Eins, zwei, drei.", "Um, dois, três."],
    ["Wie spät ist es?", "Que horas são?"],
    ["Das ist meine Familie.", "Esta é a minha família."],
    ["Ich mag Brot und Käse.", "Eu gosto de pão e queijo."],
    ["Wo ist der Bahnhof?", "Onde fica a estação?"],
    ["Heute ist es sonnig.", "Hoje está ensolarado."],
    ["Ich wohne in São Paulo.", "Eu moro em São Paulo."],
    ["Entschuldigung, bitte.", "Com licença, por favor."]
  ],
  ar: [
    ["واحد، اثنان، ثلاثة.", "Um, dois, três."],
    ["كم الساعة؟", "Que horas são?"],
    ["هذه عائلتي.", "Esta é a minha família."],
    ["أحب الخبز والجبن.", "Eu gosto de pão e queijo."],
    ["أين المحطة؟", "Onde fica a estação?"],
    ["اليوم مشمس.", "Hoje está ensolarado."],
    ["أنا أعيش في ساو باولو.", "Eu moro em São Paulo."],
    ["عذراً، من فضلك.", "Com licença, por favor."]
  ],
  ja: [
    ["いち、に、さん。", "Um, dois, três."],
    ["今何時ですか？", "Que horas são?"],
    ["これは私の家族です。", "Esta é a minha família."],
    ["パンとチーズが好きです。", "Eu gosto de pão e queijo."],
    ["駅はどこですか？", "Onde fica a estação?"],
    ["今日は晴れです。", "Hoje está ensolarado."],
    ["私はサンパウロに住んでいます。", "Eu moro em São Paulo."],
    ["すみません。", "Com licença, por favor."]
  ],
  enk: [
    ["The sun is yellow.", "O sol é amarelo."],
    ["My teddy bear is brown.", "Meu ursinho de pelúcia é marrom."],
    ["I have two brothers.", "Eu tenho dois irmãos."],
    ["My teacher is very nice.", "Minha professora é muito legal."],
    ["I eat an apple for lunch.", "Eu como uma maçã no almoço."],
    ["The bird sings in the morning.", "O passarinho canta de manhã."],
    ["I can count to ten!", "Eu sei contar até dez!"],
    ["Let’s play together!", "Vamos brincar juntos!"]
  ],
  esk: [
    ["El sol es amarillo.", "O sol é amarelo."],
    ["Mi osito de peluche es marrón.", "Meu ursinho de pelúcia é marrom."],
    ["Tengo dos hermanos.", "Eu tenho dois irmãos."],
    ["Mi maestra es muy simpática.", "Minha professora é muito legal."],
    ["Como una manzana en el almuerzo.", "Eu como uma maçã no almoço."],
    ["El pajarito canta por la mañana.", "O passarinho canta de manhã."],
    ["¡Sé contar hasta diez!", "Eu sei contar até dez!"],
    ["¡Vamos a jugar juntos!", "Vamos brincar juntos!"]
  ]

};

// Pronúncia das 8 frases novas, no mesmo formato do guia existente
// (só para os idiomas mais difíceis: francês, ucraniano, alemão, árabe
// e japonês). Índices alinhados com BEGINNER_EXTRA.
const PRONUNCIATION_EXTRA = {
  fr: ["ãn, dêu, truá", "kél êr ê-tíl", "vuá-si ma fa-mí-i", "jém le pãn ê le fro-máje", "u ê la gár", "íl fê bô ô-jur-duí", "ja-bít a sã pá-u-lu", "éks-ku-zê muá, síl vu plê"],
  uk: ["Odyn, dva, try. (lê-se: ô-dín, dvá, trí)", "Kotra hodyna? (lê-se: kô-tra rô-dí-na)", "Tse moya rodyna. (lê-se: tsê mô-ia ro-dí-na)", "Ya lyublyu khlib i syr. (lê-se: iá liu-bliú rlíb i sír)", "De znakhodytsya vokzal? (lê-se: dê zna-rô-dí-tsia vok-zál)", "Sohodni sonyachno. (lê-se: sô-rô-dni so-niátch-no)", "Ya zhyvu v San-Paulu. (lê-se: iá jí-vu v san-páu-lu)", "Vybachte, bud laska. (lê-se: vi-bá-tch-te, bud lás-ka)"],
  de: ["áins, tsvái, drái", "vi chpêt ist es?", "das ist máine fa-mí-lie", "irr mág brôt unt kê-ze", "vô ist dér bán-rôf?", "róite ist es zônir", "irr vô-ne in sã pá-u-lu", "ent-chúl-di-gung, bíte"],
  ar: ["Wahid, ithnan, thalatha. (lê-se: uá-rid, if-nám, ta-lá-ta)", "Kam as-sa'a? (lê-se: kam as-sá-a)", "Hadhihi 'a'ilati. (lê-se: rá-dji-ri a-i-lá-ti)", "Uhibbu al-khubz wa al-jubn. (lê-se: u-ríb-bu al-rúbs ua al-djúbn)", "Ayna al-mahatta? (lê-se: ái-na al-ma-rát-ta)", "Al-yawm mushmis. (lê-se: al-iáum much-mís)", "Ana a'ishu fi Sao Paulo. (lê-se: ána a-í-chu fi sã páu-lu)", "'Udhran, min fadlik. (lê-se: ud-rán, min fád-lik)"],
  ja: ["Ichi, ni, san. (lê-se: í-ti, ni, san)", "Ima nanji desu ka? (lê-se: í-ma nán-dji dês ká)", "Kore wa watashi no kazoku desu. (lê-se: kô-rê uá uá-tá-chi nô ka-zô-ku dês)", "Pan to chiizu ga suki desu. (lê-se: pán tô tchíi-zu gá sú-ki dês)", "Eki wa doko desu ka? (lê-se: ê-ki uá dô-ko dês ká)", "Kyou wa hare desu. (lê-se: kiô uá rá-rê dês)", "Watashi wa San Pauro ni sundeimasu. (lê-se: uá-tá-chi uá san páu-ro ni sun-dêi-más)", "Sumimasen. (lê-se: su-mi-má-sên)"],
  enk: ["dê sân íz iê-lou", "mái té-di bér íz bráun", "ái rév tu bró-ders", "mái tí-tcher íz véri náis", "ái ít an é-pol for lântch", "dê bêrd síngs in dê mór-ning", "ái kén cáunt tu tén", "léts plêi tu-gué-der"],
  esk: ["êl sól ês a-ma-rí-lho", "mi o-sí-to dê pê-lú-tche ês ma-rrón", "tén-go dós êr-má-nos", "mi ma-ês-tra ês múi sim-pá-ti-ca", "cô-mo ú-na man-sá-na ên êl al-muêr-so", "êl pa-ra-rí-to cán-ta por la ma-nhá-na", "sê con-tár ás-ta diêis", "bá-mos a ju-gár rún-tos"]
};

// Mini-diálogos do Iniciante: um por módulo (Apresentações, Saudações
// e cortesia, Família e rotina, Comida e bebida, Na cidade), com 4 falas
// (A/B) e tradução em português. O front ainda não exibe o diálogo;
// ele fica no dado da lição para a próxima atualização da tela.
const BEGINNER_DIALOGUES = {
  en: [
    [["A", "Hello, how are you?", "Olá, como você está?"], ["B", "I am fine, thank you. And you?", "Estou bem, obrigado(a). E você?"], ["A", "My name is Ana. Nice to meet you.", "Meu nome é Ana. Prazer em conhecê-lo(a)."], ["B", "Nice to meet you too. I am from Brazil.", "Prazer em conhecê-lo(a) também. Eu sou do Brasil."]],
    [["A", "Good morning! How are you today?", "Bom dia! Como você está hoje?"], ["B", "Good morning! I am very well, thank you.", "Bom dia! Estou muito bem, obrigado(a)."], ["A", "See you tomorrow?", "A gente se vê amanhã?"], ["B", "Yes, see you tomorrow. Good night!", "Sim, até amanhã. Boa noite!"]],
    [["A", "This is my family. We live in São Paulo.", "Esta é a minha família. Nós moramos em São Paulo."], ["B", "How many people are in your family?", "Quantas pessoas há na sua família?"], ["A", "Four people: my mother, my father, my sister and me.", "Quatro pessoas: minha mãe, meu pai, minha irmã e eu."], ["B", "Nice! I like your family.", "Que legal! Eu gosto da sua família."]],
    [["A", "I would like a coffee, please.", "Eu gostaria de um café, por favor."], ["B", "Of course. Do you want bread and cheese too?", "Claro. Você quer pão e queijo também?"], ["A", "Yes, please. How much does it cost?", "Sim, por favor. Quanto custa?"], ["B", "Five reais. Thank you very much!", "Cinco reais. Muito obrigado(a)!"]],
    [["A", "Excuse me, where is the station?", "Com licença, onde fica a estação?"], ["B", "The station is near here, on the right.", "A estação fica perto daqui, à direita."], ["A", "Thank you very much!", "Muito obrigado(a)!"], ["B", "You are welcome. Have a good day!", "Por nada. Tenha um bom dia!"]]
  ],
  es: [
    [["A", "Hola, ¿cómo estás?", "Olá, como você está?"], ["B", "Muy bien, gracias. ¿Y tú?", "Muito bem, obrigado(a). E você?"], ["A", "Me llamo Ana. Mucho gusto.", "Meu nome é Ana. Prazer em conhecê-lo(a)."], ["B", "Mucho gusto. Yo soy de Brasil.", "Prazer em conhecê-lo(a) também. Eu sou do Brasil."]],
    [["A", "¡Buenos días! ¿Cómo estás hoy?", "Bom dia! Como você está hoje?"], ["B", "¡Buenos días! Estoy muy bien, gracias.", "Bom dia! Estou muito bem, obrigado(a)."], ["A", "¿Nos vemos mañana?", "A gente se vê amanhã?"], ["B", "Sí, hasta mañana. ¡Buenas noches!", "Sim, até amanhã. Boa noite!"]],
    [["A", "Esta es mi familia. Vivimos en São Paulo.", "Esta é a minha família. Nós moramos em São Paulo."], ["B", "¿Cuántas personas hay en tu familia?", "Quantas pessoas há na sua família?"], ["A", "Cuatro personas: mi madre, mi padre, mi hermana y yo.", "Quatro pessoas: minha mãe, meu pai, minha irmã e eu."], ["B", "¡Qué bien! Me gusta tu familia.", "Que legal! Eu gosto da sua família."]],
    [["A", "Quisiera un café, por favor.", "Eu gostaria de um café, por favor."], ["B", "Claro. ¿Quieres pan y queso también?", "Claro. Você quer pão e queijo também?"], ["A", "Sí, por favor. ¿Cuánto cuesta?", "Sim, por favor. Quanto custa?"], ["B", "Cinco reales. ¡Muchas gracias!", "Cinco reais. Muito obrigado(a)!"]],
    [["A", "Disculpe, ¿dónde está la estación?", "Com licença, onde fica a estação?"], ["B", "La estación está cerca, a la derecha.", "A estação fica perto daqui, à direita."], ["A", "¡Muchas gracias!", "Muito obrigado(a)!"], ["B", "De nada. ¡Que tengas un buen día!", "Por nada. Tenha um bom dia!"]]
  ],
  pt: [
    [["A", "Olá, como você está?", "Olá, como você está?"], ["B", "Estou bem, obrigado(a). E você?", "Estou bem, obrigado(a). E você?"], ["A", "Meu nome é Ana. Prazer em conhecê-lo(a).", "Meu nome é Ana. Prazer em conhecê-lo(a)."], ["B", "Prazer em conhecê-lo(a) também. Eu sou do Brasil.", "Prazer em conhecê-lo(a) também. Eu sou do Brasil."]],
    [["A", "Bom dia! Como você está hoje?", "Bom dia! Como você está hoje?"], ["B", "Bom dia! Estou muito bem, obrigado(a).", "Bom dia! Estou muito bem, obrigado(a)."], ["A", "A gente se vê amanhã?", "A gente se vê amanhã?"], ["B", "Sim, até amanhã. Boa noite!", "Sim, até amanhã. Boa noite!"]],
    [["A", "Esta é a minha família. Nós moramos em São Paulo.", "Esta é a minha família. Nós moramos em São Paulo."], ["B", "Quantas pessoas há na sua família?", "Quantas pessoas há na sua família?"], ["A", "Quatro pessoas: minha mãe, meu pai, minha irmã e eu.", "Quatro pessoas: minha mãe, meu pai, minha irmã e eu."], ["B", "Que legal! Eu gosto da sua família.", "Que legal! Eu gosto da sua família."]],
    [["A", "Eu gostaria de um café, por favor.", "Eu gostaria de um café, por favor."], ["B", "Claro. Você quer pão e queijo também?", "Claro. Você quer pão e queijo também?"], ["A", "Sim, por favor. Quanto custa?", "Sim, por favor. Quanto custa?"], ["B", "Cinco reais. Muito obrigado(a)!", "Cinco reais. Muito obrigado(a)!"]],
    [["A", "Com licença, onde fica a estação?", "Com licença, onde fica a estação?"], ["B", "A estação fica perto daqui, à direita.", "A estação fica perto daqui, à direita."], ["A", "Muito obrigado(a)!", "Muito obrigado(a)!"], ["B", "Por nada. Tenha um bom dia!", "Por nada. Tenha um bom dia!"]]
  ],
  fr: [
    [["A", "Bonjour, comment allez-vous ?", "Olá, como você está?"], ["B", "Je vais bien, merci. Et vous ?", "Estou bem, obrigado(a). E você?"], ["A", "Je m’appelle Ana. Enchanté(e).", "Meu nome é Ana. Prazer em conhecê-lo(a)."], ["B", "Enchanté(e). Je viens du Brésil.", "Prazer em conhecê-lo(a) também. Eu sou do Brasil."]],
    [["A", "Bonjour ! Comment allez-vous aujourd’hui ?", "Bom dia! Como você está hoje?"], ["B", "Bonjour ! Je vais très bien, merci.", "Bom dia! Estou muito bem, obrigado(a)."], ["A", "On se voit demain ?", "A gente se vê amanhã?"], ["B", "Oui, à demain. Bonne nuit !", "Sim, até amanhã. Boa noite!"]],
    [["A", "Voici ma famille. Nous habitons à São Paulo.", "Esta é a minha família. Nós moramos em São Paulo."], ["B", "Combien de personnes y a-t-il dans votre famille ?", "Quantas pessoas há na sua família?"], ["A", "Quatre personnes : ma mère, mon père, ma sœur et moi.", "Quatro pessoas: minha mãe, meu pai, minha irmã e eu."], ["B", "C’est bien ! J’aime votre famille.", "Que legal! Eu gosto da sua família."]],
    [["A", "Je voudrais un café, s’il vous plaît.", "Eu gostaria de um café, por favor."], ["B", "Bien sûr. Voulez-vous du pain et du fromage aussi ?", "Claro. Você quer pão e queijo também?"], ["A", "Oui, s’il vous plaît. Combien ça coûte ?", "Sim, por favor. Quanto custa?"], ["B", "Cinq réaux. Merci beaucoup !", "Cinco reais. Muito obrigado(a)!"]],
    [["A", "Excusez-moi, où est la gare ?", "Com licença, onde fica a estação?"], ["B", "La gare est près d’ici, à droite.", "A estação fica perto daqui, à direita."], ["A", "Merci beaucoup !", "Muito obrigado(a)!"], ["B", "De rien. Bonne journée !", "Por nada. Tenha um bom dia!"]]
  ],
  uk: [
    [["A", "Привіт, як справи?", "Olá, como você está?"], ["B", "Добре, дякую. А в тебе?", "Estou bem, obrigado(a). E você?"], ["A", "Мене звати Ана. Приємно познайомитися.", "Meu nome é Ana. Prazer em conhecê-lo(a)."], ["B", "Мені теж приємно. Я з Бразилії.", "Prazer em conhecê-lo(a) também. Eu sou do Brasil."]],
    [["A", "Доброго ранку! Як ти сьогодні?", "Bom dia! Como você está hoje?"], ["B", "Доброго ранку! Я дуже добре, дякую.", "Bom dia! Estou muito bem, obrigado(a)."], ["A", "Побачимося завтра?", "A gente se vê amanhã?"], ["B", "Так, до завтра. На добраніч!", "Sim, até amanhã. Boa noite!"]],
    [["A", "Це моя родина. Ми живемо в Сан-Паулу.", "Esta é a minha família. Nós moramos em São Paulo."], ["B", "Скільки людей у твоїй родині?", "Quantas pessoas há na sua família?"], ["A", "Чотири людини: моя мама, мій тато, моя сестра і я.", "Quatro pessoas: minha mãe, meu pai, minha irmã e eu."], ["B", "Чудово! Мені подобається твоя родина.", "Que legal! Eu gosto da sua família."]],
    [["A", "Я хотів би каву, будь ласка.", "Eu gostaria de um café, por favor."], ["B", "Звичайно. Хочете хліб і сир також?", "Claro. Você quer pão e queijo também?"], ["A", "Так, будь ласка. Скільки це коштує?", "Sim, por favor. Quanto custa?"], ["B", "П’ять реалів. Дуже дякую!", "Cinco reais. Muito obrigado(a)!"]],
    [["A", "Вибачте, де знаходиться вокзал?", "Com licença, onde fica a estação?"], ["B", "Вокзал недалеко звідси, праворуч.", "A estação fica perto daqui, à direita."], ["A", "Дуже дякую!", "Muito obrigado(a)!"], ["B", "Будь ласка. Гарного дня!", "Por nada. Tenha um bom dia!"]]
  ],
  de: [
    [["A", "Hallo, wie geht es dir?", "Olá, como você está?"], ["B", "Mir geht es gut, danke. Und dir?", "Estou bem, obrigado(a). E você?"], ["A", "Ich heiße Ana. Freut mich.", "Meu nome é Ana. Prazer em conhecê-lo(a)."], ["B", "Freut mich auch. Ich komme aus Brasilien.", "Prazer em conhecê-lo(a) também. Eu sou do Brasil."]],
    [["A", "Guten Morgen! Wie geht es dir heute?", "Bom dia! Como você está hoje?"], ["B", "Guten Morgen! Mir geht es sehr gut, danke.", "Bom dia! Estou muito bem, obrigado(a)."], ["A", "Sehen wir uns morgen?", "A gente se vê amanhã?"], ["B", "Ja, bis morgen. Gute Nacht!", "Sim, até amanhã. Boa noite!"]],
    [["A", "Das ist meine Familie. Wir wohnen in São Paulo.", "Esta é a minha família. Nós moramos em São Paulo."], ["B", "Wie viele Personen sind in deiner Familie?", "Quantas pessoas há na sua família?"], ["A", "Vier Personen: meine Mutter, mein Vater, meine Schwester und ich.", "Quatro pessoas: minha mãe, meu pai, minha irmã e eu."], ["B", "Schön! Ich mag deine Familie.", "Que legal! Eu gosto da sua família."]],
    [["A", "Ich hätte gern einen Kaffee, bitte.", "Eu gostaria de um café, por favor."], ["B", "Natürlich. Möchtest du auch Brot und Käse?", "Claro. Você quer pão e queijo também?"], ["A", "Ja, bitte. Wie viel kostet das?", "Sim, por favor. Quanto custa?"], ["B", "Fünf Reais. Vielen Dank!", "Cinco reais. Muito obrigado(a)!"]],
    [["A", "Entschuldigung, wo ist der Bahnhof?", "Com licença, onde fica a estação?"], ["B", "Der Bahnhof ist hier in der Nähe, rechts.", "A estação fica perto daqui, à direita."], ["A", "Vielen Dank!", "Muito obrigado(a)!"], ["B", "Gern geschehen. Einen schönen Tag noch!", "Por nada. Tenha um bom dia!"]]
  ],
  ar: [
    [["A", "مرحباً، كيف حالك؟", "Olá, como você está?"], ["B", "بخير، شكراً. وأنت؟", "Estou bem, obrigado(a). E você?"], ["A", "اسمي آنا. تشرفت بمعرفتك.", "Meu nome é Ana. Prazer em conhecê-lo(a)."], ["B", "تشرفت بمعرفتك أيضاً. أنا من البرازيل.", "Prazer em conhecê-lo(a) também. Eu sou do Brasil."]],
    [["A", "صباح الخير! كيف حالك اليوم؟", "Bom dia! Como você está hoje?"], ["B", "صباح الخير! أنا بخير جداً، شكراً.", "Bom dia! Estou muito bem, obrigado(a)."], ["A", "أراك غداً؟", "A gente se vê amanhã?"], ["B", "نعم، أراك غداً. تصبح على خير!", "Sim, até amanhã. Boa noite!"]],
    [["A", "هذه عائلتي. نحن نعيش في ساو باولو.", "Esta é a minha família. Nós moramos em São Paulo."], ["B", "كم عدد أفراد عائلتك؟", "Quantas pessoas há na sua família?"], ["A", "أربعة أشخاص: أمي وأبي وأختي وأنا.", "Quatro pessoas: minha mãe, meu pai, minha irmã e eu."], ["B", "جميل! أحب عائلتك.", "Que legal! Eu gosto da sua família."]],
    [["A", "أريد قهوة من فضلك.", "Eu gostaria de um café, por favor."], ["B", "بالطبع. هل تريد خبزاً وجبناً أيضاً؟", "Claro. Você quer pão e queijo também?"], ["A", "نعم، من فضلك. كم سعره؟", "Sim, por favor. Quanto custa?"], ["B", "خمسة ريالات. شكراً جزيلاً!", "Cinco reais. Muito obrigado(a)!"]],
    [["A", "عذراً، أين المحطة؟", "Com licença, onde fica a estação?"], ["B", "المحطة قريبة من هنا، على اليمين.", "A estação fica perto daqui, à direita."], ["A", "شكراً جزيلاً!", "Muito obrigado(a)!"], ["B", "على الرحب والسعة. أتمنى لك يوماً سعيداً!", "Por nada. Tenha um bom dia!"]]
  ],
  ja: [
    [["A", "こんにちは、お元気ですか？", "Olá, como você está?"], ["B", "元気です、ありがとうございます。あなたは？", "Estou bem, obrigado(a). E você?"], ["A", "私の名前はアナです。はじめまして。", "Meu nome é Ana. Prazer em conhecê-lo(a)."], ["B", "はじめまして。私はブラジルから来ました。", "Prazer em conhecê-lo(a) também. Eu sou do Brasil."]],
    [["A", "おはようございます！今日はお元気ですか？", "Bom dia! Como você está hoje?"], ["B", "おはようございます！とても元気です、ありがとうございます。", "Bom dia! Estou muito bem, obrigado(a)."], ["A", "また明日会いましょうか？", "A gente se vê amanhã?"], ["B", "はい、また明日。おやすみなさい！", "Sim, até amanhã. Boa noite!"]],
    [["A", "これは私の家族です。私たちはサンパウロに住んでいます。", "Esta é a minha família. Nós moramos em São Paulo."], ["B", "ご家族は何人ですか？", "Quantas pessoas há na sua família?"], ["A", "四人です。母と父と妹と私です。", "Quatro pessoas: minha mãe, meu pai, minha irmã e eu."], ["B", "すばらしいですね！あなたの家族が好きです。", "Que legal! Eu gosto da sua família."]],
    [["A", "コーヒーをください。", "Eu gostaria de um café, por favor."], ["B", "はい。パンとチーズもいかがですか？", "Claro. Você quer pão e queijo também?"], ["A", "はい、お願いします。いくらですか？", "Sim, por favor. Quanto custa?"], ["B", "五レアルです。ありがとうございます！", "Cinco reais. Muito obrigado(a)!"]],
    [["A", "すみません、駅はどこですか？", "Com licença, onde fica a estação?"], ["B", "駅はこの近く、右側です。", "A estação fica perto daqui, à direita."], ["A", "ありがとうございます！", "Muito obrigado(a)!"], ["B", "どういたしまして。よい一日を！", "Por nada. Tenha um bom dia!"]]
  ],
  enk: [
    [["A", "Hello! My name is Lili. What is your name?", "Olá! Meu nome é Lili. Qual é o seu nome?"], ["B", "My name is ... . Nice to meet you!", "Meu nome é ... . Prazer em conhecer você!"], ["A", "Nice to meet you too! How old are you?", "Prazer em conhecer você também! Quantos anos você tem?"], ["B", "I am nine years old. I love English!", "Eu tenho nove anos. Eu amo inglês!"]],
    [["A", "What is your favorite color?", "Qual é a sua cor favorita?"], ["B", "My favorite color is blue. And yours?", "Minha cor favorita é azul. E a sua?"], ["A", "I like red! One, two, three red balloons!", "Eu gosto de vermelho! Um, dois, três balões vermelhos!"], ["B", "I see three balloons! Red, blue and yellow!", "Eu vejo três balões! Vermelho, azul e amarelo!"]],
    [["A", "This is my family. This is my mom and my dad.", "Esta é a minha família. Esta é a minha mãe e este é o meu pai."], ["B", "How many people are in your family?", "Quantas pessoas há na sua família?"], ["A", "Four people: my mom, my dad, my little brother and me.", "Quatro pessoas: minha mãe, meu pai, meu irmãozinho e eu."], ["B", "I love my family too!", "Eu também amo a minha família!"]],
    [["A", "What is your favorite toy?", "Qual é o seu brinquedo favorito?"], ["B", "My favorite toy is my teddy bear. His name is Teddy.", "Meu brinquedo favorito é o meu ursinho. O nome dele é Teddy."], ["A", "I like my ball. I play with my ball at school.", "Eu gosto da minha bola. Eu brinco com a minha bola na escola."], ["B", "Let’s play together at school tomorrow!", "Vamos brincar juntos na escola amanhã!"]],
    [["A", "Do you have a pet?", "Você tem um animal de estimação?"], ["B", "Yes! I have a dog. His name is Buddy.", "Sim! Eu tenho um cachorro. O nome dele é Buddy."], ["A", "I love dogs! Do you like ice cream?", "Eu amo cachorros! Você gosta de sorvete?"], ["B", "Yes! I love chocolate ice cream!", "Sim! Eu amo sorvete de chocolate!"]]
  ],
  esk: [
    [["A", "¡Hola! Me llamo Max. ¿Cómo te llamas?", "Olá! Meu nome é Max. Qual é o seu nome?"], ["B", "Me llamo ... . ¡Mucho gusto!", "Meu nome é ... . Prazer em conhecer você!"], ["A", "¡Mucho gusto! ¿Cuántos años tienes?", "Prazer em conhecer você também! Quantos anos você tem?"], ["B", "Tengo nueve años. ¡Me encanta el español!", "Eu tenho nove anos. Eu amo espanhol!"]],
    [["A", "¿Cuál es tu color favorito?", "Qual é a sua cor favorita?"], ["B", "Mi color favorito es el azul. ¿Y el tuyo?", "Minha cor favorita é azul. E a sua?"], ["A", "¡Me gusta el rojo! ¡Uno, dos, tres globos rojos!", "Eu gosto de vermelho! Um, dois, três balões vermelhos!"], ["B", "¡Veo tres globos! ¡Rojo, azul y amarillo!", "Eu vejo três balões! Vermelho, azul e amarelo!"]],
    [["A", "Esta es mi familia. Esta es mi mamá y mi papá.", "Esta é a minha família. Esta é a minha mãe e este é o meu pai."], ["B", "¿Cuántas personas hay en tu familia?", "Quantas pessoas há na sua família?"], ["A", "Cuatro personas: mi mamá, mi papá, mi hermanito y yo.", "Quatro pessoas: minha mãe, meu pai, meu irmãozinho e eu."], ["B", "¡Yo también quiero a mi familia!", "Eu também amo a minha família!"]],
    [["A", "¿Cuál es tu juguete favorito?", "Qual é o seu brinquedo favorito?"], ["B", "Mi juguete favorito es mi osito. Se llama Osito.", "Meu brinquedo favorito é o meu ursinho. O nome dele é Osito."], ["A", "Me gusta mi pelota. Juego con mi pelota en la escuela.", "Eu gosto da minha bola. Eu brinco com a minha bola na escola."], ["B", "¡Vamos a jugar juntos en la escuela mañana!", "Vamos brincar juntos na escola amanhã!"]],
    [["A", "¿Tienes una mascota?", "Você tem um animal de estimação?"], ["B", "¡Sí! Tengo un perro. Se llama Toby.", "Sim! Eu tenho um cachorro. O nome dele é Toby."], ["A", "¡Me encantan los perros! ¿Te gusta el helado?", "Eu amo cachorros! Você gosta de sorvete?"], ["B", "¡Sí! ¡Me encanta el helado de chocolate!", "Sim! Eu amo sorvete de chocolate!"]]
  ]
};

// ---------- Lição 1 — o gancho gratuito ----------
// A Lição 1 é grátis para todos e precisa fisgar: 12 frases para o
// aluno já se apresentar no idioma HOJE — dizer olá, o próprio nome,
// de onde é, que está aprendendo o idioma — e uma frase de carinho
// pelo idioma. O diálogo de estreia é a primeira conversa com o
// professor-personagem do curso (o aluno se apresenta a ele). A
// pronúncia segue o mesmo formato do guia existente (só fr/uk/de/ar/ja —
// e enk/esk, no guia simples dos Kids).
const LESSON1_PHRASES = {
  en: [
    ["Hello!", "Olá!"],
    ["My name is ...", "Meu nome é ..."],
    ["I am from Brazil.", "Eu sou do Brasil."],
    ["Nice to meet you!", "Prazer em conhecer você!"],
    ["How are you?", "Como você está?"],
    ["I am fine, thank you!", "Estou bem, obrigado(a)!"],
    ["I speak a little English.", "Eu falo um pouco de inglês."],
    ["I am learning English.", "Eu estou aprendendo inglês."],
    ["Thank you very much!", "Muito obrigado(a)!"],
    ["Please.", "Por favor."],
    ["I love learning English!", "Eu amo aprender inglês!"],
    ["See you soon!", "Até logo!"],
  ],
  es: [
    ["¡Hola!", "Olá!"],
    ["Me llamo ...", "Meu nome é ..."],
    ["Soy de Brasil.", "Eu sou do Brasil."],
    ["¡Mucho gusto!", "Prazer em conhecer você!"],
    ["¿Cómo estás?", "Como você está?"],
    ["Estoy muy bien, ¡gracias!", "Estou muito bem, obrigado(a)!"],
    ["Hablo un poco de español.", "Eu falo um pouco de espanhol."],
    ["Estoy aprendiendo español.", "Eu estou aprendendo espanhol."],
    ["¡Muchas gracias!", "Muito obrigado(a)!"],
    ["Por favor.", "Por favor."],
    ["¡Me encanta aprender español!", "Eu amo aprender espanhol!"],
    ["¡Hasta pronto!", "Até logo!"],
  ],
  pt: [
    ["Olá!", "Olá!"],
    ["Meu nome é ...", "Meu nome é ..."],
    ["Eu sou do Brasil.", "Eu sou do Brasil."],
    ["Prazer em conhecê-lo(a)!", "Prazer em conhecê-lo(a)!"],
    ["Como você está?", "Como você está?"],
    ["Estou muito bem, obrigado(a)!", "Estou muito bem, obrigado(a)!"],
    ["Eu falo um pouco de português.", "Eu falo um pouco de português."],
    ["Eu estou aprendendo português.", "Eu estou aprendendo português."],
    ["Muito obrigado(a)!", "Muito obrigado(a)!"],
    ["Por favor.", "Por favor."],
    ["Eu amo aprender português!", "Eu amo aprender português!"],
    ["Até logo!", "Até logo!"],
  ],
  fr: [
    ["Bonjour !", "Olá!"],
    ["Je m'appelle ...", "Meu nome é ..."],
    ["Je viens du Brésil.", "Eu sou do Brasil."],
    ["Enchanté(e) !", "Prazer em conhecer você!"],
    ["Comment allez-vous ?", "Como você está?"],
    ["Je vais très bien, merci !", "Estou muito bem, obrigado(a)!"],
    ["Je parle un peu français.", "Eu falo um pouco de francês."],
    ["J'apprends le français.", "Eu estou aprendendo francês."],
    ["Merci beaucoup !", "Muito obrigado(a)!"],
    ["S'il vous plaît.", "Por favor."],
    ["J'adore apprendre le français !", "Eu amo aprender francês!"],
    ["À bientôt !", "Até logo!"],
  ],
  uk: [
    ["Привіт!", "Olá!"],
    ["Мене звати ...", "Meu nome é ..."],
    ["Я з Бразилії.", "Eu sou do Brasil."],
    ["Приємно познайомитися!", "Prazer em conhecer você!"],
    ["Як справи?", "Como você está?"],
    ["У мене все добре, дякую!", "Estou muito bem, obrigado(a)!"],
    ["Я трохи розмовляю українською.", "Eu falo um pouco de ucraniano."],
    ["Я вивчаю українську мову.", "Eu estou aprendendo ucraniano."],
    ["Дуже дякую!", "Muito obrigado(a)!"],
    ["Будь ласка.", "Por favor."],
    ["Я обожнюю вивчати українську!", "Eu amo aprender ucraniano!"],
    ["До зустрічі!", "Até logo!"],
  ],
  de: [
    ["Hallo!", "Olá!"],
    ["Ich heiße ...", "Meu nome é ..."],
    ["Ich komme aus Brasilien.", "Eu sou do Brasil."],
    ["Freut mich!", "Prazer em conhecer você!"],
    ["Wie geht es dir?", "Como você está?"],
    ["Mir geht es sehr gut, danke!", "Estou muito bem, obrigado(a)!"],
    ["Ich spreche ein bisschen Deutsch.", "Eu falo um pouco de alemão."],
    ["Ich lerne Deutsch.", "Eu estou aprendendo alemão."],
    ["Vielen Dank!", "Muito obrigado(a)!"],
    ["Bitte.", "Por favor."],
    ["Ich liebe es, Deutsch zu lernen!", "Eu amo aprender alemão!"],
    ["Bis bald!", "Até logo!"],
  ],
  ar: [
    ["مرحباً!", "Olá!"],
    ["اسمي ...", "Meu nome é ..."],
    ["أنا من البرازيل.", "Eu sou do Brasil."],
    ["تشرفت بمعرفتك!", "Prazer em conhecer você!"],
    ["كيف حالك؟", "Como você está?"],
    ["أنا بخير جداً، شكراً!", "Estou muito bem, obrigado(a)!"],
    ["أتحدث القليل من العربية.", "Eu falo um pouco de árabe."],
    ["أنا أتعلم العربية.", "Eu estou aprendendo árabe."],
    ["شكراً جزيلاً!", "Muito obrigado(a)!"],
    ["من فضلك.", "Por favor."],
    ["أحب تعلم العربية!", "Eu amo aprender árabe!"],
    ["إلى اللقاء!", "Até logo!"],
  ],
  ja: [
    ["こんにちは！", "Olá!"],
    ["私の名前は…です。", "Meu nome é ..."],
    ["私はブラジルから来ました。", "Eu sou do Brasil."],
    ["はじめまして！", "Prazer em conhecer você!"],
    ["お元気ですか？", "Como você está?"],
    ["元気です、ありがとうございます！", "Estou muito bem, obrigado(a)!"],
    ["日本語を少し話せます。", "Eu falo um pouco de japonês."],
    ["私は日本語を勉強しています。", "Eu estou aprendendo japonês."],
    ["ありがとうございます！", "Muito obrigado(a)!"],
    ["お願いします。", "Por favor."],
    ["日本語を勉強するのが大好きです！", "Eu amo aprender japonês!"],
    ["またね！", "Até logo!"],
  ],
  enk: [
    ["Hello! I am Lili!", "Olá! Eu sou a Lili!"],
    ["My name is ...", "Meu nome é ..."],
    ["I am nine years old.", "Eu tenho nove anos."],
    ["I am ten years old.", "Eu tenho dez anos."],
    ["I am from Brazil.", "Eu sou do Brasil."],
    ["Nice to meet you!", "Prazer em conhecer você!"],
    ["How are you?", "Como você está?"],
    ["I am happy!", "Eu estou feliz!"],
    ["I love English!", "Eu amo inglês!"],
    ["I am learning English!", "Eu estou aprendendo inglês!"],
    ["Thank you!", "Obrigado(a)!"],
    ["See you soon!", "Até logo!"],
  ],
  esk: [
    ["¡Hola! ¡Soy Max!", "Olá! Eu sou o Max!"],
    ["Me llamo ...", "Meu nome é ..."],
    ["Tengo nueve años.", "Eu tenho nove anos."],
    ["Tengo diez años.", "Eu tenho dez anos."],
    ["Soy de Brasil.", "Eu sou do Brasil."],
    ["¡Mucho gusto!", "Prazer em conhecer você!"],
    ["¿Cómo estás?", "Como você está?"],
    ["¡Estoy muy feliz!", "Eu estou muito feliz!"],
    ["¡Me encanta el español!", "Eu amo espanhol!"],
    ["¡Estoy aprendiendo español!", "Eu estou aprendendo espanhol!"],
    ["¡Gracias!", "Obrigado(a)!"],
    ["¡Hasta pronto!", "Até logo!"],
  ],
};

// Pronúncia das 12 frases da Lição 1, no mesmo formato do guia
// existente (só para os idiomas mais difíceis). Índices alinhados com
// LESSON1_PHRASES.
const LESSON1_PRONUNCIATION = {
  fr: ["bon-júr", "je ma-pél ...", "je vi-ã du brê-zíl", "ãn-chan-tê", "com-mã ta-lê vú", "je vê trê bi-ã, mér-si", "je párl ã pêu frãn-sê", "ja-prã le frãn-sê", "mér-si bô-cú", "síl vu plê", "ja-dór a-prãn-dre le frãn-sê", "a bi-ãn-tô"],
  uk: ["Pryvit! (lê-se: prí-vit)", "Mene zvaty ... (lê-se: mê-ne zvá-ti)", "Ya z Brazyliyi. (lê-se: iá z bra-zí-lii)", "Pryyemno poznayomytysya! (lê-se: pri-iêm-no poz-na-iô-mi-ti-sia)", "Yak spravy? (lê-se: iák sprá-vi)", "U mene vse dobre, dyakuyu! (lê-se: u mê-ne vsê dô-bre, di-a-kú-iu)", "Ya trokhy rozmovlyayu ukrayinskoyu. (lê-se: iá trô-rri roz-mov-liá-iu u-kra-ín-skoiu)", "Ya vyvchayu ukrayinsku movu. (lê-se: iá viv-tchá-iu u-kra-ín-sku mô-vu)", "Duzhe dyakuyu! (lê-se: dú-je di-a-kú-iu)", "Bud laska. (lê-se: bud lás-ka)", "Ya obozhnyuyu vyvchaty ukrayinsku! (lê-se: iá o-boj-niú-iu viv-tchá-ti u-kra-ín-sku)", "Do zustrichi! (lê-se: do zús-trit-chi)"],
  de: ["rálô", "irr rái-se ...", "irr kôme aus bra-zílien", "fróit mir", "vi guêt es dir?", "mía guêt es zér gut, dánke", "irr chprérre áin bís-chen dóitch", "irr lérne dóitch", "fílen dank", "bíte", "irr líbe es, dóitch tsu lérnen", "bis balt"],
  ar: ["Marhaban! (lê-se: mar-rá-bam)", "Ismi ... (lê-se: ís-mi)", "Ana min al-Brazil. (lê-se: ána min al-bra-zíl)", "Tasharraftu bima'rifatik! (lê-se: ta-char-ráf-tu bi-ma-ri-fá-tik)", "Kaifa haluk? (lê-se: kêifa rá-luk)", "Ana bikhair jiddan, shukran! (lê-se: ána bi-ráir djíd-dam, chuc-rán)", "Atahaddathu al-qalil min al-'arabiyya. (lê-se: a-ta-rád-da-tu al-ca-líl min al-a-ra-bí-ia)", "Ana ata'allamu al-'arabiyya. (lê-se: ána a-ta-á-la-mu al-a-ra-bí-ia)", "Shukran jazeelan! (lê-se: chuc-rán dja-zí-lam)", "Min fadlik. (lê-se: min fád-lik)", "Uhibbu ta'allum al-'arabiyya! (lê-se: u-ríb-bu ta-á-lum al-a-ra-bí-ia)", "Ila al-liqa! (lê-se: íla al-li-cá)"],
  ja: ["Konnichiwa! (lê-se: con-níti-uá)", "Watashi no namae wa ... desu. (lê-se: uá-tá-chi nô na-máe uá ... dês)", "Watashi wa Burajiru kara kimashita. (lê-se: uá-tá-chi uá bu-rá-jí-ru ká-ra ki-má-chi-tá)", "Hajimemashite! (lê-se: rá-dji-mê-má-chi-tê)", "Ogenki desu ka? (lê-se: ô-guên-ki dês ká)", "Genki desu, arigatou gozaimasu! (lê-se: guên-ki dês, a-ri-gá-tô go-zái-más)", "Nihongo o sukoshi hanasemasu. (lê-se: ni-rôn-gô ô su-kô-chi ra-ná-sê-más)", "Watashi wa Nihongo o benkyou shiteimasu. (lê-se: uá-tá-chi uá ni-rôn-gô ô bên-kiô chi-têi-más)", "Arigatou gozaimasu! (lê-se: a-ri-gá-tô go-zái-más)", "Onegaishimasu. (lê-se: ô-nê-gái-chi-más)", "Nihongo o benkyou suru no ga daisuki desu! (lê-se: ni-rôn-gô ô bên-kiô sú-ru nô gá dai-sú-ki dês)", "Mata ne! (lê-se: má-tá nê)"],
  enk: ["rélou! ái ém líli", "mái nêim íz ...", "ái ém náin íers óuld", "ái ém tén íers óuld", "ái ém from brã-zíl", "náis tu mít iu", "râu ár iu?", "ái ém répi", "ái lóv ín-glish", "ái ém lér-ning ín-glish", "tchênk iu", "sí iu súm"],
  esk: ["óla! sói máks", "mê iá-mo ...", "tén-go nuê-vê á-nhos", "tén-go diêis á-nhos", "sói dê bra-zíl", "mú-tcho gús-to", "cô-mo ês-tás?", "ês-tói múi fê-líz", "mê ên-cán-ta êl ês-pa-nhól", "ês-tói a-prên-di-ên-do ês-pa-nhól", "grá-cias", "ás-ta prôn-to"]
};

// Diálogo de estreia da Lição 1: a primeira conversa do aluno com o
// professor-personagem do curso — o aluno se apresenta a ele. O
// formato é o mesmo dos outros diálogos (falas A/B com tradução).
const LESSON1_DIALOGUES = {
  en: [
    ["A", "Hello! I am Emma, your teacher. Welcome to your first lesson!", "Olá! Eu sou a Emma, sua professora. Bem-vindo(a) à sua primeira lição!"],
    ["B", "Hello, Emma! My name is ... . Nice to meet you!", "Olá, Emma! Meu nome é ... . Prazer em conhecê-lo(a)!"],
    ["A", "Nice to meet you too! Where are you from?", "Prazer em conhecê-lo(a) também! De onde você é?"],
    ["B", "I am from Brazil. I am learning English!", "Eu sou do Brasil. Eu estou aprendendo inglês!"],
  ],
  es: [
    ["A", "¡Hola! Soy Diego, tu profesor. ¡Bienvenido(a) a tu primera clase!", "Olá! Eu sou o Diego, seu professor. Bem-vindo(a) à sua primeira aula!"],
    ["B", "¡Hola, Diego! Me llamo ... . ¡Mucho gusto!", "Olá, Diego! Meu nome é ... . Prazer em conhecê-lo(a)!"],
    ["A", "¡Mucho gusto! ¿De dónde eres?", "Prazer em conhecê-lo(a) também! De onde você é?"],
    ["B", "Soy de Brasil. ¡Estoy aprendiendo español!", "Eu sou do Brasil. Eu estou aprendendo espanhol!"],
  ],
  pt: [
    ["A", "Olá! Eu sou a Ana, sua professora. Bem-vindo(a) à sua primeira lição!", "Olá! Eu sou a Ana, sua professora. Bem-vindo(a) à sua primeira lição!"],
    ["B", "Olá, Ana! Meu nome é ... . Prazer em conhecê-lo(a)!", "Olá, Ana! Meu nome é ... . Prazer em conhecê-lo(a)!"],
    ["A", "Prazer em conhecê-lo(a) também! De onde você é?", "Prazer em conhecê-lo(a) também! De onde você é?"],
    ["B", "Eu sou do Brasil. Eu estou aprendendo português!", "Eu sou do Brasil. Eu estou aprendendo português!"],
  ],
  fr: [
    ["A", "Bonjour ! Je suis Hugo, ton professeur. Bienvenue dans ta première leçon !", "Olá! Eu sou o Hugo, seu professor. Bem-vindo(a) à sua primeira lição!"],
    ["B", "Bonjour, Hugo ! Je m'appelle ... . Enchanté(e) !", "Olá, Hugo! Meu nome é ... . Prazer em conhecê-lo(a)!"],
    ["A", "Enchanté(e) ! D'où viens-tu ?", "Prazer em conhecê-lo(a) também! De onde você é?"],
    ["B", "Je viens du Brésil. J'apprends le français !", "Eu sou do Brasil. Eu estou aprendendo francês!"],
  ],
  uk: [
    ["A", "Привіт! Я Олена, твоя вчителька. Ласкаво просимо на твій перший урок!", "Olá! Eu sou a Olena, sua professora. Bem-vindo(a) à sua primeira lição!"],
    ["B", "Привіт, Олено! Мене звати ... . Приємно познайомитися!", "Olá, Olena! Meu nome é ... . Prazer em conhecê-lo(a)!"],
    ["A", "Мені теж приємно! Звідки ти?", "Prazer em conhecê-lo(a) também! De onde você é?"],
    ["B", "Я з Бразилії. Я вивчаю українську мову!", "Eu sou do Brasil. Eu estou aprendendo ucraniano!"],
  ],
  de: [
    ["A", "Hallo! Ich bin Felix, dein Lehrer. Willkommen zu deiner ersten Lektion!", "Olá! Eu sou o Felix, seu professor. Bem-vindo(a) à sua primeira lição!"],
    ["B", "Hallo, Felix! Ich heiße ... . Freut mich!", "Olá, Felix! Meu nome é ... . Prazer em conhecê-lo(a)!"],
    ["A", "Freut mich auch! Woher kommst du?", "Prazer em conhecê-lo(a) também! De onde você é?"],
    ["B", "Ich komme aus Brasilien. Ich lerne Deutsch!", "Eu sou do Brasil. Eu estou aprendendo alemão!"],
  ],
  ar: [
    ["A", "مرحباً! أنا ليلى، معلمتك. أهلاً بك في درسك الأول!", "Olá! Eu sou a Layla, sua professora. Bem-vindo(a) à sua primeira lição!"],
    ["B", "مرحباً يا ليلى! اسمي ... . تشرفت بمعرفتك!", "Olá, Layla! Meu nome é ... . Prazer em conhecê-lo(a)!"],
    ["A", "تشرفت بمعرفتك أيضاً! من أين أنت؟", "Prazer em conhecê-lo(a) também! De onde você é?"],
    ["B", "أنا من البرازيل. أنا أتعلم العربية!", "Eu sou do Brasil. Eu estou aprendendo árabe!"],
  ],
  ja: [
    ["A", "こんにちは！私はケンジ、あなたの先生です。最初のレッスンへようこそ！", "Olá! Eu sou o Kenji, seu professor. Bem-vindo(a) à sua primeira lição!"],
    ["B", "こんにちは、ケンジさん！私の名前は…です。はじめまして！", "Olá, Kenji! Meu nome é ... . Prazer em conhecê-lo(a)!"],
    ["A", "はじめまして！どこから来ましたか？", "Prazer em conhecê-lo(a) também! De onde você é?"],
    ["B", "私はブラジルから来ました。私は日本語を勉強しています！", "Eu sou do Brasil. Eu estou aprendendo japonês!"],
  ],
  enk: [
    ["A", "Hello! I am Lili, your teacher. Welcome to your first lesson!", "Olá! Eu sou a Lili, sua professora. Bem-vindo(a) à sua primeira lição!"],
    ["B", "Hello, Lili! My name is ... . I am nine years old!", "Olá, Lili! Meu nome é ... . Eu tenho nove anos!"],
    ["A", "Nice to meet you! Where are you from?", "Prazer em conhecer você! De onde você é?"],
    ["B", "I am from Brazil. I love learning English!", "Eu sou do Brasil. Eu amo aprender inglês!"],
  ],
  esk: [
    ["A", "¡Hola! Soy Max, tu profesor. ¡Bienvenido(a) a tu primera clase!", "Olá! Eu sou o Max, seu professor. Bem-vindo(a) à sua primeira aula!"],
    ["B", "¡Hola, Max! Me llamo ... . ¡Tengo nueve años!", "Olá, Max! Meu nome é ... . Eu tenho nove anos!"],
    ["A", "¡Mucho gusto! ¿De dónde eres?", "Prazer em conhecer você também! De onde você é?"],
    ["B", "Soy de Brasil. ¡Me encanta aprender español!", "Eu sou do Brasil. Eu amo aprender espanhol!"],
  ],
};

// ---------- Intermediário ampliado ----------
// 8 frases novas por idioma (nível B1–B2), somadas às 12 do banco
// original: o Intermediário passa a ter 20 frases por idioma e cada
// lição 11–20 traz 12 frases, quiz com 4 perguntas e um mini-diálogo
// do módulo. Temas, na ordem: (1) rotina/trabalho, (2) passado e
// experiências, (3) viagens e direções, (4) opiniões e preferências,
// (5) planos futuros, (6) saúde e bem-estar, (7) compras e serviços,
// (8) cultura e atualidades.
const INTERMEDIATE_EXTRA = {
  en: [
    ["I usually start work at eight o'clock.", "Eu geralmente começo a trabalhar às oito horas."],
    ["I have already visited three countries.", "Eu já visitei três países."],
    ["Could you tell me how to get to the museum?", "Você poderia me dizer como chegar ao museu?"],
    ["In my opinion, this book is better than the film.", "Na minha opinião, este livro é melhor que o filme."],
    ["Next year, I will study abroad for six months.", "No ano que vem, vou estudar no exterior por seis meses."],
    ["You should rest and drink plenty of water.", "Você deveria descansar e beber bastante água."],
    ["I would like to return this shirt because it is too small.", "Eu gostaria de devolver esta camisa porque ela é muito pequena."],
    ["The news says the festival starts this weekend.", "As notícias dizem que o festival começa neste fim de semana."]
  ],
  es: [
    ["Normalmente empiezo a trabajar a las ocho.", "Eu geralmente começo a trabalhar às oito horas."],
    ["Ya he visitado tres países.", "Eu já visitei três países."],
    ["¿Podría decirme cómo llegar al museo?", "Você poderia me dizer como chegar ao museu?"],
    ["En mi opinión, este libro es mejor que la película.", "Na minha opinião, este livro é melhor que o filme."],
    ["El año que viene estudiaré en el extranjero durante seis meses.", "No ano que vem, vou estudar no exterior por seis meses."],
    ["Deberías descansar y beber mucha agua.", "Você deveria descansar e beber bastante água."],
    ["Quisiera devolver esta camisa porque es muy pequeña.", "Eu gostaria de devolver esta camisa porque ela é muito pequena."],
    ["Las noticias dicen que el festival empieza este fin de semana.", "As notícias dizem que o festival começa neste fim de semana."]
  ],
  pt: [
    ["Eu geralmente começo a trabalhar às oito horas.", "Eu geralmente começo a trabalhar às oito horas."],
    ["Eu já visitei três países.", "Eu já visitei três países."],
    ["Você poderia me dizer como chegar ao museu?", "Você poderia me dizer como chegar ao museu?"],
    ["Na minha opinião, este livro é melhor que o filme.", "Na minha opinião, este livro é melhor que o filme."],
    ["No ano que vem, vou estudar no exterior por seis meses.", "No ano que vem, vou estudar no exterior por seis meses."],
    ["Você deveria descansar e beber bastante água.", "Você deveria descansar e beber bastante água."],
    ["Eu gostaria de devolver esta camisa porque ela é muito pequena.", "Eu gostaria de devolver esta camisa porque ela é muito pequena."],
    ["As notícias dizem que o festival começa neste fim de semana.", "As notícias dizem que o festival começa neste fim de semana."]
  ],
  fr: [
    ["Je commence généralement le travail à huit heures.", "Eu geralmente começo a trabalhar às oito horas."],
    ["J’ai déjà visité trois pays.", "Eu já visitei três países."],
    ["Pourriez-vous me dire comment aller au musée ?", "Você poderia me dizer como chegar ao museu?"],
    ["À mon avis, ce livre est meilleur que le film.", "Na minha opinião, este livro é melhor que o filme."],
    ["L’année prochaine, j’étudierai à l’étranger pendant six mois.", "No ano que vem, vou estudar no exterior por seis meses."],
    ["Vous devriez vous reposer et boire beaucoup d’eau.", "Você deveria descansar e beber bastante água."],
    ["Je voudrais rendre cette chemise parce qu’elle est trop petite.", "Eu gostaria de devolver esta camisa porque ela é muito pequena."],
    ["Les informations disent que le festival commence ce week-end.", "As notícias dizem que o festival começa neste fim de semana."]
  ],
  uk: [
    ["Я зазвичай починаю роботу о восьмій годині.", "Eu geralmente começo a trabalhar às oito horas."],
    ["Я вже відвідав три країни.", "Eu já visitei três países."],
    ["Скажіть, будь ласка, як дістатися до музею?", "Você poderia me dizer como chegar ao museu?"],
    ["На мою думку, ця книжка краща за фільм.", "Na minha opinião, este livro é melhor que o filme."],
    ["Наступного року я буду навчатися за кордоном шість місяців.", "No ano que vem, vou estudar no exterior por seis meses."],
    ["Тобі слід відпочити і пити багато води.", "Você deveria descansar e beber bastante água."],
    ["Я хотів би повернути цю сорочку, бо вона занадто мала.", "Eu gostaria de devolver esta camisa porque ela é muito pequena."],
    ["У новинах кажуть, що фестиваль починається цими вихідними.", "As notícias dizem que o festival começa neste fim de semana."]
  ],
  de: [
    ["Ich fange normalerweise um acht Uhr mit der Arbeit an.", "Eu geralmente começo a trabalhar às oito horas."],
    ["Ich habe schon drei Länder besucht.", "Eu já visitei três países."],
    ["Könnten Sie mir sagen, wie ich zum Museum komme?", "Você poderia me dizer como chegar ao museu?"],
    ["Meiner Meinung nach ist dieses Buch besser als der Film.", "Na minha opinião, este livro é melhor que o filme."],
    ["Nächstes Jahr werde ich sechs Monate im Ausland studieren.", "No ano que vem, vou estudar no exterior por seis meses."],
    ["Du solltest dich ausruhen und viel Wasser trinken.", "Você deveria descansar e beber bastante água."],
    ["Ich möchte dieses Hemd zurückgeben, weil es zu klein ist.", "Eu gostaria de devolver esta camisa porque ela é muito pequena."],
    ["In den Nachrichten steht, dass das Festival an diesem Wochenende beginnt.", "As notícias dizem que o festival começa neste fim de semana."]
  ],
  ar: [
    ["أبدأ العمل عادةً في الساعة الثامنة.", "Eu geralmente começo a trabalhar às oito horas."],
    ["لقد زرت ثلاثة بلدان حتى الآن.", "Eu já visitei três países."],
    ["هل يمكنك أن تخبرني كيف أصل إلى المتحف؟", "Você poderia me dizer como chegar ao museu?"],
    ["في رأيي، هذا الكتاب أفضل من الفيلم.", "Na minha opinião, este livro é melhor que o filme."],
    ["في العام المقبل، سأدرس في الخارج لمدة ستة أشهر.", "No ano que vem, vou estudar no exterior por seis meses."],
    ["يجب أن تستريح وأن تشرب الكثير من الماء.", "Você deveria descansar e beber bastante água."],
    ["أريد أن أعيد هذا القميص لأنه صغير جداً.", "Eu gostaria de devolver esta camisa porque ela é muito pequena."],
    ["تقول الأخبار إن المهرجان يبدأ في نهاية هذا الأسبوع.", "As notícias dizem que o festival começa neste fim de semana."]
  ],
  ja: [
    ["私はたいてい八時に仕事を始めます。", "Eu geralmente começo a trabalhar às oito horas."],
    ["私はもう三つの国に行ったことがあります。", "Eu já visitei três países."],
    ["博物館への行き方を教えていただけますか。", "Você poderia me dizer como chegar ao museu?"],
    ["私の意見では、この本は映画よりおもしろいです。", "Na minha opinião, este livro é melhor que o filme."],
    ["来年、六か月間外国で勉強します。", "No ano que vem, vou estudar no exterior por seis meses."],
    ["休んで、水をたくさん飲んだほうがいいですよ。", "Você deveria descansar e beber bastante água."],
    ["このシャツは小さすぎるので、返品したいです。", "Eu gostaria de devolver esta camisa porque ela é muito pequena."],
    ["ニュースによると、お祭りは今週末に始まります。", "As notícias dizem que o festival começa neste fim de semana."]
  ],
  enk: [
    ["Today is my birthday!", "Hoje é meu aniversário!"],
    ["I play football with my friends.", "Eu jogo futebol com meus amigos."],
    ["My favorite food is pizza.", "Minha comida favorita é pizza."],
    ["The dog runs in the park.", "O cachorro corre no parque."],
    ["I read a story book at night.", "Eu leio um livro de histórias à noite."],
    ["My mom makes a yummy cake.", "Minha mãe faz um bolo gostoso."],
    ["I draw a house with red crayons.", "Eu desenho uma casa com giz de cera vermelho."],
    ["We sing a song in class.", "Nós cantamos uma música na aula."]
  ],
  esk: [
    ["¡Hoy es mi cumpleaños!", "Hoje é meu aniversário!"],
    ["Juego al fútbol con mis amigos.", "Eu jogo futebol com meus amigos."],
    ["Mi comida favorita es la pizza.", "Minha comida favorita é pizza."],
    ["El perro corre en el parque.", "O cachorro corre no parque."],
    ["Leo un libro de cuentos por la noche.", "Eu leio um livro de histórias à noite."],
    ["Mi mamá hace una tarta muy rica.", "Minha mãe faz um bolo gostoso."],
    ["Dibujo una casa con colores rojos.", "Eu desenho uma casa com giz de cera vermelho."],
    ["Cantamos una canción en clase.", "Nós cantamos uma música na aula."]
  ]

};

// Pronúncia das 8 frases novas do Intermediário, no mesmo formato do
// guia existente (só para os idiomas mais difíceis: francês, ucraniano,
// alemão, árabe e japonês). Índices alinhados com INTERMEDIATE_EXTRA.
const PRONUNCIATION_INTERMEDIATE_EXTRA = {
  fr: ["je co-mãs jê-nê-ral-mã le tra-vái a uí-têr", "jê de-já vi-zi-tê truá pê-i", "pu-ri-ê vú me dír co-mã ta-lê ô mu-zê", "a mõ na-ví, se lí-vre ê mê-iêr ke le fílm", "la-nê pro-chên, jê-tu-di-ê-rê a lê-tran-jê pãn-dã sí muá", "vu de-vri-ê vu re-pô-zê ê buár bô-cú dô", "je vu-drê rãn-dre sêt che-míz pars kél ê trô pe-tít", "lê zãn-for-ma-si-õ díz ke le fês-ti-vál co-mãs se ui-kênd"],
  uk: ["Ya zazvychay pochynayu robotu o vosmiy hodyni. (lê-se: iá za-zví-tchai po-tchi-ná-iu ro-bô-tu ô vôs-mi rô-dí-ni)", "Ya vzhe vidvidav try krayiny. (lê-se: iá vjé vid-ví-dav trí cra-í-ni)", "Skazhit, bud laska, yak distatysya do muzeyu? (lê-se: ska-jít, bud lás-ka, iák dis-tá-ti-sia do mu-zé-iu)", "Na moyu dumku, tsya knyzhka krashcha za film. (lê-se: na mô-iu dúm-ku, tsia kníj-ka crá-cha za fílm)", "Nastupnoho roku ya budu navchatysya za kordonom shist misyatsiv. (lê-se: nas-túp-no-ro rô-ku iá bú-du nav-tchá-ti-sia za cor-dô-nom chist mi-siá-tsiv)", "Tobi slid vidpochyty i pyty bahato vody. (lê-se: tô-bi slíd vid-po-tchí-ti i pí-ti ba-rá-to vô-di)", "Ya khotiv by povernuty tsyu sorochku, bo vona zanadto mala. (lê-se: iá ro-tív bi po-ver-nú-ti tsiu so-rôtch-ku, bo vô-na za-nád-to má-la)", "U novynakh kazhut, shcho festyval pochynayetsya tsymy vykhidnymy. (lê-se: u no-ví-narr ká-jut, chô fes-ti-vál po-tchi-ná-ie-tsia tsí-mi vi-ríd-ni-mi)"],
  de: ["irr fángue nor-má-ler-vái-ze um árrt úr mit dér ár-báit an", "irr rábe chôn drái lên-der be-zúrtt", "kên-ten zi mir zá-guen, vi irr tsum mu-zê-um kôme?", "mái-ner mái-nung narr ist dí-zes burr bés-ser als dér film", "nêrrs-tes iár vêr-de irr zéks mô-na-te im áus-lant chtu-dí-ren", "du zól-test dirr áus-rú-en unt fil vá-ser trín-ken", "irr mêrr-te dí-zes rémt tsu-rúk-guê-ben, váil es tsu kláin ist", "in den narr-rírr-ten chtêt, das das fês-ti-vál an dí-zem vô-rren-ên-de be-guínt"],
  ar: ["Abda'u al-'amal 'adatan fi as-sa'a ath-thamina. (lê-se: ab-dá-u al-á-mal a-dá-tan fi as-sá-a af-tâ-mi-na)", "Laqad zurtu thalathata buldan hatta al-an. (lê-se: la-cád zúr-tu ta-lá-ta-ta bul-dán rá-ta al-ân)", "Hal yumkinuka an tukhbirani kaifa asilu ila al-mathaf? (lê-se: ral ium-ki-nu-ka an tur-bí-ra-ni kêi-fa a-sí-lu íla al-mat-ráf)", "Fi ra'yi, hadha al-kitab afdal min al-film. (lê-se: fi rá-i, rá-dja al-ki-táb af-dál min al-fílm)", "Fi al-'am al-muqbil, sa'adrusu fi al-kharij li-muddat sittat ashhur. (lê-se: fi al-âm al-muc-bíl, sa-ád-ru-su fi al-rá-ridj li-múd-dat sí-ta-ta ách-rur)", "Yajib an tastariha wa an tashraba al-kathir min al-ma'. (lê-se: iá-djib an tas-ta-rí-ra ua an tach-rá-ba al-ka-tír min al-má)", "Uridu an u'ida hadha al-qamis li'annahu saghir jiddan. (lê-se: u-rí-du an u-í-da rá-dja al-ca-mís li-án-na-ru sa-rír djíd-dam)", "Taqulu al-akhbar inna al-mihrajan yabda'u fi nihayat hadha al-usbu'. (lê-se: ta-cú-lu al-ar-bár ín-na al-mir-rá-djam iab-dá-u fi ni-rá-iat rá-dja al-us-bú)"],
  ja: ["Watashi wa taitei hachiji ni shigoto o hajimemasu. (lê-se: uá-tá-chi uá tái-têi rá-tchi-dji ni chi-gô-tô ô rá-dji-mê-más)", "Watashi wa mou mittsu no kuni ni itta koto ga arimasu. (lê-se: uá-tá-chi uá mô mit-tsu nô kú-ni ni ít-tá kô-tô gá a-ri-más)", "Hakubutsukan e no ikikata o oshiete itadakemasu ka. (lê-se: rá-ku-bu-tsu-kán ê nô i-ki-ká-tá ô ô-chi-ê-tê i-ta-dá-kê-más ká)", "Watashi no iken dewa, kono hon wa eiga yori omoshiroi desu. (lê-se: uá-tá-chi nô i-kên dê-uá, kô-nô rôn uá êi-gá iô-ri ô-mo-chi-rói dês)", "Rainen, rokkagetsukan gaikoku de benkyou shimasu. (lê-se: rái-nên, roc-ka-guê-tsu-kán gái-kô-ku dê bên-kiô chi-más)", "Yasunde, mizu o takusan nonda hou ga ii desu yo. (lê-se: iá-sun-dê, mí-zu ô ta-ku-sán nôn-da rô gá íi dês iô)", "Kono shatsu wa chiisasugiru node, henpin shitai desu. (lê-se: kô-nô chá-tsu uá tchii-sá-sú-gui-ru nô-dê, rên-pín chi-tái dês)", "Nyusu ni yoru to, omatsuri wa konshuumatsu ni hajimarimasu. (lê-se: niú-su ni iô-ru tô, ô-má-tsu-ri uá kon-chû-má-tsu ni rá-dji-má-ri-más)"],
  enk: ["tu-dêi íz mái bérf-dêi", "ái plêi fút-bol uíf mái frénds", "mái fêi-vo-rit fúd íz pít-sa", "dê dóg râns in dê párc", "ái ríd a stó-ri buc ét náit", "mái móm mêiks a iâ-mi kêik", "ái dró a ráus uíf réd crêi-ons", "uí síng a sóng in cléss"],
  esk: ["ói ês mi cum-plê-á-nhos", "juê-go ál fút-bol con mis a-mí-gos", "mi co-mí-da fa-vo-rí-ta ês la pít-sa", "êl pé-rro cô-rre ên êl pár-ke", "lê-o un lí-bro dê cuên-tos por la nô-tche", "mi ma-má á-sê ú-na tár-ta múi rí-ca", "di-bú-ro ú-na cá-sa con co-ló-res rô-rros", "can-tá-mos ú-na can-ción ên clá-sê"]
};

// Mini-diálogos do Intermediário: um por módulo (Conversas do dia a
// dia, Trabalho e estudos, Viagens, Opiniões e planos, Cultura e
// notícias), com 4 falas (A/B) e tradução em português.
const INTERMEDIATE_DIALOGUES = {
  en: [
    [["A", "Hi! Long time no see. How have you been?", "Oi! Quanto tempo! Como você tem estado?"], ["B", "I have been busy with work, but I am fine. And you?", "Estive muito ocupado(a) com o trabalho, mas estou bem. E você?"], ["A", "I am great. I started a new course last month.", "Estou ótimo(a). Comecei um curso novo no mês passado."], ["B", "That is wonderful! Tell me about it.", "Que maravilha! Me conta."]],
    [["A", "What do you do for a living?", "Com o que você trabalha?"], ["B", "I work in a school. I teach children in the morning.", "Trabalho numa escola. Ensino crianças de manhã."], ["A", "Do you like your job?", "Você gosta do seu trabalho?"], ["B", "Yes, I love it, but sometimes it is very tiring.", "Sim, adoro, mas às vezes é muito cansativo."]],
    [["A", "Have you ever travelled abroad?", "Você já viajou para o exterior?"], ["B", "Yes, I have been to Argentina and Chile.", "Sim, já fui para a Argentina e o Chile."], ["A", "What was your favourite place?", "Qual foi o seu lugar favorito?"], ["B", "Buenos Aires. The food and the music were amazing.", "Buenos Aires. A comida e a música eram incríveis."]],
    [["A", "What do you think about learning a new language?", "O que você acha de aprender um idioma novo?"], ["B", "I think it is very useful, but it takes time.", "Acho muito útil, mas leva tempo."], ["A", "I agree. I plan to study every day.", "Concordo. Pretendo estudar todos os dias."], ["B", "Good idea! Let us study together.", "Boa ideia! Vamos estudar juntos."]],
    [["A", "Did you hear the news about the festival?", "Você ouviu as notícias sobre o festival?"], ["B", "Yes! It starts this weekend in the city centre.", "Sim! Começa neste fim de semana no centro da cidade."], ["A", "I would love to go. Do you want to come with me?", "Eu adoraria ir. Você quer ir comigo?"], ["B", "Of course! Let us buy the tickets today.", "Claro! Vamos comprar os ingressos hoje."]]
  ],
  es: [
    [["A", "¡Hola! ¡Cuánto tiempo! ¿Cómo has estado?", "Oi! Quanto tempo! Como você tem estado?"], ["B", "He estado muy ocupado con el trabajo, pero estoy bien. ¿Y tú?", "Estive muito ocupado(a) com o trabalho, mas estou bem. E você?"], ["A", "Estoy muy bien. Empecé un curso nuevo el mes pasado.", "Estou ótimo(a). Comecei um curso novo no mês passado."], ["B", "¡Qué maravilla! Cuéntame.", "Que maravilha! Me conta."]],
    [["A", "¿A qué te dedicas?", "Com o que você trabalha?"], ["B", "Trabajo en una escuela. Enseño a los niños por la mañana.", "Trabalho numa escola. Ensino crianças de manhã."], ["A", "¿Te gusta tu trabajo?", "Você gosta do seu trabalho?"], ["B", "Sí, me encanta, pero a veces es muy cansado.", "Sim, adoro, mas às vezes é muito cansativo."]],
    [["A", "¿Has viajado alguna vez al extranjero?", "Você já viajou para o exterior?"], ["B", "Sí, he estado en Argentina y en Chile.", "Sim, já fui para a Argentina e o Chile."], ["A", "¿Cuál fue tu lugar favorito?", "Qual foi o seu lugar favorito?"], ["B", "Buenos Aires. La comida y la música eran increíbles.", "Buenos Aires. A comida e a música eram incríveis."]],
    [["A", "¿Qué opinas de aprender un idioma nuevo?", "O que você acha de aprender um idioma novo?"], ["B", "Creo que es muy útil, pero lleva tiempo.", "Acho muito útil, mas leva tempo."], ["A", "Estoy de acuerdo. Pienso estudiar todos los días.", "Concordo. Pretendo estudar todos os dias."], ["B", "¡Buena idea! Estudiemos juntos.", "Boa ideia! Vamos estudar juntos."]],
    [["A", "¿Escuchaste las noticias sobre el festival?", "Você ouviu as notícias sobre o festival?"], ["B", "¡Sí! Empieza este fin de semana en el centro de la ciudad.", "Sim! Começa neste fim de semana no centro da cidade."], ["A", "Me encantaría ir. ¿Quieres venir conmigo?", "Eu adoraria ir. Você quer ir comigo?"], ["B", "¡Claro! Compremos las entradas hoy.", "Claro! Vamos comprar os ingressos hoje."]]
  ],
  pt: [
    [["A", "Oi! Quanto tempo! Como você tem estado?", "Oi! Quanto tempo! Como você tem estado?"], ["B", "Estive muito ocupado com o trabalho, mas estou bem. E você?", "Estive muito ocupado com o trabalho, mas estou bem. E você?"], ["A", "Estou ótimo. Comecei um curso novo no mês passado.", "Estou ótimo. Comecei um curso novo no mês passado."], ["B", "Que maravilha! Me conta.", "Que maravilha! Me conta."]],
    [["A", "Com o que você trabalha?", "Com o que você trabalha?"], ["B", "Trabalho numa escola. Ensino crianças de manhã.", "Trabalho numa escola. Ensino crianças de manhã."], ["A", "Você gosta do seu trabalho?", "Você gosta do seu trabalho?"], ["B", "Sim, adoro, mas às vezes é muito cansativo.", "Sim, adoro, mas às vezes é muito cansativo."]],
    [["A", "Você já viajou para o exterior?", "Você já viajou para o exterior?"], ["B", "Sim, já fui para a Argentina e o Chile.", "Sim, já fui para a Argentina e o Chile."], ["A", "Qual foi o seu lugar favorito?", "Qual foi o seu lugar favorito?"], ["B", "Buenos Aires. A comida e a música eram incríveis.", "Buenos Aires. A comida e a música eram incríveis."]],
    [["A", "O que você acha de aprender um idioma novo?", "O que você acha de aprender um idioma novo?"], ["B", "Acho muito útil, mas leva tempo.", "Acho muito útil, mas leva tempo."], ["A", "Concordo. Pretendo estudar todos os dias.", "Concordo. Pretendo estudar todos os dias."], ["B", "Boa ideia! Vamos estudar juntos.", "Boa ideia! Vamos estudar juntos."]],
    [["A", "Você ouviu as notícias sobre o festival?", "Você ouviu as notícias sobre o festival?"], ["B", "Sim! Começa neste fim de semana no centro da cidade.", "Sim! Começa neste fim de semana no centro da cidade."], ["A", "Eu adoraria ir. Você quer ir comigo?", "Eu adoraria ir. Você quer ir comigo?"], ["B", "Claro! Vamos comprar os ingressos hoje.", "Claro! Vamos comprar os ingressos hoje."]]
  ],
  fr: [
    [["A", "Salut ! Ça fait longtemps ! Comment vas-tu ?", "Oi! Quanto tempo! Como você tem estado?"], ["B", "J’ai été très occupé par le travail, mais ça va bien. Et toi ?", "Estive muito ocupado(a) com o trabalho, mas estou bem. E você?"], ["A", "Je vais très bien. J’ai commencé un nouveau cours le mois dernier.", "Estou ótimo(a). Comecei um curso novo no mês passado."], ["B", "C’est merveilleux ! Raconte-moi.", "Que maravilha! Me conta."]],
    [["A", "Que fais-tu dans la vie ?", "Com o que você trabalha?"], ["B", "Je travaille dans une école. J’enseigne aux enfants le matin.", "Trabalho numa escola. Ensino crianças de manhã."], ["A", "Tu aimes ton travail ?", "Você gosta do seu trabalho?"], ["B", "Oui, je l’adore, mais parfois c’est très fatigant.", "Sim, adoro, mas às vezes é muito cansativo."]],
    [["A", "As-tu déjà voyagé à l’étranger ?", "Você já viajou para o exterior?"], ["B", "Oui, je suis allé en Argentine et au Chili.", "Sim, já fui para a Argentina e o Chile."], ["A", "Quel était ton endroit préféré ?", "Qual foi o seu lugar favorito?"], ["B", "Buenos Aires. La nourriture et la musique étaient incroyables.", "Buenos Aires. A comida e a música eram incríveis."]],
    [["A", "Que penses-tu d’apprendre une nouvelle langue ?", "O que você acha de aprender um idioma novo?"], ["B", "Je pense que c’est très utile, mais ça prend du temps.", "Acho muito útil, mas leva tempo."], ["A", "Je suis d’accord. Je vais étudier tous les jours.", "Concordo. Pretendo estudar todos os dias."], ["B", "Bonne idée ! Étudions ensemble.", "Boa ideia! Vamos estudar juntos."]],
    [["A", "As-tu entendu les nouvelles au sujet du festival ?", "Você ouviu as notícias sobre o festival?"], ["B", "Oui ! Il commence ce week-end au centre-ville.", "Sim! Começa neste fim de semana no centro da cidade."], ["A", "J’adorerais y aller. Tu veux venir avec moi ?", "Eu adoraria ir. Você quer ir comigo?"], ["B", "Bien sûr ! Achetons les billets aujourd’hui.", "Claro! Vamos comprar os ingressos hoje."]]
  ],
  uk: [
    [["A", "Привіт! Давно не бачилися! Як твої справи?", "Oi! Quanto tempo! Como você tem estado?"], ["B", "Я був дуже зайнятий роботою, але все добре. А в тебе?", "Estive muito ocupado(a) com o trabalho, mas estou bem. E você?"], ["A", "У мене все чудово. Минулого місяця я почав новий курс.", "Estou ótimo(a). Comecei um curso novo no mês passado."], ["B", "Це чудово! Розкажи мені.", "Que maravilha! Me conta."]],
    [["A", "Ким ти працюєш?", "Com o que você trabalha?"], ["B", "Я працюю в школі. Вранці я навчаю дітей.", "Trabalho numa escola. Ensino crianças de manhã."], ["A", "Тобі подобається твоя робота?", "Você gosta do seu trabalho?"], ["B", "Так, я її дуже люблю, але іноді вона дуже втомлює.", "Sim, adoro, mas às vezes é muito cansativo."]],
    [["A", "Ти коли-небудь подорожував за кордон?", "Você já viajou para o exterior?"], ["B", "Так, я був в Аргентині та Чилі.", "Sim, já fui para a Argentina e o Chile."], ["A", "Яке місце тобі сподобалося найбільше?", "Qual foi o seu lugar favorito?"], ["B", "Буенос-Айрес. Їжа і музика були неймовірні.", "Buenos Aires. A comida e a música eram incríveis."]],
    [["A", "Що ти думаєш про вивчення нової мови?", "O que você acha de aprender um idioma novo?"], ["B", "Я думаю, що це дуже корисно, але це потребує часу.", "Acho muito útil, mas leva tempo."], ["A", "Я згоден. Я планую вчитися щодня.", "Concordo. Pretendo estudar todos os dias."], ["B", "Чудова ідея! Давай вчитися разом.", "Boa ideia! Vamos estudar juntos."]],
    [["A", "Ти чув новини про фестиваль?", "Você ouviu as notícias sobre o festival?"], ["B", "Так! Він починається цими вихідними в центрі міста.", "Sim! Começa neste fim de semana no centro da cidade."], ["A", "Я б дуже хотів піти. Хочеш піти зі мною?", "Eu adoraria ir. Você quer ir comigo?"], ["B", "Звичайно! Давай купимо квитки сьогодні.", "Claro! Vamos comprar os ingressos hoje."]]
  ],
  de: [
    [["A", "Hallo! Lange nicht gesehen! Wie geht es dir?", "Oi! Quanto tempo! Como você tem estado?"], ["B", "Ich war sehr beschäftigt mit der Arbeit, aber mir geht es gut. Und dir?", "Estive muito ocupado(a) com o trabalho, mas estou bem. E você?"], ["A", "Mir geht es sehr gut. Ich habe letzten Monat einen neuen Kurs begonnen.", "Estou ótimo(a). Comecei um curso novo no mês passado."], ["B", "Das ist wunderbar! Erzähl mir davon.", "Que maravilha! Me conta."]],
    [["A", "Was machst du beruflich?", "Com o que você trabalha?"], ["B", "Ich arbeite in einer Schule. Morgens unterrichte ich Kinder.", "Trabalho numa escola. Ensino crianças de manhã."], ["A", "Gefällt dir deine Arbeit?", "Você gosta do seu trabalho?"], ["B", "Ja, ich liebe sie, aber manchmal ist sie sehr anstrengend.", "Sim, adoro, mas às vezes é muito cansativo."]],
    [["A", "Bist du schon einmal ins Ausland gereist?", "Você já viajou para o exterior?"], ["B", "Ja, ich war schon in Argentinien und Chile.", "Sim, já fui para a Argentina e o Chile."], ["A", "Welcher Ort hat dir am besten gefallen?", "Qual foi o seu lugar favorito?"], ["B", "Buenos Aires. Das Essen und die Musik waren fantastisch.", "Buenos Aires. A comida e a música eram incríveis."]],
    [["A", "Was hältst du davon, eine neue Sprache zu lernen?", "O que você acha de aprender um idioma novo?"], ["B", "Ich finde es sehr nützlich, aber es braucht Zeit.", "Acho muito útil, mas leva tempo."], ["A", "Ich stimme dir zu. Ich will jeden Tag lernen.", "Concordo. Pretendo estudar todos os dias."], ["B", "Gute Idee! Lass uns zusammen lernen.", "Boa ideia! Vamos estudar juntos."]],
    [["A", "Hast du die Nachrichten über das Festival gehört?", "Você ouviu as notícias sobre o festival?"], ["B", "Ja! Es beginnt dieses Wochenende in der Innenstadt.", "Sim! Começa neste fim de semana no centro da cidade."], ["A", "Ich würde sehr gern hingehen. Möchtest du mitkommen?", "Eu adoraria ir. Você quer ir comigo?"], ["B", "Natürlich! Lass uns heute die Karten kaufen.", "Claro! Vamos comprar os ingressos hoje."]]
  ],
  ar: [
    [["A", "مرحباً! منذ زمن طويل! كيف حالك؟", "Oi! Quanto tempo! Como você tem estado?"], ["B", "كنت مشغولاً جداً بالعمل، لكنني بخير. وأنت؟", "Estive muito ocupado(a) com o trabalho, mas estou bem. E você?"], ["A", "أنا بخير جداً. بدأت دورة جديدة الشهر الماضي.", "Estou ótimo(a). Comecei um curso novo no mês passado."], ["B", "هذا رائع! حدثني عنها.", "Que maravilha! Me conta."]],
    [["A", "ماذا تعمل؟", "Com o que você trabalha?"], ["B", "أعمل في مدرسة. أدرّس الأطفال في الصباح.", "Trabalho numa escola. Ensino crianças de manhã."], ["A", "هل تحب عملك؟", "Você gosta do seu trabalho?"], ["B", "نعم، أحبه كثيراً، لكنه متعب أحياناً.", "Sim, adoro, mas às vezes é muito cansativo."]],
    [["A", "هل سافرت إلى الخارج من قبل؟", "Você já viajou para o exterior?"], ["B", "نعم، زرت الأرجنتين وتشيلي.", "Sim, já fui para a Argentina e o Chile."], ["A", "ما هو مكانك المفضل؟", "Qual foi o seu lugar favorito?"], ["B", "بوينس آيرس. كان الطعام والموسيقى رائعين.", "Buenos Aires. A comida e a música eram incríveis."]],
    [["A", "ما رأيك في تعلم لغة جديدة؟", "O que você acha de aprender um idioma novo?"], ["B", "أعتقد أنها مفيدة جداً، لكنها تحتاج إلى وقت.", "Acho muito útil, mas leva tempo."], ["A", "أوافقك. أخطط للدراسة كل يوم.", "Concordo. Pretendo estudar todos os dias."], ["B", "فكرة جيدة! لندرس معاً.", "Boa ideia! Vamos estudar juntos."]],
    [["A", "هل سمعت الأخبار عن المهرجان؟", "Você ouviu as notícias sobre o festival?"], ["B", "نعم! يبدأ في نهاية هذا الأسبوع في وسط المدينة.", "Sim! Começa neste fim de semana no centro da cidade."], ["A", "أود الذهاب كثيراً. هل تريد أن تأتي معي؟", "Eu adoraria ir. Você quer ir comigo?"], ["B", "بالطبع! لنشترِ التذاكر اليوم.", "Claro! Vamos comprar os ingressos hoje."]]
  ],
  ja: [
    [["A", "こんにちは！久しぶりですね。お元気でしたか。", "Oi! Quanto tempo! Como você tem estado?"], ["B", "仕事でとても忙しかったですが、元気です。あなたは？", "Estive muito ocupado(a) com o trabalho, mas estou bem. E você?"], ["A", "とても元気です。先月、新しいコースを始めました。", "Estou ótimo(a). Comecei um curso novo no mês passado."], ["B", "すばらしいですね！教えてください。", "Que maravilha! Me conta."]],
    [["A", "お仕事は何をしていますか。", "Com o que você trabalha?"], ["B", "学校で働いています。朝、子どもたちに教えています。", "Trabalho numa escola. Ensino crianças de manhã."], ["A", "お仕事は好きですか。", "Você gosta do seu trabalho?"], ["B", "はい、大好きです。でも、ときどきとても疲れます。", "Sim, adoro, mas às vezes é muito cansativo."]],
    [["A", "外国に行ったことがありますか。", "Você já viajou para o exterior?"], ["B", "はい、アルゼンチンとチリに行ったことがあります。", "Sim, já fui para a Argentina e o Chile."], ["A", "いちばん好きだった場所はどこですか。", "Qual foi o seu lugar favorito?"], ["B", "ブエノスアイレスです。食べ物も音楽もすばらしかったです。", "Buenos Aires. A comida e a música eram incríveis."]],
    [["A", "新しい言語を学ぶことについてどう思いますか。", "O que você acha de aprender um idioma novo?"], ["B", "とても役に立つと思いますが、時間がかかります。", "Acho muito útil, mas leva tempo."], ["A", "そう思います。毎日勉強するつもりです。", "Concordo. Pretendo estudar todos os dias."], ["B", "いい考えですね！一緒に勉強しましょう。", "Boa ideia! Vamos estudar juntos."]],
    [["A", "お祭りのニュースを聞きましたか。", "Você ouviu as notícias sobre o festival?"], ["B", "はい！今週末、町の中心で始まります。", "Sim! Começa neste fim de semana no centro da cidade."], ["A", "ぜひ行きたいです。一緒に来ませんか。", "Eu adoraria ir. Você quer ir comigo?"], ["B", "もちろんです！今日チケットを買いましょう。", "Claro! Vamos comprar os ingressos hoje."]]
  ],
  enk: [
    [["A", "What do you do at school?", "O que você faz na escola?"], ["B", "I read, I write and I play with my friends.", "Eu leio, escrevo e brinco com meus amigos."], ["A", "What is your favorite class?", "Qual é a sua aula favorita?"], ["B", "My favorite class is English! I love to sing in English!", "Minha aula favorita é inglês! Eu amo cantar em inglês!"]],
    [["A", "Who is your best friend?", "Quem é o seu melhor amigo?"], ["B", "My best friend is Sofia. We play together every day.", "Minha melhor amiga é a Sofia. Nós brincamos juntas todos os dias."], ["A", "What do you play?", "Do que vocês brincam?"], ["B", "We play hide and seek and we draw pictures.", "Nós brincamos de esconde-esconde e desenhamos."]],
    [["A", "When is your birthday?", "Quando é o seu aniversário?"], ["B", "My birthday is in June. I will be ten years old!", "Meu aniversário é em junho. Eu vou fazer dez anos!"], ["A", "What do you want for your birthday?", "O que você quer de aniversário?"], ["B", "I want a bike! A red bike!", "Eu quero uma bicicleta! Uma bicicleta vermelha!"]],
    [["A", "Do you want to go to the park?", "Você quer ir ao parque?"], ["B", "Yes! Let’s play on the swing!", "Sim! Vamos brincar no balanço!"], ["A", "I love the slide! It is so fun!", "Eu amo o escorregador! É muito divertido!"], ["B", "Let’s run and play tag!", "Vamos correr e brincar de pega-pega!"]],
    [["A", "Do you like stories?", "Você gosta de histórias?"], ["B", "Yes! My favorite story is about a brave little girl.", "Sim! Minha história favorita é sobre uma menina muito corajosa."], ["A", "I like songs! Let’s sing a song in English!", "Eu gosto de músicas! Vamos cantar uma música em inglês!"], ["B", "Yes! I know a song about colors!", "Sim! Eu sei uma música sobre as cores!"]]
  ],
  esk: [
    [["A", "¿Qué haces en la escuela?", "O que você faz na escola?"], ["B", "Leo, escribo y juego con mis amigos.", "Eu leio, escrevo e brinco com meus amigos."], ["A", "¿Cuál es tu clase favorita?", "Qual é a sua aula favorita?"], ["B", "¡Mi clase favorita es el español! ¡Me encanta cantar en español!", "Minha aula favorita é espanhol! Eu amo cantar em espanhol!"]],
    [["A", "¿Quién es tu mejor amigo?", "Quem é o seu melhor amigo?"], ["B", "Mi mejor amiga es Sofía. Jugamos juntas todos los días.", "Minha melhor amiga é a Sofia. Nós brincamos juntas todos os dias."], ["A", "¿A qué juegan?", "Do que vocês brincam?"], ["B", "Jugamos al escondite y dibujamos.", "Nós brincamos de esconde-esconde e desenhamos."]],
    [["A", "¿Cuándo es tu cumpleaños?", "Quando é o seu aniversário?"], ["B", "Mi cumpleaños es en junio. ¡Voy a cumplir diez años!", "Meu aniversário é em junho. Eu vou fazer dez anos!"], ["A", "¿Qué quieres para tu cumpleaños?", "O que você quer de aniversário?"], ["B", "¡Quiero una bicicleta! ¡Una bicicleta roja!", "Eu quero uma bicicleta! Uma bicicleta vermelha!"]],
    [["A", "¿Quieres ir al parque?", "Você quer ir ao parque?"], ["B", "¡Sí! ¡Vamos a jugar en el columpio!", "Sim! Vamos brincar no balanço!"], ["A", "¡Me encanta el tobogán! ¡Es muy divertido!", "Eu amo o escorregador! É muito divertido!"], ["B", "¡Vamos a correr y a jugar al pilla-pilla!", "Vamos correr e brincar de pega-pega!"]],
    [["A", "¿Te gustan los cuentos?", "Você gosta de histórias?"], ["B", "¡Sí! Mi cuento favorito es sobre una niña muy valiente.", "Sim! Minha história favorita é sobre uma menina muito corajosa."], ["A", "¡Me gustan las canciones! ¡Vamos a cantar una canción en español!", "Eu gosto de músicas! Vamos cantar uma música em espanhol!"], ["B", "¡Sí! ¡Conozco una canción sobre los colores!", "Sim! Eu sei uma música sobre as cores!"]]
  ]
};

// ---------- Avançado ampliado ----------
// 8 frases novas por idioma (nível C1), somadas às 12 do banco
// original: o Avançado passa a ter 20 frases por idioma e cada
// lição 21–30 traz 12 frases, quiz com 4 perguntas (3 de múltipla
// escolha + 1 de digitação) e um mini-diálogo do módulo. Temas, na
// ordem: (1) argumentação e debate, (2) linguagem formal e negócios,
// (3) mídia e notícias, (4) expressões e nuances, (5) hipóteses e
// condições, (6) cultura e sociedade, (7) persuasão e negociação,
// (8) fluência e revisão geral.
const ADVANCED_EXTRA = {
  en: [
    ["On the one hand, this policy protects workers; on the other hand, it may slow down the economy.", "Por um lado, esta política protege os trabalhadores; por outro lado, ela pode desacelerar a economia."],
    ["I would like to kindly request a formal meeting to discuss the terms of the agreement.", "Gostaria de solicitar gentilmente uma reunião formal para discutir os termos do acordo."],
    ["According to the latest reports, public opinion has shifted considerably in recent weeks.", "Segundo os últimos relatórios, a opinião pública mudou consideravelmente nas últimas semanas."],
    ["It is easier said than done, but with practice, fluency will come naturally.", "É mais fácil falar do que fazer, mas com prática a fluência virá naturalmente."],
    ["If I had known about the deadline, I would have finished the project much earlier.", "Se eu soubesse do prazo, teria terminado o projeto muito mais cedo."],
    ["Cultural diversity enriches a society and broadens the way people see the world.", "A diversidade cultural enriquece uma sociedade e amplia a forma como as pessoas veem o mundo."],
    ["We are prepared to make a concession, provided that both sides commit to the new deadline.", "Estamos dispostos a fazer uma concessão, desde que ambos os lados se comprometam com o novo prazo."],
    ["After years of practice, she finally speaks the language with confidence and ease.", "Depois de anos de prática, ela finalmente fala o idioma com confiança e naturalidade."]
  ],
  es: [
    ["Por un lado, esta política protege a los trabajadores; por otro lado, puede frenar la economía.", "Por um lado, esta política protege os trabalhadores; por outro lado, ela pode desacelerar a economia."],
    ["Me gustaría solicitar amablemente una reunión formal para discutir los términos del acuerdo.", "Gostaria de solicitar gentilmente uma reunião formal para discutir os termos do acordo."],
    ["Según los últimos informes, la opinión pública ha cambiado considerablemente en las últimas semanas.", "Segundo os últimos relatórios, a opinião pública mudou consideravelmente nas últimas semanas."],
    ["Decirlo es más fácil que hacerlo, pero con práctica la fluidez llegará de forma natural.", "É mais fácil falar do que fazer, mas com prática a fluência virá naturalmente."],
    ["Si hubiera sabido lo del plazo, habría terminado el proyecto mucho antes.", "Se eu soubesse do prazo, teria terminado o projeto muito mais cedo."],
    ["La diversidad cultural enriquece una sociedad y amplía la forma en que la gente ve el mundo.", "A diversidade cultural enriquece uma sociedade e amplia a forma como as pessoas veem o mundo."],
    ["Estamos dispuestos a hacer una concesión, siempre que ambas partes se comprometan con el nuevo plazo.", "Estamos dispostos a fazer uma concessão, desde que ambos os lados se comprometam com o novo prazo."],
    ["Después de años de práctica, por fin habla el idioma con confianza y naturalidad.", "Depois de anos de prática, ela finalmente fala o idioma com confiança e naturalidade."]
  ],
  pt: [
    ["Por um lado, esta política protege os trabalhadores; por outro lado, ela pode desacelerar a economia.", "Por um lado, esta política protege os trabalhadores; por outro lado, ela pode desacelerar a economia."],
    ["Gostaria de solicitar gentilmente uma reunião formal para discutir os termos do acordo.", "Gostaria de solicitar gentilmente uma reunião formal para discutir os termos do acordo."],
    ["Segundo os últimos relatórios, a opinião pública mudou consideravelmente nas últimas semanas.", "Segundo os últimos relatórios, a opinião pública mudou consideravelmente nas últimas semanas."],
    ["É mais fácil falar do que fazer, mas com prática a fluência virá naturalmente.", "É mais fácil falar do que fazer, mas com prática a fluência virá naturalmente."],
    ["Se eu soubesse do prazo, teria terminado o projeto muito mais cedo.", "Se eu soubesse do prazo, teria terminado o projeto muito mais cedo."],
    ["A diversidade cultural enriquece uma sociedade e amplia a forma como as pessoas veem o mundo.", "A diversidade cultural enriquece uma sociedade e amplia a forma como as pessoas veem o mundo."],
    ["Estamos dispostos a fazer uma concessão, desde que ambos os lados se comprometam com o novo prazo.", "Estamos dispostos a fazer uma concessão, desde que ambos os lados se comprometam com o novo prazo."],
    ["Depois de anos de prática, ela finalmente fala o idioma com confiança e naturalidade.", "Depois de anos de prática, ela finalmente fala o idioma com confiança e naturalidade."]
  ],
  fr: [
    ["D’un côté, cette politique protège les travailleurs ; de l’autre, elle risque de ralentir l’économie.", "Por um lado, esta política protege os trabalhadores; por outro lado, ela pode desacelerar a economia."],
    ["Je souhaiterais solliciter aimablement une réunion formelle pour discuter des termes de l’accord.", "Gostaria de solicitar gentilmente uma reunião formal para discutir os termos do acordo."],
    ["Selon les derniers rapports, l’opinion publique a beaucoup évolué ces dernières semaines.", "Segundo os últimos relatórios, a opinião pública mudou consideravelmente nas últimas semanas."],
    ["C’est plus facile à dire qu’à faire, mais avec de la pratique, la fluidité viendra naturellement.", "É mais fácil falar do que fazer, mas com prática a fluência virá naturalmente."],
    ["Si j’avais connu la date limite, j’aurais terminé le projet beaucoup plus tôt.", "Se eu soubesse do prazo, teria terminado o projeto muito mais cedo."],
    ["La diversité culturelle enrichit une société et élargit la façon dont les gens voient le monde.", "A diversidade cultural enriquece uma sociedade e amplia a forma como as pessoas veem o mundo."],
    ["Nous sommes prêts à faire une concession, à condition que les deux parties respectent le nouveau délai.", "Estamos dispostos a fazer uma concessão, desde que ambos os lados se comprometam com o novo prazo."],
    ["Après des années de pratique, elle parle enfin la langue avec confiance et aisance.", "Depois de anos de prática, ela finalmente fala o idioma com confiança e naturalidade."]
  ],
  uk: [
    ["З одного боку, ця політика захищає працівників, а з іншого — може сповільнити економіку.", "Por um lado, esta política protege os trabalhadores; por outro lado, ela pode desacelerar a economia."],
    ["Я хотів би ввічливо попросити про офіційну зустріч, щоб обговорити умови угоди.", "Gostaria de solicitar gentilmente uma reunião formal para discutir os termos do acordo."],
    ["За останніми звітами, громадська думка за останні тижні значно змінилася.", "Segundo os últimos relatórios, a opinião pública mudou consideravelmente nas últimas semanas."],
    ["Легше сказати, ніж зробити, але з практикою вільне володіння мовою прийде само.", "É mais fácil falar do que fazer, mas com prática a fluência virá naturalmente."],
    ["Якби я знав про крайній термін, я закінчив би проєкт набагато раніше.", "Se eu soubesse do prazo, teria terminado o projeto muito mais cedo."],
    ["Культурне розмаїття збагачує суспільство і розширює погляд людей на світ.", "A diversidade cultural enriquece uma sociedade e amplia a forma como as pessoas veem o mundo."],
    ["Ми готові піти на поступку, якщо обидві сторони дотримаються нового терміну.", "Estamos dispostos a fazer uma concessão, desde que ambos os lados se comprometam com o novo prazo."],
    ["Після багатьох років практики вона нарешті говорить цією мовою впевнено і вільно.", "Depois de anos de prática, ela finalmente fala o idioma com confiança e naturalidade."]
  ],
  de: [
    ["Einerseits schützt diese Politik die Arbeitnehmer, andererseits könnte sie die Wirtschaft bremsen.", "Por um lado, esta política protege os trabalhadores; por outro lado, ela pode desacelerar a economia."],
    ["Ich möchte höflich um ein formelles Treffen bitten, um die Bedingungen der Vereinbarung zu besprechen.", "Gostaria de solicitar gentilmente uma reunião formal para discutir os termos do acordo."],
    ["Den neuesten Berichten zufolge hat sich die öffentliche Meinung in den letzten Wochen deutlich verändert.", "Segundo os últimos relatórios, a opinião pública mudou consideravelmente nas últimas semanas."],
    ["Es ist leichter gesagt als getan, aber mit Übung wird man von selbst fließend sprechen.", "É mais fácil falar do que fazer, mas com prática a fluência virá naturalmente."],
    ["Wenn ich die Frist gekannt hätte, hätte ich das Projekt viel früher fertiggestellt.", "Se eu soubesse do prazo, teria terminado o projeto muito mais cedo."],
    ["Kulturelle Vielfalt bereichert eine Gesellschaft und erweitert die Sicht der Menschen auf die Welt.", "A diversidade cultural enriquece uma sociedade e amplia a forma como as pessoas veem o mundo."],
    ["Wir sind bereit, ein Zugeständnis zu machen, sofern sich beide Seiten an die neue Frist halten.", "Estamos dispostos a fazer uma concessão, desde que ambos os lados se comprometam com o novo prazo."],
    ["Nach vielen Jahren Übung spricht sie die Sprache endlich mit Selbstvertrauen und Leichtigkeit.", "Depois de anos de prática, ela finalmente fala o idioma com confiança e naturalidade."]
  ],
  ar: [
    ["من ناحية، هذه السياسة تحمي العمال، ومن ناحية أخرى قد تُبطئ الاقتصاد.", "Por um lado, esta política protege os trabalhadores; por outro lado, ela pode desacelerar a economia."],
    ["أود أن أطلب بلطف عقد اجتماع رسمي لمناقشة شروط الاتفاق.", "Gostaria de solicitar gentilmente uma reunião formal para discutir os termos do acordo."],
    ["وفقاً لأحدث التقارير، تغير الرأي العام كثيراً في الأسابيع الأخيرة.", "Segundo os últimos relatórios, a opinião pública mudou consideravelmente nas últimas semanas."],
    ["من السهل قول ذلك أكثر من فعله، لكن مع الممارسة تأتي الطلاقة بشكل طبيعي.", "É mais fácil falar do que fazer, mas com prática a fluência virá naturalmente."],
    ["لو كنت أعرف الموعد النهائي، لكنت أنهيت المشروع قبل ذلك بكثير.", "Se eu soubesse do prazo, teria terminado o projeto muito mais cedo."],
    ["التنوع الثقافي يُغني المجتمع ويوسّع نظرة الناس إلى العالم.", "A diversidade cultural enriquece uma sociedade e amplia a forma como as pessoas veem o mundo."],
    ["نحن مستعدون لتقديم تنازل، بشرط أن يلتزم الطرفان بالموعد الجديد.", "Estamos dispostos a fazer uma concessão, desde que ambos os lados se comprometam com o novo prazo."],
    ["بعد سنوات من الممارسة، أصبحت أخيراً تتحدث اللغة بثقة وسهولة.", "Depois de anos de prática, ela finalmente fala o idioma com confiança e naturalidade."]
  ],
  ja: [
    ["一方で、この政策は労働者を守りますが、他方で経済を遅らせるかもしれません。", "Por um lado, esta política protege os trabalhadores; por outro lado, ela pode desacelerar a economia."],
    ["契約の条件について話し合うため、正式な会議をお願いしたいと思います。", "Gostaria de solicitar gentilmente uma reunião formal para discutir os termos do acordo."],
    ["最新の報告によると、ここ数週間で世論は大きく変わりました。", "Segundo os últimos relatórios, a opinião pública mudou consideravelmente nas últimas semanas."],
    ["言うは易く行うは難しですが、練習すれば自然に流暢に話せるようになります。", "É mais fácil falar do que fazer, mas com prática a fluência virá naturalmente."],
    ["締め切りを知っていたら、もっと早くプロジェクトを終えていたでしょう。", "Se eu soubesse do prazo, teria terminado o projeto muito mais cedo."],
    ["文化の多様性は社会を豊かにし、人々の世界の見方を広げます。", "A diversidade cultural enriquece uma sociedade e amplia a forma como as pessoas veem o mundo."],
    ["両方が新しい締め切りを守るなら、私たちは譲歩する用意があります。", "Estamos dispostos a fazer uma concessão, desde que ambos os lados se comprometam com o novo prazo."],
    ["何年もの練習のあと、彼女はついに自信を持って自然にその言語を話せるようになりました。", "Depois de anos de prática, ela finalmente fala o idioma com confiança e naturalidade."]
  ],
  enk: [
    ["Yesterday I played hide and seek with my friends.", "Ontem eu brinquei de esconde-esconde com meus amigos."],
    ["My little brother loves dinosaurs.", "Meu irmãozinho adora dinossauros."],
    ["On Sunday, we go to the park with our dog.", "No domingo, nós vamos ao parque com nosso cachorro."],
    ["I want to be a teacher when I grow up.", "Eu quero ser professor(a) quando crescer."],
    ["The rainbow has many colors: red, yellow and blue.", "O arco-íris tem muitas cores: vermelho, amarelo e azul."],
    ["I can ride my bike very fast!", "Eu sei andar de bicicleta muito rápido!"],
    ["My grandma tells the best stories.", "Minha avó conta as melhores histórias."],
    ["I am learning English because I love to talk with new friends.", "Eu estou aprendendo inglês porque amo conversar com novos amigos."]
  ],
  esk: [
    ["Ayer jugué al escondite con mis amigos.", "Ontem eu brinquei de esconde-esconde com meus amigos."],
    ["A mi hermanito le encantan los dinosaurios.", "Meu irmãozinho adora dinossauros."],
    ["El domingo vamos al parque con nuestro perro.", "No domingo, nós vamos ao parque com nosso cachorro."],
    ["Quiero ser maestro cuando sea mayor.", "Eu quero ser professor quando crescer."],
    ["El arcoíris tiene muchos colores: rojo, amarillo y azul.", "O arco-íris tem muitas cores: vermelho, amarelo e azul."],
    ["¡Sé montar en bicicleta muy rápido!", "Eu sei andar de bicicleta muito rápido!"],
    ["Mi abuela cuenta las mejores historias.", "Minha avó conta as melhores histórias."],
    ["Estoy aprendiendo español porque me encanta hablar con nuevos amigos.", "Eu estou aprendendo espanhol porque amo conversar com novos amigos."]
  ]

};

// Pronúncia das 8 frases novas do Avançado, no mesmo formato do
// guia existente (só para os idiomas mais difíceis: francês, ucraniano,
// alemão, árabe e japonês). Índices alinhados com ADVANCED_EXTRA.
const PRONUNCIATION_ADVANCED_EXTRA = {
  fr: ["dã cô-tê, sêt po-li-tík pro-têj lê tra-vai-iêr ; de lôtre, êl risk de rã-lãn-tír lê-ko-no-mí", "je su-ê-te-rê so-li-si-tê ê-ma-ble-mã un rê-u-ni-õ for-mél pur dis-ku-tê dê térm de la-cór", "se-lõ lê dêr-ni-ê ra-pór, lo-pi-ni-õ pu-blík a bô-cú ê-vo-lu-ê sê dêr-ni-êr se-mên", "sê plu fa-síl a dír ka fêr, mê a-vék de la pra-tík, la flu-i-di-tê vi-ãn-drá na-tu-rél-mã", "si ja-vê co-nu la dát li-mít, jô-rê têr-mi-nê le pro-jê bô-cú plu tô", "la di-vêr-si-tê kul-tu-rél ã-ri-chí un so-si-ê-tê ê ê-lar-jí la fa-sõ dõ lê jã vuá le mõd", "nu sôm prê a fêr un kõ-sê-si-õ, a kõ-di-si-õ ke lê dêu par-tí res-pékt le nu-vô dê-lê", "a-prê dê za-nê de pra-tík, êl párl ã-fã la lãg a-vék kõ-fi-ãs ê ê-zãs"],
  uk: ["Z odnoho boku, tsya polityka zakhyshchaye pratsivnykiv, a z inshoho — mozhe spovilnyty ekonomiku. (lê-se: z od-nô-rô bô-ku, tsia po-lí-ti-ka za-rri-chái-e pra-tsiv-ni-kív, a z ín-cho-rô — mô-je spo-víl-ni-ti ê-ko-nô-mi-ku)", "Ya khotiv by vvichlyvo poprosyty pro ofitsiynu zustrich, shchob obhovoryty umovy uhody. (lê-se: iá ro-tív bi vvítch-li-vo po-pro-sí-ti pro o-fi-tsíi-nu zús-tritch, chob ob-ro-vo-rí-ti u-mô-vi u-rô-di)", "Za ostannimy zvitamy, hromadska dumka za ostanni tyzhni znachno zminylasya. (lê-se: za os-tán-ni-mi zví-ta-mi, rro-mád-ska dúm-ka za os-tán-ni tíj-ni znátch-no zmi-ní-la-sia)", "Lehshe skazaty, nizh zrobyty, ale z praktykoyu vilne volodinnya movoyu pryyde samo. (lê-se: lér-che ska-zá-ti, nij zro-bí-ti, á-le z prac-tí-ko-iu víl-ne vo-lo-dín-nia mô-vo-iu príi-de sá-mo)", "Yakby ya znav pro krayniy termin, ya zakinchyv by proyekt nabahato ranishe. (lê-se: iák-bi iá znáv pro crái-nii tér-min, iá za-kin-tchív bi pro-iékt na-ba-rá-to rá-ni-che)", "Kulturne rozmayittya zbahachuye suspilstvo i rozshyryuye pohlyad lyudey na svit. (lê-se: cul-túr-ne roz-ma-í-tia zba-ra-tchú-ie sus-píl-stvo i roz-chi-ríu-ie pó-rliad liu-déi na svít)", "My hotovi pity na postupku, yakshcho obydvi storony dotrymayutsya novoho terminu. (lê-se: mí ro-tô-vi pí-ti na pos-túp-ku, iak-chô o-bíd-vi sto-rô-ni do-tri-má-iut-sia nô-vo-rô tér-mi-nu)", "Pislya bahatokh rokiv praktyky vona nareshti hovoryt tsiyeyu movoyu vpevneno i vilno. (lê-se: pís-lia ba-ra-tiórr rô-kív prac-tí-ki vo-ná na-réch-ti ro-vô-rít tsí-e-iu mô-vo-iu vpév-ne-no i víl-no)"],
  de: ["ái-ner-záits chú-tst dí-ze po-li-tík di ár-báit-nê-mer, án-der-er-záits kên-te zi di vírt-chaft brém-zen", "irr mêrr-te rêf-lirr um áin for-mé-les tréf-fen bí-ten, um di be-díng-unguen dér fer-áin-ba-rung tsu be-chpré-rren", "den nói-es-ten be-rírr-ten tsu-fól-gue rat zirr di êf-fent-lirre mái-nung in den léts-ten vô-rren tói-tlirr fer-ên-dert", "es ist lái-rr-ter gue-zágt als gue-tán, á-ber mit ú-bung vírt man fon zélbst flí-send chpré-rren", "vén irr di frist gue-kánt réte, réte irr das pro-iékt fil frú-er fér-tirr-gue-chtélt", "cul-tu-ré-le fílfalt be-rái-rrert áine gue-zél-chaft unt er-vái-tert di zirrtt dér mén-chen áuf di vélt", "vír zint be-ráit, áin tsú-gue-chtênt-nis tsu márren, zo-férn zirr bái-de záiten an di nói-e frist rál-ten", "narr fí-len iá-ren ú-bung chprírrt zi di chprá-rre ént-lirr mit zélbst-fer-tráu-en unt lái-rr-tirr-káit"],
  ar: ["Min nahiya, hadhihi as-siyasa tahmi al-'ummal, wa min nahiya ukhra qad tubti'u al-iqtisad. (lê-se: min na-rí-ia, rá-dji-ri as-si-iá-sa tar-mí al-um-mál, ua min na-rí-ia úr-ra cad tub-tí-u al-ic-ti-sád)", "Awaddu an atluba bi-lutf 'aqd ijtima' rasmi li-munaqashat shurut al-ittifaq. (lê-se: a-uád-du an at-lú-ba bi-lútf áqd idj-ti-má rás-mi li-mu-ná-ca-chat chu-rút al-it-ti-fác)", "Wafqan li-ahdath at-taqarir, taghayyara ar-ra'y al-'amm kathiran fi al-asabi' al-akhira. (lê-se: uaf-cán li-ár-dat at-ta-ca-rír, ta-rái-ia-ra ar-rái al-âmm ka-tí-ran fi al-a-sá-bi al-a-rí-ra)", "Min as-sahl qawl dhalik akthar min fi'lih, lakin ma'a al-mumarasa ta'ti at-talaqa bi-shakl tabi'i. (lê-se: min as-sárl cául dá-lik ák-tar min fí-li, lá-kin má-a al-mu-má-ra-sa tá-ti at-ta-lá-ca bi-chákl ta-bí-i)", "Law kuntu a'rifu al-maw'id an-niha'i, la-kuntu anhaytu al-mashru' qabla dhalik bi-kathir. (lê-se: láu kún-tu a-rí-fu al-máu-id an-ni-rá-i, la-kún-tu an-rái-tu al-mach-rú cáb-la dá-lik bi-ka-tír)", "At-tanawwu' ath-thaqafi yughni al-mujtama' wa yuwassi'u nazrat an-nas ila al-'alam. (lê-se: at-ta-náu-u at-ta-cá-fi iúr-ni al-mudj-tá-ma ua iu-uás-si-u náz-rat an-nás í-la al-á-lam)", "Nahnu musta'iddun li-taqdim tanazul, bi-shart an yaltazima at-tarafan bi-al-maw'id al-jadid. (lê-se: nár-nu mus-tá-id-dun li-tac-dím ta-ná-zul, bi-chárt an ial-tá-zi-ma at-ta-ra-fán bi-al-máu-id al-dja-díd)", "Ba'da sanawat min al-mumarasa, asbahat akhiraan tatahaddathu al-lugha bi-thiqa wa suhula. (lê-se: bá-da sa-na-uát min al-mu-má-ra-sa, as-bá-rat a-rí-ran ta-ta-rád-da-tu al-lú-ra bi-tí-ca ua su-rú-la)"],
  ja: ["Ippou de, kono seisaku wa roudousha o mamorimasu ga, tahou de keizai o okuraseru kamoshiremasen. (lê-se: ip-pô dê, kô-nô sêi-sá-ku uá rô-dô-chá ô ma-mô-ri-más gá, tá-rô dê kêi-zái ô ô-ku-rá-sê-ru ká-mo-chi-rê-má-sên)", "Keiyaku no jouken ni tsuite hanashiau tame, seishiki na kaigi o onegai shitai to omoimasu. (lê-se: kêi-iá-ku nô djô-kên ni tsúi-tê rá-ná-chi-áu tá-mê, sêi-chi-ki na kái-gui ô ô-nê-gái chi-tái tô ô-môi-más)", "Saishin no houkoku ni yoru to, koko suushuukan de seron wa ookiku kawarimashita. (lê-se: sái-chín nô rô-kô-ku ni iô-ru tô, kô-ko sû-chû-kán dê sê-rôn uá ô-ki-ku ká-uá-ri-má-chi-tá)", "Iu wa yasuku okonau wa katashi desu ga, renshuu sureba shizen ni ryuuchou ni hanaseru you ni narimasu. (lê-se: íu uá iá-su-ku ô-kô-náu uá ka-tá-chi dês gá, rên-chû su-rê-bá chi-zên ni riú-tchô ni rá-ná-sê-ru iô ni ná-ri-más)", "Shimekiri o shitteitara, motto hayaku purojekuto o oeteita deshou. (lê-se: chi-mê-kí-ri ô chit-têi-tá-ra, mót-tô rá-iá-ku pu-rô-djê-ku-tô ô ô-ê-têi-tá dê-chô)", "Bunka no tayousei wa shakai o yutaka ni shi, hitobito no sekai no mikata o hirogemasu. (lê-se: bún-ká nô tá-iô-sêi uá chá-kái ô iu-tá-ká ni chi, ri-tô-bí-tô nô sê-kái nô mi-ká-tá ô ri-rô-guê-más)", "Ryouhou ga atarashii shimekiri o mamoru nara, watashitachi wa jouho suru youi ga arimasu. (lê-se: riô-rô gá a-tá-rá-chiii chi-mê-kí-ri ô ma-mô-ru ná-ra, uá-tá-chi-tá-tchi uá djô-rô sú-ru iôi gá a-ri-más)", "Nannen mo no renshuu no ato, kanojo wa tsuini jishin o motte shizen ni sono gengo o hanaseru you ni narimashita. (lê-se: nán-nên mô nô rên-chû nô á-tô, ká-nô-djo uá tsuí-ni djí-chín ô mót-tê chi-zên ni sô-nô guên-gô ô rá-ná-sê-ru iô ni ná-ri-má-chi-tá)"],
  enk: ["iés-ter-dêi ái plêid ráid ênd sík uíf mái frénds", "mái lí-tol bró-der lóvs dái-no-sors", "ón sân-dêi, uí gôu tu dê párc uíf áuar dóg", "ái uónt tu bí a tí-tcher uén ái grôu áp", "dê rêin-bôu réz mé-ni cô-lors: réd, iê-lou ênd blú", "ái kén ráid mái báik véri fést", "mái grênd-ma téls dê bést stó-ris", "ái ém lér-ning ín-glish bi-cóz ái lóv tu tólk uíf niu frénds"],
  esk: ["a-iêr ju-guê ál ês-con-dí-tê con mis a-mí-gos", "a mi êr-ma-ní-to lê ên-cán-tan los di-no-sáu-rios", "êl do-mín-go bá-mos ál pár-ke con nuês-tro pé-rro", "kiê-ro sêr ma-ês-tro cuán-do sê-a ma-iór", "êl ar-co-í-ris tiê-nê mú-tchos co-ló-res: rô-rro, a-ma-rí-lho i a-zúl", "sê mon-tár ên bi-si-clê-ta múi rá-pi-do", "mi a-buê-la cuên-ta las mê-ró-res is-tó-rias", "ês-tói a-prên-di-ên-do ês-pa-nhól por-kê mê ên-cán-ta a-blár con nuê-vos a-mí-gos"]
};

// Mini-diálogos do Avançado: um por módulo (Debates e argumentos,
// Negócios e formalidade, Literatura e mídia, Nuances e expressões,
// Fluência e revisão), com 4 falas (A/B) e tradução em português, em
// registro mais formal e elaborado que os diálogos do Intermediário.
const ADVANCED_DIALOGUES = {
  en: [
    [["A", "I must respectfully disagree with your point about taxes.", "Preciso discordar respeitosamente do seu ponto sobre os impostos."], ["B", "I understand your concern, but the data tells a different story.", "Entendo sua preocupação, mas os dados contam outra história."], ["A", "The data may be correct, yet the impact on families is real.", "Os dados podem estar certos, mas o impacto nas famílias é real."], ["B", "That is a fair point. Let us look for a solution that helps everyone.", "Esse é um ponto justo. Vamos buscar uma solução que ajude a todos."]],
    [["A", "Good morning. Thank you for meeting with us today.", "Bom dia. Obrigado por se reunir conosco hoje."], ["B", "It is a pleasure. Shall we begin with the contract?", "É um prazer. Vamos começar pelo contrato?"], ["A", "Of course. We would like to discuss the delivery dates first.", "Claro. Gostaríamos de discutir as datas de entrega primeiro."], ["B", "Certainly. We can adjust the schedule if that helps.", "Certamente. Podemos ajustar o cronograma, se isso ajudar."]],
    [["A", "Have you read the new novel by that famous author?", "Você leu o novo romance daquele autor famoso?"], ["B", "Yes, I finished it last week. The ending surprised me.", "Sim, terminei na semana passada. O final me surpreendeu."], ["A", "The newspapers say it is the book of the year.", "Os jornais dizem que é o livro do ano."], ["B", "I agree. The language is beautiful and the story is deep.", "Concordo. A linguagem é bela e a história é profunda."]],
    [["A", "In English, 'actually' does not mean 'atualmente'.", "Em inglês, 'actually' não significa 'atualmente'."], ["B", "Really? What does it mean, then?", "Sério? O que significa, então?"], ["A", "It means 'na verdade'. A false friend, as we say.", "Significa 'na verdade'. Um falso cognato, como dizemos."], ["B", "That is tricky! I will remember that.", "Isso é complicado! Vou lembrar disso."]],
    [["A", "You speak so fluently now! What changed?", "Você fala com tanta fluência agora! O que mudou?"], ["B", "I started speaking every day, even when I made mistakes.", "Comecei a falar todos os dias, mesmo cometendo erros."], ["A", "That takes courage. Do you still study grammar?", "Isso exige coragem. Você ainda estuda gramática?"], ["B", "Yes, but now I learn it through reading and talking.", "Sim, mas agora aprendo através da leitura e da conversa."]]
  ],
  es: [
    [["A", "Debo discrepar respetuosamente de su punto sobre los impuestos.", "Preciso discordar respeitosamente do seu ponto sobre os impostos."], ["B", "Entiendo su preocupación, pero los datos cuentan otra historia.", "Entendo sua preocupação, mas os dados contam outra história."], ["A", "Los datos pueden ser correctos, pero el impacto en las familias es real.", "Os dados podem estar certos, mas o impacto nas famílias é real."], ["B", "Es un punto justo. Busquemos una solución que ayude a todos.", "Esse é um ponto justo. Vamos buscar uma solução que ajude a todos."]],
    [["A", "Buenos días. Gracias por reunirse con nosotros hoy.", "Bom dia. Obrigado por se reunir conosco hoje."], ["B", "Es un placer. ¿Empezamos con el contrato?", "É um prazer. Vamos começar pelo contrato?"], ["A", "Por supuesto. Nos gustaría hablar primero de las fechas de entrega.", "Claro. Gostaríamos de discutir as datas de entrega primeiro."], ["B", "Claro. Podemos ajustar el calendario si eso ayuda.", "Certamente. Podemos ajustar o cronograma, se isso ajudar."]],
    [["A", "¿Has leído la nueva novela de ese autor famoso?", "Você leu o novo romance daquele autor famoso?"], ["B", "Sí, la terminé la semana pasada. El final me sorprendió.", "Sim, terminei na semana passada. O final me surpreendeu."], ["A", "Los periódicos dicen que es el libro del año.", "Os jornais dizem que é o livro do ano."], ["B", "Estoy de acuerdo. El lenguaje es hermoso y la historia es profunda.", "Concordo. A linguagem é bela e a história é profunda."]],
    [["A", "En español, 'embarazada' no significa 'embaraçada'.", "Em espanhol, 'embarazada' não significa 'embaraçada'."], ["B", "¿De verdad? ¿Qué significa, entonces?", "Sério? O que significa, então?"], ["A", "Significa 'grávida'. Es un falso amigo, como decimos.", "Significa 'grávida'. Um falso cognato, como dizemos."], ["B", "¡Qué difícil! Lo recordaré.", "Isso é complicado! Vou lembrar disso."]],
    [["A", "¡Ahora hablas con tanta fluidez! ¿Qué cambió?", "Você fala com tanta fluência agora! O que mudou?"], ["B", "Empecé a hablar todos los días, aunque cometiera errores.", "Comecei a falar todos os dias, mesmo cometendo erros."], ["A", "Eso exige valor. ¿Sigues estudiando gramática?", "Isso exige coragem. Você ainda estuda gramática?"], ["B", "Sí, pero ahora la aprendo leyendo y conversando.", "Sim, mas agora aprendo através da leitura e da conversa."]]
  ],
  pt: [
    [["A", "Preciso discordar respeitosamente do seu ponto sobre os impostos.", "Preciso discordar respeitosamente do seu ponto sobre os impostos."], ["B", "Entendo sua preocupação, mas os dados contam outra história.", "Entendo sua preocupação, mas os dados contam outra história."], ["A", "Os dados podem estar certos, mas o impacto nas famílias é real.", "Os dados podem estar certos, mas o impacto nas famílias é real."], ["B", "Esse é um ponto justo. Vamos buscar uma solução que ajude a todos.", "Esse é um ponto justo. Vamos buscar uma solução que ajude a todos."]],
    [["A", "Bom dia. Obrigado por se reunir conosco hoje.", "Bom dia. Obrigado por se reunir conosco hoje."], ["B", "É um prazer. Vamos começar pelo contrato?", "É um prazer. Vamos começar pelo contrato?"], ["A", "Claro. Gostaríamos de discutir as datas de entrega primeiro.", "Claro. Gostaríamos de discutir as datas de entrega primeiro."], ["B", "Certamente. Podemos ajustar o cronograma, se isso ajudar.", "Certamente. Podemos ajustar o cronograma, se isso ajudar."]],
    [["A", "Você leu o novo romance daquele autor famoso?", "Você leu o novo romance daquele autor famoso?"], ["B", "Sim, terminei na semana passada. O final me surpreendeu.", "Sim, terminei na semana passada. O final me surpreendeu."], ["A", "Os jornais dizem que é o livro do ano.", "Os jornais dizem que é o livro do ano."], ["B", "Concordo. A linguagem é bela e a história é profunda.", "Concordo. A linguagem é bela e a história é profunda."]],
    [["A", "Em português, a palavra 'saudade' não tem tradução exata em outras línguas.", "Em português, a palavra 'saudade' não tem tradução exata em outras línguas."], ["B", "Sério? Como você explica esse sentimento?", "Sério? Como você explica esse sentimento?"], ["A", "É a falta de alguém ou de um lugar que amamos. É saudade e é amor ao mesmo tempo.", "É a falta de alguém ou de um lugar que amamos. É saudade e é amor ao mesmo tempo."], ["B", "Que bonito! Agora entendo por que os brasileiros falam tanto dela.", "Que bonito! Agora entendo por que os brasileiros falam tanto dela."]],
    [["A", "Você fala com tanta fluência agora! O que mudou?", "Você fala com tanta fluência agora! O que mudou?"], ["B", "Comecei a falar todos os dias, mesmo cometendo erros.", "Comecei a falar todos os dias, mesmo cometendo erros."], ["A", "Isso exige coragem. Você ainda estuda gramática?", "Isso exige coragem. Você ainda estuda gramática?"], ["B", "Sim, mas agora aprendo através da leitura e da conversa.", "Sim, mas agora aprendo através da leitura e da conversa."]]
  ],
  fr: [
    [["A", "Je dois respectueusement exprimer mon désaccord avec votre point sur les impôts.", "Preciso discordar respeitosamente do seu ponto sobre os impostos."], ["B", "Je comprends votre préoccupation, mais les chiffres racontent une autre histoire.", "Entendo sua preocupação, mas os dados contam outra história."], ["A", "Les chiffres sont peut-être exacts, mais l’impact sur les familles est réel.", "Os dados podem estar certos, mas o impacto nas famílias é real."], ["B", "C’est un point juste. Cherchons une solution qui aide tout le monde.", "Esse é um ponto justo. Vamos buscar uma solução que ajude a todos."]],
    [["A", "Bonjour. Merci de nous recevoir aujourd’hui.", "Bom dia. Obrigado por se reunir conosco hoje."], ["B", "Avec plaisir. Commençons par le contrat ?", "É um prazer. Vamos começar pelo contrato?"], ["A", "Bien sûr. Nous aimerions d’abord discuter des dates de livraison.", "Claro. Gostaríamos de discutir as datas de entrega primeiro."], ["B", "Certainement. Nous pouvons adapter le calendrier si cela vous aide.", "Certamente. Podemos ajustar o cronograma, se isso ajudar."]],
    [["A", "Avez-vous lu le nouveau roman de cet auteur célèbre ?", "Você leu o novo romance daquele autor famoso?"], ["B", "Oui, je l’ai terminé la semaine dernière. La fin m’a surpris(e).", "Sim, terminei na semana passada. O final me surpreendeu."], ["A", "Les journaux disent que c’est le livre de l’année.", "Os jornais dizem que é o livro do ano."], ["B", "Je suis d’accord. La langue est belle et l’histoire est profonde.", "Concordo. A linguagem é bela e a história é profunda."]],
    [["A", "En français, « actuellement » ne veut pas dire « actually ».", "Em francês, 'actuellement' não significa 'actually'."], ["B", "Vraiment ? Qu’est-ce que cela veut dire, alors ?", "Sério? O que significa, então?"], ["A", "Cela veut dire « en ce moment ». C’est un faux ami, comme on dit.", "Significa 'neste momento'. Um falso cognato, como dizemos."], ["B", "C’est difficile ! Je vais m’en souvenir.", "Isso é complicado! Vou lembrar disso."]],
    [["A", "Tu parles avec tellement d’aisance maintenant ! Qu’est-ce qui a changé ?", "Você fala com tanta fluência agora! O que mudou?"], ["B", "J’ai commencé à parler tous les jours, même quand je faisais des erreurs.", "Comecei a falar todos os dias, mesmo cometendo erros."], ["A", "Cela demande du courage. Tu étudies encore la grammaire ?", "Isso exige coragem. Você ainda estuda gramática?"], ["B", "Oui, mais maintenant je l’apprends en lisant et en parlant.", "Sim, mas agora aprendo através da leitura e da conversa."]]
  ],
  uk: [
    [["A", "Я мушу з повагою не погодитися з вашою думкою про податки.", "Preciso discordar respeitosamente do seu ponto sobre os impostos."], ["B", "Я розумію ваше занепокоєння, але дані розповідають іншу історію.", "Entendo sua preocupação, mas os dados contam outra história."], ["A", "Дані можуть бути правильними, але вплив на родини реальний.", "Os dados podem estar certos, mas o impacto nas famílias é real."], ["B", "Це справедливе зауваження. Шукаймо рішення, яке допоможе всім.", "Esse é um ponto justo. Vamos buscar uma solução que ajude a todos."]],
    [["A", "Доброго дня. Дякую, що зустрілися з нами сьогодні.", "Bom dia. Obrigado por se reunir conosco hoje."], ["B", "Із задоволенням. Почнемо з договору?", "É um prazer. Vamos começar pelo contrato?"], ["A", "Звичайно. Спочатку ми хотіли б обговорити дати доставки.", "Claro. Gostaríamos de discutir as datas de entrega primeiro."], ["B", "Безумовно. Ми можемо скоригувати графік, якщо це допоможе.", "Certamente. Podemos ajustar o cronograma, se isso ajudar."]],
    [["A", "Ви читали новий роман того відомого автора?", "Você leu o novo romance daquele autor famoso?"], ["B", "Так, я закінчив його минулого тижня. Кінцівка мене здивувала.", "Sim, terminei na semana passada. O final me surpreendeu."], ["A", "Газети кажуть, що це книжка року.", "Os jornais dizem que é o livro do ano."], ["B", "Я згоден. Мова красива, а історія глибока.", "Concordo. A linguagem é bela e a história é profunda."]],
    [["A", "В українській мові «будь ласка» означає і «por favor», і «de nada».", "Em ucraniano, 'будь ласка' significa tanto 'por favor' quanto 'de nada'."], ["B", "Справді? Як це можливо?", "Sério? Como isso é possível?"], ["A", "Це залежить від ситуації. Мова сповнена таких нюансів.", "Depende da situação. O idioma está cheio de nuances como essa."], ["B", "Це складно! Але я це запам’ятаю.", "Isso é complicado! Mas vou lembrar disso."]],
    [["A", "Тепер ти говориш так вільно! Що змінилося?", "Você fala com tanta fluência agora! O que mudou?"], ["B", "Я почав говорити щодня, навіть коли робив помилки.", "Comecei a falar todos os dias, mesmo cometendo erros."], ["A", "Це потребує сміливості. Ти ще вивчаєш граматику?", "Isso exige coragem. Você ainda estuda gramática?"], ["B", "Так, але тепер я вчу її через читання і розмови.", "Sim, mas agora aprendo através da leitura e da conversa."]]
  ],
  de: [
    [["A", "Ich muss Ihrem Punkt über Steuern respektvoll widersprechen.", "Preciso discordar respeitosamente do seu ponto sobre os impostos."], ["B", "Ich verstehe Ihre Sorge, aber die Daten erzählen eine andere Geschichte.", "Entendo sua preocupação, mas os dados contam outra história."], ["A", "Die Daten mögen stimmen, aber die Auswirkung auf Familien ist real.", "Os dados podem estar certos, mas o impacto nas famílias é real."], ["B", "Das ist ein fairer Punkt. Suchen wir eine Lösung, die allen hilft.", "Esse é um ponto justo. Vamos buscar uma solução que ajude a todos."]],
    [["A", "Guten Morgen. Vielen Dank, dass Sie uns heute empfangen.", "Bom dia. Obrigado por se reunir conosco hoje."], ["B", "Gern geschehen. Sollen wir mit dem Vertrag beginnen?", "É um prazer. Vamos começar pelo contrato?"], ["A", "Natürlich. Wir möchten zuerst die Liefertermine besprechen.", "Claro. Gostaríamos de discutir as datas de entrega primeiro."], ["B", "Selbstverständlich. Wir können den Zeitplan anpassen, wenn das hilft.", "Certamente. Podemos ajustar o cronograma, se isso ajudar."]],
    [["A", "Haben Sie den neuen Roman dieses berühmten Autors gelesen?", "Você leu o novo romance daquele autor famoso?"], ["B", "Ja, ich habe ihn letzte Woche beendet. Das Ende hat mich überrascht.", "Sim, terminei na semana passada. O final me surpreendeu."], ["A", "Die Zeitungen sagen, es sei das Buch des Jahres.", "Os jornais dizem que é o livro do ano."], ["B", "Ich stimme zu. Die Sprache ist schön und die Geschichte ist tief.", "Concordo. A linguagem é bela e a história é profunda."]],
    [["A", "Auf Deutsch bedeutet 'aktuell' nicht 'actually' auf Englisch.", "Em alemão, 'aktuell' não significa 'actually' em inglês."], ["B", "Wirklich? Was bedeutet es dann?", "Sério? O que significa, então?"], ["A", "Es bedeutet 'im Moment'. Ein falscher Freund, wie man sagt.", "Significa 'neste momento'. Um falso cognato, como dizemos."], ["B", "Das ist schwierig! Ich werde es mir merken.", "Isso é complicado! Vou lembrar disso."]],
    [["A", "Du sprichst jetzt so fließend! Was hat sich geändert?", "Você fala com tanta fluência agora! O que mudou?"], ["B", "Ich habe angefangen, jeden Tag zu sprechen, auch wenn ich Fehler gemacht habe.", "Comecei a falar todos os dias, mesmo cometendo erros."], ["A", "Das braucht Mut. Lernst du noch Grammatik?", "Isso exige coragem. Você ainda estuda gramática?"], ["B", "Ja, aber jetzt lerne ich sie durch Lesen und Sprechen.", "Sim, mas agora aprendo através da leitura e da conversa."]]
  ],
  ar: [
    [["A", "يجب أن أختلف معك باحترام حول مسألة الضرائب.", "Preciso discordar respeitosamente do seu ponto sobre os impostos."], ["B", "أفهم قلقك، لكن البيانات تحكي قصة مختلفة.", "Entendo sua preocupação, mas os dados contam outra história."], ["A", "قد تكون البيانات صحيحة، لكن تأثيرها على العائلات حقيقي.", "Os dados podem estar certos, mas o impacto nas famílias é real."], ["B", "هذه نقطة عادلة. لنبحث عن حل يساعد الجميع.", "Esse é um ponto justo. Vamos buscar uma solução que ajude a todos."]],
    [["A", "صباح الخير. شكراً لاجتماعكم معنا اليوم.", "Bom dia. Obrigado por se reunir conosco hoje."], ["B", "بكل سرور. هل نبدأ بالعقد؟", "É um prazer. Vamos começar pelo contrato?"], ["A", "بالطبع. نود أن نناقش أولاً مواعيد التسليم.", "Claro. Gostaríamos de discutir as datas de entrega primeiro."], ["B", "بالتأكيد. يمكننا تعديل الجدول إذا كان ذلك يساعد.", "Certamente. Podemos ajustar o cronograma, se isso ajudar."]],
    [["A", "هل قرأت الرواية الجديدة لذلك الكاتب المشهور؟", "Você leu o novo romance daquele autor famoso?"], ["B", "نعم، أنهيتها الأسبوع الماضي. النهاية فاجأتني.", "Sim, terminei na semana passada. O final me surpreendeu."], ["A", "تقول الصحف إنها كتاب العام.", "Os jornais dizem que é o livro do ano."], ["B", "أوافق. اللغة جميلة والقصة عميقة.", "Concordo. A linguagem é bela e a história é profunda."]],
    [["A", "في العربية، كلمة 'سلام' تعني 'paz' وأيضاً 'olá'.", "Em árabe, a palavra 'salam' significa 'paz' e também 'olá'."], ["B", "حقاً؟ كيف ذلك؟", "Sério? Como isso é possível?"], ["A", "يعتمد ذلك على السياق. اللغة مليئة بهذه الفروق الدقيقة.", "Depende do contexto. O idioma está cheio de nuances como essa."], ["B", "هذا صعب! لكنني سأتذكر ذلك.", "Isso é complicado! Mas vou lembrar disso."]],
    [["A", "أنت تتحدث بطلاقة الآن! ما الذي تغير؟", "Você fala com tanta fluência agora! O que mudou?"], ["B", "بدأت أتحدث كل يوم، حتى عندما كنت أرتكب الأخطاء.", "Comecei a falar todos os dias, mesmo cometendo erros."], ["A", "هذا يتطلب شجاعة. هل ما زلت تدرس النحو؟", "Isso exige coragem. Você ainda estuda gramática?"], ["B", "نعم، لكنني الآن أتعلمه من خلال القراءة والمحادثة.", "Sim, mas agora aprendo através da leitura e da conversa."]]
  ],
  ja: [
    [["A", "税金についてのあなたの意見には、敬意を持って反対しなければなりません。", "Preciso discordar respeitosamente do seu ponto sobre os impostos."], ["B", "ご心配は分かりますが、データは違う話をしています。", "Entendo sua preocupação, mas os dados contam outra história."], ["A", "データは正しいかもしれませんが、家族への影響は現実です。", "Os dados podem estar certos, mas o impacto nas famílias é real."], ["B", "それは公平な意見ですね。みんなを助ける解決策を探しましょう。", "Esse é um ponto justo. Vamos buscar uma solução que ajude a todos."]],
    [["A", "おはようございます。今日はお会いいただき、ありがとうございます。", "Bom dia. Obrigado por se reunir conosco hoje."], ["B", "こちらこそ。契約から始めましょうか。", "É um prazer. Vamos começar pelo contrato?"], ["A", "はい。まず納期について話し合いたいです。", "Claro. Gostaríamos de discutir as datas de entrega primeiro."], ["B", "もちろんです。お役に立つなら、スケジュールを調整できます。", "Certamente. Podemos ajustar o cronograma, se isso ajudar."]],
    [["A", "あの有名な作家の新しい小説を読みましたか。", "Você leu o novo romance daquele autor famoso?"], ["B", "はい、先週読み終えました。結末に驚きました。", "Sim, terminei na semana passada. O final me surpreendeu."], ["A", "新聞によると、今年の本だそうです。", "Os jornais dizem que é o livro do ano."], ["B", "そう思います。言葉が美しく、物語も深いです。", "Concordo. A linguagem é bela e a história é profunda."]],
    [["A", "日本語では、「すみません」は「desculpe」と「obrigado」の両方の意味があります。", "Em japonês, 'sumimasen' significa tanto 'desculpe' quanto 'obrigado'."], ["B", "本当ですか。どうしてですか。", "Sério? Como isso é possível?"], ["A", "文脈によります。日本語にはこういうニュアンスがたくさんあります。", "Depende do contexto. O japonês está cheio de nuances como essa."], ["B", "難しいですね！でも、覚えておきます。", "Isso é complicado! Mas vou lembrar disso."]],
    [["A", "今はとても流暢に話せますね！何が変わりましたか。", "Você fala com tanta fluência agora! O que mudou?"], ["B", "間違えても、毎日話すようになりました。", "Comecei a falar todos os dias, mesmo cometendo erros."], ["A", "勇気がいりますね。文法はまだ勉強していますか。", "Isso exige coragem. Você ainda estuda gramática?"], ["B", "はい、でも今は読書と会話を通して学んでいます。", "Sim, mas agora aprendo através da leitura e da conversa."]]
  ],
  enk: [
    [["A", "Yesterday I read a story about a magic castle.", "Ontem eu li uma história sobre um castelo mágico."], ["B", "Wow! What happened in the castle?", "Uau! O que aconteceu no castelo?"], ["A", "A little girl found a golden key and opened a magic door!", "Uma menina encontrou uma chave dourada e abriu uma porta mágica!"], ["B", "I love stories like that! Tell me more!", "Eu amo histórias assim! Me conta mais!"]],
    [["A", "What do you want to be when you grow up?", "O que você quer ser quando crescer?"], ["B", "I want to be a teacher, like you, Lili!", "Eu quero ser professora, como você, Lili!"], ["A", "That is wonderful! Teachers help children learn.", "Isso é maravilhoso! Os professores ajudam as crianças a aprender."], ["B", "And I want to speak English very well!", "E eu quero falar inglês muito bem!"]],
    [["A", "Do you know a word game? I say 'cat', you say a word with 't'!", "Você conhece um jogo de palavras? Eu digo 'cat', e você diz uma palavra com 't'!"], ["B", "Tiger! Now you say a word with 'r'!", "Tiger! Agora você diz uma palavra com 'r'!"], ["A", "Rainbow! This game is so fun!", "Rainbow! Este jogo é muito divertido!"], ["B", "Yes! I learn new words when I play!", "Sim! Eu aprendo palavras novas quando brinco!"]],
    [["A", "Let’s imagine: we are on a big ship in the sea!", "Vamos imaginar: estamos num navio grande no mar!"], ["B", "I see a whale! And a pirate ship!", "Eu vejo uma baleia! E um navio pirata!"], ["A", "Let’s sail to a magic island with a treasure!", "Vamos navegar até uma ilha mágica com um tesouro!"], ["B", "I found the treasure! It is a box full of books!", "Eu achei o tesouro! É uma caixa cheia de livros!"]],
    [["A", "You speak English so well now! What changed?", "Você fala inglês tão bem agora! O que mudou?"], ["B", "I study every day and I talk with my friends in English!", "Eu estudo todos os dias e converso com meus amigos em inglês!"], ["A", "That is great! Do you still play games in English?", "Isso é ótimo! Você ainda joga em inglês?"], ["B", "Yes! Now I learn new words when I play and sing!", "Sim! Agora eu aprendo palavras novas quando brinco e canto!"]]
  ],
  esk: [
    [["A", "Ayer leí un cuento sobre un castillo mágico.", "Ontem eu li uma história sobre um castelo mágico."], ["B", "¡Guau! ¿Qué pasó en el castillo?", "Uau! O que aconteceu no castelo?"], ["A", "¡Una niña encontró una llave de oro y abrió una puerta mágica!", "Uma menina encontrou uma chave dourada e abriu uma porta mágica!"], ["B", "¡Me encantan los cuentos así! ¡Cuéntame más!", "Eu amo histórias assim! Me conta mais!"]],
    [["A", "¿Qué quieres ser de mayor?", "O que você quer ser quando crescer?"], ["B", "¡Quiero ser maestro, como tú, Max!", "Eu quero ser professor, como você, Max!"], ["A", "¡Qué maravilla! Los maestros ayudan a los niños a aprender.", "Isso é maravilhoso! Os professores ajudam as crianças a aprender."], ["B", "¡Y quiero hablar español muy bien!", "E eu quero falar espanhol muito bem!"]],
    [["A", "¿Conoces un juego de palabras? Yo digo 'gato', ¡tú dices una palabra con 't'!", "Você conhece um jogo de palavras? Eu digo 'gato', e você diz uma palavra com 't'!"], ["B", "¡Tigre! ¡Ahora tú dices una palabra con 'r'!", "Tigre! Agora você diz uma palavra com 'r'!"], ["A", "¡Arcoíris! ¡Este juego es muy divertido!", "Arco-íris! Este jogo é muito divertido!"], ["B", "¡Sí! ¡Aprendo palabras nuevas cuando juego!", "Sim! Eu aprendo palavras novas quando brinco!"]],
    [["A", "Imaginemos: ¡estamos en un barco grande en el mar!", "Vamos imaginar: estamos num navio grande no mar!"], ["B", "¡Veo una ballena! ¡Y un barco pirata!", "Eu vejo uma baleia! E um navio pirata!"], ["A", "¡Vamos a navegar a una isla mágica con un tesoro!", "Vamos navegar até uma ilha mágica com um tesouro!"], ["B", "¡Encontré el tesoro! ¡Es una caja llena de libros!", "Eu achei o tesouro! É uma caixa cheia de livros!"]],
    [["A", "¡Ahora hablas español muy bien! ¿Qué cambió?", "Você fala espanhol tão bem agora! O que mudou?"], ["B", "¡Estudio todos los días y hablo con mis amigos en español!", "Eu estudo todos os dias e converso com meus amigos em espanhol!"], ["A", "¡Qué bien! ¿Sigues jugando en español?", "Isso é ótimo! Você ainda joga em espanhol?"], ["B", "¡Sí! ¡Ahora aprendo palabras nuevas cuando juego y canto!", "Sim! Agora eu aprendo palavras novas quando brinco e canto!"]]
  ]
};

// ---------- Leitura e música por idioma ----------
// Cada idioma tem um texto de leitura na língua estudada (com tradução em
// português) sobre a cultura do país, e uma música conhecida do país, com
// título, artista e links para ouvir no YouTube e no Spotify (links de
// busca/ouvir — nenhum áudio com direitos autorais é embutido, baixado ou
// guardado aqui; o aluno ouve na plataforma).
const READINGS = {
  en: {
    title: 'New York, the City That Never Sleeps',
    text: 'New York is a very famous city in the United States. People call it the city that never sleeps, because the streets are always full of life. In Central Park, people walk, run and play with their friends. The Statue of Liberty welcomes visitors from all over the world. In New York, you can hear English, Spanish, Chinese and many other languages on the same street. It is a city of cultures, dreams and new beginnings.',
    translation: 'Nova York é uma cidade muito famosa nos Estados Unidos. As pessoas a chamam de a cidade que nunca dorme, porque as ruas estão sempre cheias de vida. No Central Park, as pessoas caminham, correm e brincam com os amigos. A Estátua da Liberdade recebe visitantes do mundo inteiro. Em Nova York, você pode ouvir inglês, espanhol, chinês e muitos outros idiomas na mesma rua. É uma cidade de culturas, sonhos e novos começos.',
  },
  es: {
    title: 'La vida en España',
    text: 'España es un país alegre, con mucha historia y mucho sol. En Madrid, la capital, la gente pasea por las plazas y toma un café con los amigos. Por la tarde, muchos españoles comen tapas, pequeños platos para compartir. La música y el baile, como el flamenco, son parte de la vida. En España, la familia y los amigos son lo más importante. Por eso, hablar español es también conocer una forma cálida de vivir.',
    translation: 'A Espanha é um país alegre, com muita história e muito sol. Em Madri, a capital, as pessoas passeiam pelas praças e tomam um café com os amigos. À tarde, muitos espanhóis comem tapas, pequenos pratos para compartilhar. A música e a dança, como o flamenco, fazem parte da vida. Na Espanha, a família e os amigos são o mais importante. Por isso, falar espanhol é também conhecer uma forma calorosa de viver.',
  },
  pt: {
    title: 'São Paulo, a cidade que nunca para',
    text: 'São Paulo é a maior cidade do Brasil e uma das maiores do mundo. Aqui vivem pessoas de todos os cantos do país e de muitos outros países. Na Avenida Paulista, há museus, teatros, livrarias e muitos cafés. O paulistano gosta de conversar, de comer bem e de receber os amigos. A cidade tem samba, feijoada, pizza e comida japonesa. Falar português é abrir a porta para a cultura brasileira.',
    translation: 'São Paulo é a maior cidade do Brasil e uma das maiores do mundo. Aqui vivem pessoas de todos os cantos do país e de muitos outros países. Na Avenida Paulista, há museus, teatros, livrarias e muitos cafés. O paulistano gosta de conversar, de comer bem e de receber os amigos. A cidade tem samba, feijoada, pizza e comida japonesa. Falar português é abrir a porta para a cultura brasileira.',
  },
  fr: {
    title: 'Paris, la ville lumière',
    text: 'Paris est la capitale de la France et on l’appelle la ville lumière. La Tour Eiffel est le symbole le plus célèbre de la ville. Le matin, les Parisiens achètent un croissant et boivent un café dans un petit café. Les musées, comme le Louvre, gardent des trésors du monde entier. Le soir, les rues s’illuminent et la ville devient magique. Apprendre le français, c’est découvrir l’art, la cuisine et l’élégance de la France.',
    translation: 'Paris é a capital da França e é chamada de cidade luz. A Torre Eiffel é o símbolo mais famoso da cidade. De manhã, os parisienses compram um croissant e tomam um café em um pequeno café. Os museus, como o Louvre, guardam tesouros do mundo inteiro. À noite, as ruas se iluminam e a cidade fica mágica. Aprender francês é descobrir a arte, a culinária e a elegância da França.',
  },
  uk: {
    title: 'Київ — серце України',
    text: 'Київ — столиця України і одне з найдавніших міст Європи. Через місто тече велика річка Дніпро. В Україні люди люблять свою вишиванку — сорочку з красивою вишивкою. Борщ, смачний червоний суп, — улюблена страва багатьох родин. Українці співають народні пісні і пишаються своєю культурою. Вивчати українську мову — це відкривати для себе сильний і гостинний народ.',
    translation: 'Kiev é a capital da Ucrânia e uma das cidades mais antigas da Europa. O grande rio Dniepre atravessa a cidade. Na Ucrânia, as pessoas amam a vyshyvanka — uma camisa com um belo bordado. O borscht, uma saborosa sopa vermelha, é o prato favorito de muitas famílias. Os ucranianos cantam canções folclóricas e têm orgulho da sua cultura. Aprender ucraniano é descobrir um povo forte e hospitaleiro.',
  },
  de: {
    title: 'Berlin und die deutsche Kultur',
    text: 'Berlin ist die Hauptstadt von Deutschland. Das Brandenburger Tor ist das berühmteste Symbol der Stadt. Die Deutschen trinken gern Kaffee und essen Brezel, ein salziges Gebäck. Im Herbst feiern viele Menschen das Oktoberfest mit Musik und gutem Essen. Deutschland ist auch das Land der Dichter, der Musik und der Technik. Deutsch zu lernen heißt, eine reiche und genaue Kultur zu entdecken.',
    translation: 'Berlim é a capital da Alemanha. O Portão de Brandemburgo é o símbolo mais famoso da cidade. Os alemães gostam de tomar café e comer pretzel, um pãozinho salgado. No outono, muitas pessoas celebram a Oktoberfest com música e boa comida. A Alemanha também é o país dos poetas, da música e da tecnologia. Aprender alemão é descobrir uma cultura rica e precisa.',
  },
  ar: {
    title: 'القاهرة ونهر النيل',
    text: 'القاهرة هي عاصمة مصر وأكبر مدينة في العالم العربي. يجري نهر النيل عبر المدينة، وهو من أطول أنهار العالم. قرب القاهرة تقف الأهرامات، وهي من عجائب الدنيا القديمة. المصريون يحبون الشاي ويجلسون مع الأصدقاء في المقاهي. الموسيقى والغناء جزء مهم من الحياة في مصر. تعلم اللغة العربية يفتح لك بابًا إلى ثقافة عريقة وجميلة.',
    translation: 'O Cairo é a capital do Egito e a maior cidade do mundo árabe. O rio Nilo atravessa a cidade e é um dos rios mais longos do mundo. Perto do Cairo ficam as pirâmides, uma das maravilhas do mundo antigo. Os egípcios adoram chá e se sentam com os amigos nos cafés. A música e o canto são uma parte importante da vida no Egito. Aprender árabe abre uma porta para uma cultura antiga e bela.',
  },
  ja: {
    title: '東京と桜',
    text: '東京は日本の首都で、とても大きな都市です。春になると、桜が咲いて、町全体がピンク色になります。日本人は桜の下で花見を楽しみます。東京には、静かな神社と高いビルが並んでいます。電車は時間どおりに来て、みんな静かに乗ります。日本語を学ぶことは、日本の美しい文化を知ることです。',
    translation: 'Tóquio é a capital do Japão e uma cidade muito grande. Na primavera, as cerejeiras florescem e a cidade inteira fica rosa. Os japoneses gostam de fazer hanami, o piquenique sob as cerejeiras. Em Tóquio, templos silenciosos ficam ao lado de prédios altos. Os trens chegam no horário e todos andam em silêncio. Aprender japonês é conhecer a bela cultura do Japão.',
  },
  enk: {
    title: 'Lili and the Little Red Balloon',
    text: 'Lili is a girl from New York. She is nine years old and she loves English. One sunny morning, Lili sees a little red balloon in the park. The balloon says: "Hello, Lili! Let’s play!" Lili laughs and runs after the balloon. She jumps, she sings and she counts: "One, two, three!" Her dog, Buddy, runs with her. At the end of the day, Lili says: "Thank you, little balloon. Today I learned new words in English!" And the balloon flies up to the blue sky.',
    translation: 'Lili é uma menina de Nova York. Ela tem nove anos e adora inglês. Numa manhã de sol, Lili vê um balãozinho vermelho no parque. O balão diz: "Olá, Lili! Vamos brincar!" Lili ri e corre atrás do balão. Ela pula, canta e conta: "Um, dois, três!" Seu cachorro, Buddy, corre com ela. No fim do dia, Lili diz: "Obrigada, balãozinho. Hoje aprendi palavras novas em inglês!" E o balão voa para o céu azul.',
  },
  esk: {
    title: 'Max y el globo rojo',
    text: 'Max es un niño de Madrid. Tiene diez años y le encanta el español. Una mañana de sol, Max ve un globito rojo en el parque. El globito dice: "¡Hola, Max! ¡Vamos a jugar!" Max se ríe y corre detrás del globito. Salta, canta y cuenta: "¡Uno, dos, tres!" Su perro, Toby, corre con él. Al final del día, Max dice: "Gracias, globito. ¡Hoy aprendí palabras nuevas en español!" Y el globito vuela hacia el cielo azul.',
    translation: 'Max é um menino de Madri. Ele tem dez anos e adora espanhol. Numa manhã de sol, Max vê um balãozinho vermelho no parque. O balão diz: "Olá, Max! Vamos brincar!" Max ri e corre atrás do balão. Ele pula, canta e conta: "Um, dois, três!" Seu cachorro, Toby, corre com ele. No fim do dia, Max diz: "Obrigada, balãozinho. Hoje aprendi palavras novas em espanhol!" E o balão voa para o céu azul.',
  },
};

const MUSIC = {
  en: {
    title: 'What a Wonderful World',
    artist: 'Louis Armstrong',
    description: 'Um clássico do jazz americano de 1967. Armstrong canta com esperança sobre o céu azul, as flores e a bondade das pessoas — uma das músicas mais famosas dos Estados Unidos e do mundo.',
    youtube: 'https://www.youtube.com/results?search_query=Louis+Armstrong+What+a+Wonderful+World',
    spotify: 'https://open.spotify.com/search/Louis%20Armstrong%20What%20a%20Wonderful%20World',
  },
  es: {
    title: 'La Bamba',
    artist: 'Ritchie Valens (canção tradicional mexicana)',
    description: 'Uma canção folclórica do México, da região de Veracruz, que ficou mundialmente famosa na voz de Ritchie Valens em 1958. É uma música de festa, para dançar e cantar junto.',
    youtube: 'https://www.youtube.com/results?search_query=Ritchie+Valens+La+Bamba',
    spotify: 'https://open.spotify.com/search/Ritchie%20Valens%20La%20Bamba',
  },
  pt: {
    title: 'Garota de Ipanema',
    artist: 'Tom Jobim e Vinícius de Moraes',
    description: 'O maior clássico da bossa nova brasileira, de 1962. A música nasceu no Rio de Janeiro, olhando o mar de Ipanema, e virou uma das canções brasileiras mais conhecidas no mundo.',
    youtube: 'https://www.youtube.com/results?search_query=Tom+Jobim+Garota+de+Ipanema',
    spotify: 'https://open.spotify.com/search/Tom%20Jobim%20Garota%20de%20Ipanema',
  },
  fr: {
    title: 'La Vie en Rose',
    artist: 'Édith Piaf',
    description: 'A canção mais famosa da França, lançada por Édith Piaf em 1947. "La vie en rose" significa "a vida em cor-de-rosa": uma música romântica sobre ver o mundo com amor.',
    youtube: 'https://www.youtube.com/results?search_query=Edith+Piaf+La+Vie+en+Rose',
    spotify: 'https://open.spotify.com/search/Edith%20Piaf%20La%20Vie%20en%20Rose',
  },
  uk: {
    title: 'Shchedryk (Щедрик)',
    artist: 'Mykola Leontovych (canção folclórica ucraniana)',
    description: 'Uma canção coral folclórica ucraniana, escrita por Mykola Leontovych em 1916. No mundo inteiro ela é conhecida como "Carol of the Bells", a famosa melodia de Natal — mas a original é ucraniana e fala de uma andorinha que traz boas notícias.',
    youtube: 'https://www.youtube.com/results?search_query=Shchedryk+Leontovych+Carol+of+the+Bells',
    spotify: 'https://open.spotify.com/search/Shchedryk%20Leontovych',
  },
  de: {
    title: '99 Luftballons',
    artist: 'Nena',
    description: 'Um dos maiores sucessos do pop alemão, de 1983. Nena canta sobre 99 balões vermelhos que voam no céu e são confundidos com algo perigoso — uma música sobre paz, que o mundo inteiro cantou em alemão.',
    youtube: 'https://www.youtube.com/results?search_query=Nena+99+Luftballons',
    spotify: 'https://open.spotify.com/search/Nena%2099%20Luftballons',
  },
  ar: {
    title: 'Habibi Ya Nour El Ain',
    artist: 'Amr Diab',
    description: 'Um dos maiores sucessos da música pop árabe, do cantor egípcio Amr Diab (1996). "Habibi ya nour el ain" significa "meu amor, luz dos meus olhos" — uma música romântica que todo o mundo árabe conhece.',
    youtube: 'https://www.youtube.com/results?search_query=Amr+Diab+Habibi+Ya+Nour+El+Ain',
    spotify: 'https://open.spotify.com/search/Amr%20Diab%20Habibi%20Ya%20Nour%20El%20Ain',
  },
  ja: {
    title: 'Sakura Sakura (さくらさくら)',
    artist: 'Canção tradicional japonesa',
    description: 'A mais famosa canção folclórica do Japão, sobre as flores de cerejeira (sakura). É tocada no koto, instrumento tradicional japonês, e cantada nas escolas de todo o Japão quando chega a primavera.',
    youtube: 'https://www.youtube.com/results?search_query=Sakura+Sakura+traditional+Japanese+song',
    spotify: 'https://open.spotify.com/search/Sakura%20Sakura%20Japanese%20traditional',
  },
  enk: {
    title: 'If You’re Happy and You Know It',
    artist: 'Canção infantil tradicional (Traditional children’s song)',
    description: 'A canção infantil mais famosa em inglês: as crianças batem palmas, batem os pés e gritam "hurray!" a cada verso. É cantada em escolas do mundo inteiro para aprender inglês brincando.',
    youtube: 'https://www.youtube.com/results?search_query=If+You%27re+Happy+and+You+Know+It+kids+song',
    spotify: 'https://open.spotify.com/search/If%20You%27re%20Happy%20and%20You%20Know%20It',
  },
  esk: {
    title: 'Los Pollitos Dicen',
    artist: 'Canção infantil tradicional',
    description: 'A canção infantil mais famosa em espanhol: os pintinhos dizem "pío, pío, pío" quando têm fome e quando têm frio. É cantada em escolas de toda a América Latina e da Espanha.',
    youtube: 'https://www.youtube.com/results?search_query=Los+Pollitos+Dicen+cancion+infantil',
    spotify: 'https://open.spotify.com/search/Los%20Pollitos%20Dicen',
  },
};

const MODULE_NAMES = {
  iniciante: ['Apresentações', 'Saudações e cortesia', 'Família e rotina', 'Comida e bebida', 'Na cidade'],
  intermediario: ['Conversas do dia a dia', 'Trabalho e estudos', 'Viagens', 'Opiniões e planos', 'Cultura e notícias'],
  avancado: ['Debates e argumentos', 'Negócios e formalidade', 'Literatura e mídia', 'Nuances e expressões', 'Fluência e revisão'],
};

// Nomes dos módulos dos cursos Kids (9 a 10 anos): só temas de criança
// (escola, amigos, festa, parque, histórias) — nunca trabalho, dinheiro,
// viagens ou negócios, que são os módulos dos cursos de adultos.
const KIDS_MODULE_NAMES = {
  iniciante: ['Olá, eu sou...', 'Cores e números', 'Minha família', 'Brinquedos e escola', 'Animais e comida'],
  intermediario: ['Meu dia na escola', 'Meus amigos', 'Aniversário e festas', 'Parque e brincadeiras', 'Histórias e músicas'],
  avancado: ['Contando histórias', 'Meu mundo e meus sonhos', 'Brincando com palavras', 'Aventuras e imaginação', 'Eu já falo inglês!'],
};

function buildLessons(code) {
  const lang = LANGUAGES.find(x => x.code === code);
  // Cursos Kids usam os módulos com temas de criança (KIDS_MODULE_NAMES);
  // os cursos de adultos usam MODULE_NAMES. Nada mais muda no construtor.
  const moduleNames = lang.kids ? KIDS_MODULE_NAMES : MODULE_NAMES;
  const pool = PHRASES[code];
  // Iniciante: banco de 20 frases (12 originais + 8 novas).
  const beginnerPool = [...pool, ...BEGINNER_EXTRA[code]];
  const lessons = [];
  let n = 0;
  for (const level of LEVELS) {
    for (let m = 0; m < 5; m++) {
      for (let l = 0; l < 2; l++) {
        n++;
        if (level.id === 'iniciante') {
          // Lição 1 é o "gancho" gratuito: frases para o aluno já se
          // apresentar no idioma, diálogo de estreia com o professor e
          // título próprio. A Lição 2 ganha um título que mostra o que
          // vem pela frente. As lições 3–10 giram no banco de 20, como
          // antes — nada muda nelas nem nos outros níveis.
          let phrases;
          let dialogue;
          let title = `Lição ${n} — ${moduleNames[level.id][m]}`;
          if (n === 1) {
            phrases = LESSON1_PHRASES[code].map(([text, translation], i) => {
              const pron = LESSON1_PRONUNCIATION[code] && LESSON1_PRONUNCIATION[code][i];
              return { text, translation, ...(pron ? { pronunciation: pron } : {}) };
            });
            dialogue = LESSON1_DIALOGUES[code].map(([speaker, text, translation]) => ({ speaker, text, translation }));
            title = `Lição 1 — Sua primeira conversa em ${lang.name}`;
          } else {
            if (n === 2) title = 'Lição 2 — Família, comida e sua primeira conversa completa';
            const start = ((n - 1) * 8) % beginnerPool.length;
            phrases = [];
            for (let i = 0; i < 12; i++) {
              const idx = (start + i) % beginnerPool.length;
              const [text, translation] = beginnerPool[idx];
              const pron = idx < pool.length
                ? (PRONUNCIATION[code] && PRONUNCIATION[code][idx])
                : (PRONUNCIATION_EXTRA[code] && PRONUNCIATION_EXTRA[code][idx - pool.length]);
              phrases.push({ text, translation, ...(pron ? { pronunciation: pron } : {}) });
            }
            dialogue = BEGINNER_DIALOGUES[code][m].map(([speaker, text, translation]) => ({ speaker, text, translation }));
          }
          const mc = (question, options) => ({ question, options, answer: 0 });
          lessons.push({
            id: `${code}-l${n}`,
            number: n,
            level: level.id,
            module: moduleNames[level.id][m],
            title,
            durationMinutes: 50,
            phrases,
            dialogue,
            quiz: [
              mc(`Como se diz "${phrases[0].translation}" em ${lang.name}?`, [phrases[0].text, phrases[1].text, phrases[2].text, phrases[3].text]),
              mc(`O que significa "${phrases[1].text}"?`, [phrases[1].translation, phrases[2].translation, phrases[0].translation, phrases[3].translation]),
              mc(`Como se diz "${phrases[4].translation}" em ${lang.name}?`, [phrases[4].text, phrases[5].text, phrases[6].text, phrases[7].text]),
              mc(`O que significa "${phrases[6].text}"?`, [phrases[6].translation, phrases[7].translation, phrases[5].translation, phrases[8].translation]),
            ],
          });
          continue;
        }
        if (level.id === 'intermediario') {
          // 12 frases por lição, girando no banco intermediário de 20
          // (12 originais + 8 novas), no mesmo padrão do Iniciante.
          const intermediatePool = [...pool, ...INTERMEDIATE_EXTRA[code]];
          const start = ((n - 1) * 8) % intermediatePool.length;
          const phrases = [];
          for (let i = 0; i < 12; i++) {
            const idx = (start + i) % intermediatePool.length;
            const [text, translation] = intermediatePool[idx];
            const pron = idx < pool.length
              ? (PRONUNCIATION[code] && PRONUNCIATION[code][idx])
              : (PRONUNCIATION_INTERMEDIATE_EXTRA[code] && PRONUNCIATION_INTERMEDIATE_EXTRA[code][idx - pool.length]);
            phrases.push({ text, translation, ...(pron ? { pronunciation: pron } : {}) });
          }
          const mc = (question, options) => ({ question, options, answer: 0 });
          lessons.push({
            id: `${code}-l${n}`,
            number: n,
            level: level.id,
            module: moduleNames[level.id][m],
            title: `Lição ${n} — ${moduleNames[level.id][m]}`,
            durationMinutes: 50,
            phrases,
            dialogue: INTERMEDIATE_DIALOGUES[code][m].map(([speaker, text, translation]) => ({ speaker, text, translation })),
            quiz: [
              mc(`Como se diz "${phrases[0].translation}" em ${lang.name}?`, [phrases[0].text, phrases[1].text, phrases[2].text, phrases[3].text]),
              mc(`O que significa "${phrases[1].text}"?`, [phrases[1].translation, phrases[2].translation, phrases[0].translation, phrases[3].translation]),
              mc(`Como se diz "${phrases[4].translation}" em ${lang.name}?`, [phrases[4].text, phrases[5].text, phrases[6].text, phrases[7].text]),
              mc(`O que significa "${phrases[6].text}"?`, [phrases[6].translation, phrases[7].translation, phrases[5].translation, phrases[8].translation]),
            ],
          });
          continue;
        }
        // Avançado: 12 frases por lição, girando no banco avançado de 20
        // (12 originais + 8 novas), no mesmo padrão dos outros níveis,
        // mantendo o exercício de digitação no quiz de 4 perguntas.
        const advancedPool = [...pool, ...ADVANCED_EXTRA[code]];
        const start = ((n - 1) * 8) % advancedPool.length;
        const phrases = [];
        for (let i = 0; i < 12; i++) {
          const idx = (start + i) % advancedPool.length;
          const [text, translation] = advancedPool[idx];
          const pron = idx < pool.length
            ? (PRONUNCIATION[code] && PRONUNCIATION[code][idx])
            : (PRONUNCIATION_ADVANCED_EXTRA[code] && PRONUNCIATION_ADVANCED_EXTRA[code][idx - pool.length]);
          phrases.push({ text, translation, ...(pron ? { pronunciation: pron } : {}) });
        }
        const mc = (question, options) => ({ question, options, answer: 0 });
        lessons.push({
          id: `${code}-l${n}`,
          number: n,
          level: level.id,
          module: moduleNames[level.id][m],
          title: `Lição ${n} — ${moduleNames[level.id][m]}`,
          durationMinutes: 50,
          phrases,
          dialogue: ADVANCED_DIALOGUES[code][m].map(([speaker, text, translation]) => ({ speaker, text, translation })),
          quiz: [
            mc(`Como se diz "${phrases[0].translation}" em ${lang.name}?`, [phrases[0].text, phrases[1].text, phrases[2].text, phrases[3].text]),
            mc(`O que significa "${phrases[1].text}"?`, [phrases[1].translation, phrases[2].translation, phrases[0].translation, phrases[3].translation]),
            mc(`Como se diz "${phrases[4].translation}" em ${lang.name}?`, [phrases[4].text, phrases[5].text, phrases[6].text, phrases[7].text]),
            // Nível Avançado: o aluno tem que DIGITAR a resposta (escrever
            // a frase no idioma estudado), em vez de só escolher uma opção.
            {
              type: 'typing',
              question: `✍️ Digite em ${lang.name}: "${phrases[2].translation}"`,
              prompt: phrases[2].translation,
              answerText: phrases[2].text,
            },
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
    characterGender: lang.characterGender,
    lang: lang.lang,
    kids: lang.kids || false,
    ageRange: lang.ageRange || null,
    reading: READINGS[lang.code],
    music: MUSIC[lang.code],
    levels: LEVELS,
    modules: 15,
    lessons: buildLessons(lang.code),
  }));
}

module.exports = { LANGUAGES, LEVELS, PHRASES, PRONUNCIATION, BEGINNER_EXTRA, PRONUNCIATION_EXTRA, BEGINNER_DIALOGUES, LESSON1_PHRASES, LESSON1_PRONUNCIATION, LESSON1_DIALOGUES, INTERMEDIATE_EXTRA, PRONUNCIATION_INTERMEDIATE_EXTRA, INTERMEDIATE_DIALOGUES, ADVANCED_EXTRA, PRONUNCIATION_ADVANCED_EXTRA, ADVANCED_DIALOGUES, READINGS, MUSIC, buildCourses };
