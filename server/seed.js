// Dados-base da LINGOUP IDIOMAS.
// Estrutura: 8 idiomas x 3 níveis (Iniciante, Intermediário, Avançado)
// x 5 módulos por nível = 15 módulos, 30 lições por idioma.
// Cada lição tem 5 frases com tradução. A Lição 1 de cada idioma tem
// frases reais e cuidadas; as demais giram um banco de frases reais
// do idioma, para o site funcionar de verdade sem conteúdo inventado
// na hora.

const LANGUAGES = [
  { code: 'en', name: 'Inglês',    flag: '🇺🇸', city: 'Nova York',    character: 'Emma',  characterGender: 'female', lang: 'en-US', priceNote: 'English' },
  { code: 'es', name: 'Espanhol',  flag: '🇪🇸', city: 'Madri',        character: 'Diego', characterGender: 'male',   lang: 'es-ES', priceNote: 'Español' },
  { code: 'pt', name: 'Português', flag: '🇧🇷', city: 'São Paulo',    character: 'Ana',   characterGender: 'female', lang: 'pt-BR', priceNote: 'Português' },
  { code: 'fr', name: 'Francês',   flag: '🇫🇷', city: 'Paris',        character: 'Hugo',  characterGender: 'male',   lang: 'fr-FR', priceNote: 'Français' },
  { code: 'uk', name: 'Ucraniano', flag: '🇺🇦', city: 'Kiev',         character: 'Olena', characterGender: 'female', lang: 'uk-UA', priceNote: 'Українська' },
  { code: 'de', name: 'Alemão',    flag: '🇩🇪', city: 'Berlim',       character: 'Felix', characterGender: 'male',   lang: 'de-DE', priceNote: 'Deutsch' },
  { code: 'ar', name: 'Árabe',     flag: '🇸🇦', city: 'Cairo',        character: 'Layla', characterGender: 'female', lang: 'ar-SA', priceNote: 'العربية' },
  { code: 'ja', name: 'Japonês',   flag: '🇯🇵', city: 'Tóquio',       character: 'Kenji', characterGender: 'male',   lang: 'ja-JP', priceNote: '日本語' },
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


// ---------- Como se pronuncia ----------
// Guia de pronúncia das 12 frases do banco, escrito para quem fala
// português — só para os idiomas mais difíceis (alemão, ucraniano,
// japonês, árabe e francês). Nos idiomas em outro alfabeto (ucraniano,
// japonês, árabe), vem primeiro a transliteração (como a frase se
// escreve com letras latinas) e depois o "lê-se", a aproximação do som.
// Inglês, espanhol e português não precisam: a leitura já é próxima
// da escrita para um brasileiro.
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
          const idx = (n * 5 + i) % pool.length;
          const [text, translation] = pool[idx];
          phrases.push({ text, translation, ...(PRONUNCIATION[code] && PRONUNCIATION[code][idx] ? { pronunciation: PRONUNCIATION[code][idx] } : {}) });
        }
        // Lição 1: as 5 primeiras frases do banco, na ordem, sem rotação.
        if (n === 1) phrases.splice(0, 5, ...pool.slice(0, 5).map(([text, translation], j) => ({ text, translation, ...(PRONUNCIATION[code] && PRONUNCIATION[code][j] ? { pronunciation: PRONUNCIATION[code][j] } : {}) })));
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
            // Nível Avançado: o aluno tem que DIGITAR a resposta (escrever
            // a frase no idioma estudado), em vez de só escolher uma opção.
            // Só nas lições 21–30; os outros níveis continuam só com as
            // duas questões de múltipla escolha acima.
            ...(level.id === 'avancado' ? [{
              type: 'typing',
              question: `✍️ Digite em ${LANGUAGES.find(x => x.code === code).name}: "${phrases[2].translation}"`,
              prompt: phrases[2].translation,
              answerText: phrases[2].text,
            }] : []),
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
    reading: READINGS[lang.code],
    music: MUSIC[lang.code],
    levels: LEVELS,
    modules: 15,
    lessons: buildLessons(lang.code),
  }));
}

module.exports = { LANGUAGES, LEVELS, PHRASES, PRONUNCIATION, READINGS, MUSIC, buildCourses };
