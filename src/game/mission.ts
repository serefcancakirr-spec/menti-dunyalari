/**
 * Missions (pure, tested in tests/model/mission.test.ts). Oyun Aşaması 4: the first mission of the
 * 11th grade Biology world, "İlk Damla": Menti scans the four parts of blood. Every scan adds a card
 * to "Menti Arşivi". Card texts were approved by the teacher (13 Dec 2026); a Biology teacher's check
 * is welcome. Outcome code from the official MEB list (tymm.meb.gov.tr, 11. sınıf Biyoloji frame plan).
 * Never write "MEB onaylı".
 */

import type { RoomId } from './heart';

/** What can be scanned: a cell type in the vessel, or the liquid itself. */
export type TargetKind = 'red' | 'white' | 'platelet' | 'plasma';
export type CardId =
  | 'alyuvar'
  | 'akyuvar'
  | 'trombosit'
  | 'plazma'
  | 'sag-kulakcik'
  | 'sag-karincik'
  | 'sol-kulakcik'
  | 'sol-karincik'
  | 'kapakciklar'
  | 'akciger-atardamari'
  | 'alveol'
  | 'gaz-alisverisi'
  | 'soluk-merkezi'
  | 'hemoglobin'
  | 'akciger-toplardamari'
  | 'aort'
  | 'kilcal-damar'
  | 'doku-gaz-alisverisi'
  | 'egzersizde-dolasim'
  | 'kucuk-dolasim'
  | 'sol-karincik-duvari'
  | 'buyuk-dolasim'
  | 'ana-toplardamarlar'
  | 'dolasim-homeostazi'
  | 'yuzey-alani'
  | 'kuvvet'
  | 'basinc'
  | 'keskin-uclar'
  | 'derinlik'
  | 'yogunluk'
  | 'kabin-sekli'
  | 'sivi-basinci'
  | 'su-kulesi'
  | 'baraj'
  | 'hidrolik'
  | 'bilesik-kaplar'
  | 'acik-hava'
  | 'yukseklik'
  | 'hava-yogunlugu'
  | 'ruzgar'
  | 'kaldirma-kuvveti'
  | 'sivi-yogunlugu'
  | 'cismin-agirligi'
  | 'batma-derinligi'
  | 'arsimet-ilkesi'
  | 'kaldirma-formulu'
  | 'basinc-farki'
  | 'altin-tac'
  | 'akis-surati'
  | 'bernoulli'
  | 'hizli-hava'
  | 'ruzgar-ve-cati';

export interface ArchiveCard {
  id: CardId;
  /** Scan cards (İlk Damla): what is scanned. Heart cards (Dört Oda) are found by swimming there. */
  kind?: TargetKind;
  name: string;
  text: string;
}

export const CARDS: Record<CardId, ArchiveCard> = {
  alyuvar: {
    id: 'alyuvar',
    kind: 'red',
    name: 'Alyuvar',
    text: 'Ortası iki yandan çukur bir disktir; bu şekil yüzeyini genişletir. Memelilerde çekirdeği yoktur. İçindeki hemoglobin oksijeni akciğerden dokulara taşır.',
  },
  akyuvar: {
    id: 'akyuvar',
    kind: 'white',
    name: 'Akyuvar',
    text: 'Çekirdeklidir. Vücudu mikroplara karşı savunur. Gerekince damar duvarından çıkıp dokuya geçebilir.',
  },
  trombosit: {
    id: 'trombosit',
    kind: 'platelet',
    name: 'Trombosit',
    text: 'Tam bir hücre değil, hücre parçasıdır. Damar yaralanınca bir araya gelir ve kanın pıhtılaşmasına yardım eder.',
  },
  plazma: {
    id: 'plazma',
    kind: 'plasma',
    name: 'Plazma',
    text: 'Kanın sıvı kısmıdır, büyük bölümü sudur. Besinleri, hormonları, atıkları ve ısıyı taşır.',
  },
  // Oyun Aşaması 5 "Dört Oda": card texts approved by the teacher (16 Dec 2026); a Biology teacher's check is welcome
  'sag-kulakcik': {
    id: 'sag-kulakcik',
    name: 'Sağ kulakçık',
    text: 'Vücuttan dönen oksijeni az kan, üst ve alt ana toplardamarlarla buraya gelir.',
  },
  'sag-karincik': {
    id: 'sag-karincik',
    name: 'Sağ karıncık',
    text: 'Kanı akciğer atardamarıyla akciğerlere pompalar. Akciğerde kan oksijen alır, karbondioksit verir (küçük dolaşım).',
  },
  'sol-kulakcik': {
    id: 'sol-kulakcik',
    name: 'Sol kulakçık',
    text: 'Akciğerlerden gelen oksijence zengin kan, akciğer toplardamarlarıyla buraya gelir.',
  },
  'sol-karincik': {
    id: 'sol-karincik',
    name: 'Sol karıncık',
    text: 'Kanı aort ile bütün vücuda pompalar (büyük dolaşım). Duvarı kalbin en kalın duvarıdır.',
  },
  kapakciklar: {
    id: 'kapakciklar',
    name: 'Kapakçıklar',
    text: 'Kulakçık ile karıncık arasında ve karıncıkların çıkışında bulunur. Kanın tek yönde akmasını sağlar.',
  },
  // Oyun Aşaması 6 "Nefes Teslimatı": card texts approved by the teacher with the sample pictures (21 Dec 2026); a Biology teacher's check is welcome
  'akciger-atardamari': {
    id: 'akciger-atardamari',
    name: 'Akciğer atardamarı',
    text: 'Atardamar, kanı kalpten götüren damardır. Akciğer atardamarı oksijeni az kanı akciğerlere taşır; bu yüzden içindeki kan koyu renklidir.',
  },
  alveol: {
    id: 'alveol',
    name: 'Alveol (hava keseciği)',
    text: 'Akciğerdeki çok küçük hava keseleridir. Duvarları çok incedir ve etrafı kılcal damarlarla sarılıdır.',
  },
  'gaz-alisverisi': {
    id: 'gaz-alisverisi',
    name: 'Gaz alışverişi',
    text: 'Oksijen alveolden kana, karbondioksit kandan alveole geçer. Gazlar çok olduğu yerden az olduğu yere geçer (difüzyon).',
  },
  'soluk-merkezi': {
    id: 'soluk-merkezi',
    name: 'Soluk alma merkezi',
    text: 'Beyindeki omurilik soğanında bulunur. Kanda karbondioksit artınca soluk almayı hızlandırır; böylece kanın gaz dengesi (homeostazi) korunur.',
  },
  hemoglobin: {
    id: 'hemoglobin',
    name: 'Hemoglobin',
    text: 'Alyuvarlardaki demir içeren proteindir. Oksijeni bağlayıp taşır; oksijen bağlayınca kan parlak kırmızı olur.',
  },
  // Oyun Aşaması 7 "Kas Acil Durumu": card texts approved by the teacher with the plan (25 Dec 2026); a Biology teacher's check is welcome
  'akciger-toplardamari': {
    id: 'akciger-toplardamari',
    name: 'Akciğer toplardamarı',
    text: 'Akciğerden sol kulakçığa oksijence zengin kan getirir. Kanı kalbe taşıdığı için toplardamardır; oksijenli kan taşımasıyla öteki toplardamarlardan ayrılır.',
  },
  aort: {
    id: 'aort',
    name: 'Aort',
    text: 'Vücudun en büyük atardamarıdır. Sol karıncıktan çıkan oksijenli kanı bütün vücuda dağıtır; büyük dolaşım burada başlar. Kalın ve esnek duvarı yüksek basınca dayanır.',
  },
  'kilcal-damar': {
    id: 'kilcal-damar',
    name: 'Kılcal damar',
    text: 'Atardamarlarla toplardamarları birbirine bağlayan en ince damarlardır. Duvarları tek kat hücreden oluşur; bu yüzden kan ile doku arasındaki madde alışverişi burada olur.',
  },
  'doku-gaz-alisverisi': {
    id: 'doku-gaz-alisverisi',
    name: 'Dokuda gaz alışverişi',
    text: 'Kandaki oksijen, oksijeni az olan kas hücrelerine geçer; kasın ürettiği karbondioksit de kana geçer. Gazlar çok olduğu yerden az olduğu yere yayılır (difüzyon). Bu yüzden kan kastan koyu renkli çıkar.',
  },
  'egzersizde-dolasim': {
    id: 'egzersizde-dolasim',
    name: 'Egzersizde dolaşım',
    text: 'Çalışan kas daha çok oksijen harcar ve daha çok karbondioksit üretir. Kalp daha hızlı ve güçlü atar, kastaki kılcallara daha çok kan gelir. Böylece kasın ihtiyacı karşılanır ve iç denge (homeostazi) korunur.',
  },
  // Oyun Aşaması 8 "Tam Tur" (texts approved by the teacher on 26 Dec 2026)
  'kucuk-dolasim': {
    id: 'kucuk-dolasim',
    name: 'Küçük dolaşım',
    text: 'Sağ karıncıktan başlar, akciğerlere gider ve sol kulakçıkta biter. Kan burada karbondioksit verir, oksijen alır.',
  },
  'sol-karincik-duvari': {
    id: 'sol-karincik-duvari',
    name: 'Sol karıncık duvarı',
    text: 'Sol karıncığın duvarı sağdakinden kalındır, çünkü kanı bütün vücuda pompalar.',
  },
  'buyuk-dolasim': {
    id: 'buyuk-dolasim',
    name: 'Büyük dolaşım',
    text: 'Sol karıncıktan başlar, vücuda gider ve sağ kulakçıkta biter. Kan dokulara oksijen ve besin verir; karbondioksit ve atıkları alır.',
  },
  'ana-toplardamarlar': {
    id: 'ana-toplardamarlar',
    name: 'Ana toplardamarlar',
    text: 'Üst ve alt ana toplardamarlar vücuttan dönen oksijeni az kanı sağ kulakçığa getirir. Toplardamarlardaki kapakçıklar kanın geri akmasını önler.',
  },
  'dolasim-homeostazi': {
    id: 'dolasim-homeostazi',
    name: 'Dolaşım ve homeostazi',
    text: 'Dolaşım sistemi oksijeni, besinleri, hormonları ve ısıyı vücuda dağıtır; atıkları ilgili organlara taşır. Böylece vücudun iç dengesi (homeostazi) korunur.',
  },
  // Oyun Aşaması 9 "Batmayan Ayakkabı" (9th grade Physics): card texts approved by the teacher with the plan (27 Dec 2026); a Physics teacher's check is welcome
  'yuzey-alani': {
    id: 'yuzey-alani',
    name: 'Yüzey alanı',
    text: 'Kuvvet aynı kalırsa yüzey alanı büyüdükçe basınç azalır. Kar ayakkabıları ve paletli araçlar bu yüzden daha az batar.',
  },
  kuvvet: {
    id: 'kuvvet',
    name: 'Kuvvet',
    text: 'Yüzey alanı aynı kalırsa kuvvet arttıkça basınç artar. Aynı yüzeyde iki kat ağırlık, iki kat basınç demektir.',
  },
  basinc: {
    id: 'basinc',
    name: 'Basınç',
    text: 'Basınç, bir yüzeye dik etki eden kuvvetin o yüzeyin alanına bölümüdür: P = F / A. Birimi pascaldır (1 Pa = 1 N/m²).',
  },
  'keskin-uclar': {
    id: 'keskin-uclar',
    name: 'Keskin uçlar',
    text: 'İğnenin ucu ve bıçağın ağzı çok küçük bir alana sahiptir. Az bir kuvvetle bile büyük basınç oluşur; bu yüzden kolay batar ve keserler.',
  },
  // Oyun Aşaması 10 "Derinlik" (9th grade Physics): card texts approved by the teacher with the plan (27 Dec 2026); a Physics teacher's check is welcome
  derinlik: {
    id: 'derinlik',
    name: 'Derinlik',
    text: 'Durgun bir sıvıda derine indikçe sıvı basıncı artar. Derinlik iki katına çıkarsa sıvı basıncı da iki katına çıkar.',
  },
  yogunluk: {
    id: 'yogunluk',
    name: 'Yoğunluk',
    text: 'Aynı derinlikte yoğunluğu büyük olan sıvının basıncı daha büyüktür. Tuzlu suda aynı derinlikteki basınç saf sudakinden fazladır.',
  },
  'kabin-sekli': {
    id: 'kabin-sekli',
    name: 'Kabın şekli',
    text: 'Sıvı basıncı kabın şekline, genişliğine ve sıvının miktarına bağlı değildir. Aynı sıvıda aynı derinlikteki bütün noktalarda basınç aynıdır.',
  },
  'sivi-basinci': {
    id: 'sivi-basinci',
    name: 'Sıvı basıncı',
    text: 'Durgun sıvılarda basınç P = h · d · g ile hesaplanır: h derinlik (m), d sıvının yoğunluğu (kg/m³), g yer çekimi ivmesi (yaklaşık 10 N/kg).',
  },
  // Oyun Aşaması 11 (Baraj ve Su Kulesi), texts approved by the teacher with the plan on 28 Dec 2026
  'su-kulesi': {
    id: 'su-kulesi',
    name: 'Su kulesi',
    text: 'Musluktaki su basıncı, depodaki su yüzeyi ile musluk arasındaki yükseklik farkına bağlıdır. Bu yüzden su depoları yükseğe kurulur. Çok yüksek katlara su çıkarmak için ayrıca pompa (hidrofor) gerekebilir.',
  },
  baraj: {
    id: 'baraj',
    name: 'Baraj',
    text: 'Su, baraj duvarına da basınç yapar ve bu basınç derine indikçe artar. Bu yüzden baraj duvarları altta daha kalın yapılır. Duvara yapılan basınç gölün büyüklüğüne değil suyun derinliğine bağlıdır.',
  },
  hidrolik: {
    id: 'hidrolik',
    name: 'Hidrolik sistem',
    text: 'Kapalı bir kaptaki sıvıya uygulanan basınç sıvının her yerine aynen iletilir. Büyük pistonun alanı kaç katsa kuvvet o kadar kat büyür, ama büyük piston o kadar kat az yol alır. Hidrolik kriko, araç frenleri ve berber koltuğu böyle çalışır.',
  },
  'bilesik-kaplar': {
    id: 'bilesik-kaplar',
    name: 'Bileşik kaplar',
    text: 'Altları birbirine bağlı kaplarda durgun su, kapların şekli ne olursa olsun her kolda aynı yüksekliğe çıkar. Çaydanlığın emziği, inşaatta kullanılan hortum su terazisi ve şehirlerin su şebekesi bu sayede çalışır.',
  },
  // Oyun Aşaması 12, mission 4 "Açık Hava Basıncı" (texts approved by the teacher, 29 Dec 2026)
  'acik-hava': {
    id: 'acik-hava',
    name: 'Açık hava basıncı',
    text: "Hava da bir akışkandır ve ağırlığı vardır; üstümüzdeki hava her yöne basınç yapar. Torricelli bunu cıva dolu bir tüple ölçtü: deniz seviyesinde açık hava basıncı 76 cm yüksekliğindeki cıva sütununu dengeler. Bu basınca 1 atmosfer (1 atm) denir, yaklaşık 101.300 Pa'dır.",
  },
  yukseklik: {
    id: 'yukseklik',
    name: 'Yükseklik',
    text: "Yükseğe çıktıkça üstümüzdeki hava sütunu kısalır ve açık hava basıncı azalır. Deniz seviyesinde 76 cmHg olan basınç 2.000 m'de yaklaşık 60 cmHg, Ağrı Dağı'nın zirvesinde yaklaşık 40 cmHg'dir.",
  },
  'hava-yogunlugu': {
    id: 'hava-yogunlugu',
    name: 'Havanın yoğunluğu',
    text: 'Sıvının yoğunluğu her yerde aynıdır; bu yüzden sıvı basıncı derinlikle düzgün artar. Havanın yoğunluğu ise yerden yükseldikçe azalır; bu yüzden açık hava basıncı yükseklikle düzgün azalmaz, yere yakın yerlerde daha hızlı azalır.',
  },
  ruzgar: {
    id: 'ruzgar',
    name: 'Rüzgâr',
    text: 'Açık hava basıncı sıcaklığa ve havanın yoğunluğuna göre yerden yere değişir; buna atmosfer basıncı denir. Hava, yüksek basınç bölgesinden alçak basınç bölgesine doğru akar ve rüzgâr oluşur. Rüzgâr, yenilenebilir bir enerji kaynağıdır.',
  },
  // Oyun Aşaması 13, mission 5 "Kaldırma Kuvveti" (texts approved by the teacher, 30 Dec 2026)
  'kaldirma-kuvveti': {
    id: 'kaldirma-kuvveti',
    name: 'Kaldırma kuvveti',
    text: 'Sıvılar, içlerine batan cisimlere yukarı doğru bir kuvvet uygular; buna kaldırma kuvveti denir. Dinamometreyle bulunur: cismin havadaki ağırlığından sıvı içindeki ağırlığı çıkarılır. Cisim sıvıya ne kadar çok batarsa kaldırma kuvveti o kadar büyük olur.',
  },
  'sivi-yogunlugu': {
    id: 'sivi-yogunlugu',
    name: 'Sıvının yoğunluğu',
    text: 'Aynı cisim, yoğunluğu büyük olan sıvıda daha büyük kaldırma kuvveti görür. Bu yüzden tuzlu deniz suyunda yüzmek tatlı suda yüzmekten daha kolaydır.',
  },
  'cismin-agirligi': {
    id: 'cismin-agirligi',
    name: 'Cismin ağırlığı',
    text: 'Hacimleri aynı olan alüminyum, demir ve bakır bloklar suya tamamen battığında aynı kaldırma kuvvetini görür. Kaldırma kuvveti cismin ağırlığına ya da yapıldığı maddeye değil, sıvıya batan hacmine bağlıdır.',
  },
  'batma-derinligi': {
    id: 'batma-derinligi',
    name: 'Derinlik',
    text: 'Tamamen batmış bir cisim daha derine indirildiğinde kaldırma kuvveti değişmez. Kaldırma kuvveti, cismin sıvıya batan hacmine ve sıvının yoğunluğuna bağlıdır.',
  },
  // Oyun Aşaması 14, mission 6 "Arşimet İlkesi" (texts approved by the teacher, 31 Dec 2026)
  'arsimet-ilkesi': {
    id: 'arsimet-ilkesi',
    name: 'Arşimet ilkesi',
    text: 'Sıvıya batan bir cisim, batan hacmi kadar sıvıyı yerinden çıkarır. Cisme etki eden kaldırma kuvveti, yerinden çıkan bu sıvının ağırlığına eşittir. Buna Arşimet ilkesi denir.',
  },
  'kaldirma-formulu': {
    id: 'kaldirma-formulu',
    name: 'Kaldırma kuvvetinin formülü',
    text: 'Kaldırma kuvveti Fk = V · d · g ile hesaplanır: V cismin sıvıya batan hacmi, d sıvının yoğunluğu, g yer çekimi ivmesidir. Batan hacim iki katına çıkarsa kaldırma kuvveti de iki katına çıkar.',
  },
  'basinc-farki': {
    id: 'basinc-farki',
    name: 'Basınç farkı',
    text: 'Sıvı basıncı derinlikle artar. Bu yüzden sıvı, batmış bir cismin alt yüzünü üst yüzünden daha büyük bir kuvvetle iter. Bu iki kuvvetin farkı kaldırma kuvvetidir; cisim daha derine inse de fark değişmez.',
  },
  'altin-tac': {
    id: 'altin-tac',
    name: 'Altın taç',
    text: "Anlatılana göre Arşimet, Kral Hiero'nun tacının saf altın olup olmadığını suyla anladı. Taç, aynı ağırlıktaki saf altından daha çok su taşırdı; yani hacmi daha büyüktü. Demek ki tacın içine altından daha az yoğun bir metal, gümüş karışmıştı.",
  },
  // Oyun Aşaması 15, mission 7 "Bernoulli İlkesi" (texts approved by the teacher, 1 Jan 2027)
  'akis-surati': {
    id: 'akis-surati',
    name: 'Akış sürati',
    text: 'Bir akışkan daralan bir yerden geçerken hızlanır. Bahçe hortumunun ucu sıkılınca su daha hızlı çıkar ve daha uzağa gider.',
  },
  bernoulli: {
    id: 'bernoulli',
    name: 'Bernoulli ilkesi',
    text: 'Akışkanın sürati arttıkça geçtiği borunun çeperlerine yaptığı basınç azalır. Borunun dar yerinde su en hızlı akar ve basıncı en küçüktür. Buna Bernoulli ilkesi denir.',
  },
  'hizli-hava': {
    id: 'hizli-hava',
    name: 'Hızlı hava',
    text: 'İki kâğıdın arasına üflenince aradaki hava hızlanır ve basıncı azalır. Dışarıdaki daha büyük hava basıncı kâğıtları birbirine doğru iter.',
  },
  'ruzgar-ve-cati': {
    id: 'ruzgar-ve-cati',
    name: 'Rüzgâr ve çatı',
    text: 'Rüzgârlı havada çatının üstünden hava hızla akar ve orada basınç azalır. Evin içindeki daha büyük basınç çatıyı yukarı iter; şiddetli rüzgârda çatılar bu yüzden uçabilir.',
  },
};

export interface MissionStep {
  card: CardId;
  task: string;
  hint: string;
  /**
   * Dört Oda: the step is done when Menti enters this room or passes this exit (İlk Damla: by scanning a cell).
   * Nefes Teslimatı also: scan an air sac, or load this many red blood cells next to the air sacs
   * (`runner` = the runner speeds up when the step starts: more carbon dioxide in the blood).
   * Kas Acil Durumu (Oyun Aşaması 7): scan a muscle fibre, or give the oxygen of this many red blood cells
   * to the muscle (`sprint` = the runner sprints: the heart beats faster and there is a time limit).
   */
  goal?:
    | { enter: RoomId }
    | { pass: string }
    | { scan: 'alveolus' | 'muscle' }
    | { load: number; runner?: boolean }
    | { release: number; sprint?: boolean }
    | { map: true }
    | { lab: number };
}

export type HeartStart = 'vena-cava' | 'sag-karincik' | 'akciger-toplardamari';

export interface Mission {
  id: string;
  world: string;
  number: number;
  name: string;
  question: string;
  outcome: { code: string; text: string };
  steps: MissionStep[];
  summary: string;
  /** Which 3D world: the blood vessel (İlk Damla), the heart (Dört Oda) or the laboratory (9th grade Physics). */
  scene: 'vessel' | 'heart' | 'lab';
  /** Shown under the mission box ("Mikro Dünya · …"). */
  place: string;
  /** Shown on the start screen. */
  lead: string;
  /** Shown at the end of the mission and while roaming afterwards. */
  next: string;
  /** Where Menti starts in the heart: in the vena cava (Dört Oda), just before the right ventricle, or in a pulmonary vein. */
  start?: HeartStart;
  /** Nefes Teslimatı: Menti's meter for oxygen and carbon dioxide and the evidence notebook. */
  breath?: boolean;
  /** Kas Acil Durumu: the muscle fibres, "Bırak", the muscle's meter and the model at the end. */
  muscle?: boolean;
  /**
   * Tam Tur (Oyun Aşaması 8): no signposts in the heart, both the air sacs and the muscle fibres, the circulation
   * map that lights up on the way, and at the end the student builds the map of the blood's way.
   */
  tour?: boolean;
  /** Baraj ve Su Kulesi (Oyun Aşaması 11, teacher's choice A): the student picks the order of the laboratory's stations. */
  pick?: boolean;
}

export const ILK_DAMLA: Mission = {
  id: 'ilk-damla',
  world: '11-biyoloji',
  number: 1,
  name: 'İlk Damla',
  question: 'Kanın içinde ne var?',
  outcome: { code: 'BİY.11.2.6', text: 'Dolaşım sistemi ve homeostazi arasındaki ilişki ile ilgili bilimsel model oluşturabilme' },
  steps: [
    { card: 'alyuvar', task: 'Bir alyuvar tara', hint: 'Kırmızı disklere yaklaş, halkalı olanın yanında "Tara"yı basılı tut.' },
    { card: 'akyuvar', task: 'Bir akyuvar bul ve tara', hint: 'Akyuvarlar duvara yakın, yavaş yüzen beyaz ve pürüzlü hücrelerdir. Halkayı izle.' },
    { card: 'trombosit', task: 'Bir trombosit bul ve tara', hint: 'Trombositler küçük, açık sarı parçacıklardır. Halkalı olana yaklaş.' },
    { card: 'plazma', task: 'Plazmayı tara', hint: 'Plazma, her şeyin içinde yüzdüğü sıvıdır. Her yerde "Tara"yı basılı tutabilirsin.' },
  ],
  summary:
    'Kan; oksijeni, besinleri ve ısıyı her hücreye taşır, mikroplara karşı savunur, yarayı kapatır. Böylece vücudun iç dengesi (homeostazi) korunur.',
  scene: 'vessel',
  place: 'Atardamar',
  lead: 'Menti küçüldü ve bir kan damarının içine girdi.',
  next: 'Sıradaki görev: Dört Oda',
};

/**
 * Oyun Aşaması 5 (plan, card texts and sample pictures approved 16 Dec 2026): Menti swims into the heart
 * and finds the blood's way through the four chambers; the right exits have valves that open with the
 * heartbeat (Menti waits at a closed one), the wrong exits are closed walls with a short explanation.
 */
export const DORT_ODA: Mission = {
  id: 'dort-oda',
  world: '11-biyoloji',
  number: 2,
  name: 'Dört Oda',
  question: 'Kan kalpte hangi yolu izler?',
  outcome: ILK_DAMLA.outcome,
  steps: [
    { card: 'sag-kulakcik', task: 'Kalbe gir', hint: 'Kan vücuttan ana toplardamarla kalbe döner. Akışla ilerle.', goal: { enter: 'sag-kulakcik' } },
    {
      card: 'sag-karincik',
      task: 'Kanı karıncığa geçir',
      hint: 'Tabelalara bak ve doğru çıkışa yönel. Kapakçık kalp atışıyla açılınca geçersin.',
      goal: { enter: 'sag-karincik' },
    },
    {
      card: 'sol-kulakcik',
      task: 'Kanı oksijen alacağı yere gönder',
      hint: 'Kan oksijeni akciğerlerde alır. Hangi damar akciğerlere gider?',
      goal: { enter: 'sol-kulakcik' },
    },
    { card: 'sol-karincik', task: 'Kanı karıncığa geçir', hint: 'Kulakçıktaki kan aynı taraftaki karıncığa geçer.', goal: { enter: 'sol-karincik' } },
    { card: 'kapakciklar', task: 'Kanı bütün vücuda gönder', hint: 'Bütün vücuda giden en büyük atardamarı bul.', goal: { pass: 'lv-ao' } },
  ],
  summary:
    'Küçük dolaşım: sağ karıncık → akciğer atardamarı → akciğerler → akciğer toplardamarları → sol kulakçık. Büyük dolaşım: sol karıncık → aort → vücut → ana toplardamarlar → sağ kulakçık. Kapakçıklar kanın tek yönde akmasını sağlar; böylece hücrelere oksijen düzenli ulaşır ve iç denge (homeostazi) korunur.',
  scene: 'heart',
  place: 'Kalp',
  lead: 'Menti kan akışıyla kalbe giriyor.',
  next: 'Sıradaki görev: Nefes Teslimatı',
};

/**
 * Oyun Aşaması 6 (plan approved 18 Dec 2026, with the step "Koşucu hızlanıyor" (A)): in the lungs Menti
 * finds the air sacs, loads oxygen into red blood cells (they turn bright red, carbon dioxide goes to the
 * air), then the runner speeds up: carbon dioxide rises, breathing speeds up, Menti loads more cells.
 * Three observations go into the evidence notebook ("kanıtlarla ortaya koyabilme").
 */
export const NEFES: Mission = {
  id: 'nefes-teslimati',
  world: '11-biyoloji',
  number: 3,
  name: 'Nefes Teslimatı',
  question: 'Kan akciğerde nasıl oksijen alır?',
  outcome: { code: 'BİY.11.2.7', text: 'Solunum sisteminin homeostazinin sağlanmasındaki rolünü kanıtlarla ortaya koyabilme' },
  steps: [
    {
      card: 'akciger-atardamari',
      task: 'Kanı akciğerlere götür',
      hint: 'Sağ karıncıktan akciğerlere giden damarı bul. Kapakçık kalp atışıyla açılınca geçersin.',
      goal: { pass: 'rv-pa' },
    },
    { card: 'alveol', task: 'Bir hava keseciği tara', hint: 'Akciğerde duvardaki parlayan kabarcığa yaklaş, "Tara"yı basılı tut.', goal: { scan: 'alveolus' } },
    {
      card: 'gaz-alisverisi',
      task: 'Alyuvarlara oksijen yükle',
      hint: 'Parlayan hava keseciğine yaklaş ve "Yükle"yi basılı tut.',
      goal: { load: 5 },
    },
    {
      card: 'soluk-merkezi',
      task: 'Karbondioksiti azalt',
      hint: 'Koşucu hızlandı: kasları çok karbondioksit üretiyor. Hava keseciklerinde alyuvar yüklemeye devam et.',
      goal: { load: 5, runner: true },
    },
    { card: 'hemoglobin', task: 'Oksijenli kanı kalbe ulaştır', hint: 'Akciğer toplardamarları kanı kalbin hangi odasına getirir?', goal: { enter: 'sol-kulakcik' } },
  ],
  summary:
    'Akciğer atardamarı oksijeni az kanı akciğerlere getirir. Alveollerde oksijen kana, karbondioksit havaya geçer; hemoglobin oksijeni bağlar ve kan parlak kırmızı olur. Kanda karbondioksit artınca soluk alma merkezi soluk almayı hızlandırır. Böylece kanın gaz dengesi, yani iç denge (homeostazi) korunur.',
  scene: 'heart',
  place: 'Akciğer',
  lead: 'Bir koşucu yarışıyor. Menti onun akciğerlerinde kana oksijen yüklüyor.',
  next: 'Sıradaki görev: Kas Acil Durumu',
  start: 'sag-karincik',
  breath: true,
};

/**
 * Oyun Aşaması 7 (plan and card texts approved 25 Dec 2026, 60 seconds for the sprint, no penalty when the time
 * is up): Menti takes the oxygen-rich blood from a pulmonary vein through the left heart and the aorta to the
 * leg muscle's capillaries, gives the oxygen of red blood cells to the muscle, then the runner sprints: the heart
 * beats faster and the muscle needs oxygen before the time is up. The end shows a model of the systemic circulation.
 */
export const KAS: Mission = {
  id: 'kas-acil-durumu',
  world: '11-biyoloji',
  number: 4,
  name: 'Kas Acil Durumu',
  question: 'Çalışan kas oksijeni nasıl alır?',
  outcome: ILK_DAMLA.outcome,
  steps: [
    {
      card: 'akciger-toplardamari',
      task: 'Oksijenli kanı kalbe getir',
      hint: 'Akciğer toplardamarları kanı kalbin hangi odasına getirir? Akışla ilerle.',
      goal: { enter: 'sol-kulakcik' },
    },
    {
      card: 'aort',
      task: 'Kanı bütün vücuda gönder',
      hint: 'Sol karıncıktan çıkan en büyük atardamarı bul. Kapakçık kalp atışıyla açılınca geçersin.',
      goal: { pass: 'lv-ao' },
    },
    { card: 'kilcal-damar', task: 'Bir kas lifini tara', hint: 'Bacak kasının kılcallarında duvardaki parlayan kas lifine yaklaş, "Tara"yı basılı tut.', goal: { scan: 'muscle' } },
    { card: 'doku-gaz-alisverisi', task: 'Kasa oksijen bırak', hint: 'Parlayan kas lifine yaklaş ve "Bırak"ı basılı tut.', goal: { release: 5 } },
    {
      card: 'egzersizde-dolasim',
      task: 'Kası yetiştir',
      hint: 'Koşucu depar atıyor! Süre bitmeden kas liflerine oksijen bırak.',
      goal: { release: 5, sprint: true },
    },
  ],
  summary:
    'Sol karıncık oksijenli kanı aort ile büyük dolaşıma gönderir. Kas kılcallarında oksijen kandan kasa, karbondioksit kastan kana geçer; kan koyulaşır ve toplardamarlarla kalbe döner. Kas çok çalışınca kalp hızlanır ve kasa daha çok kan gelir. Böylece kasın ihtiyacı karşılanır, iç denge (homeostazi) korunur.',
  scene: 'heart',
  place: 'Bacak kası',
  lead: 'Koşucu yarışın son düzlüğünde. Menti oksijenli kanı onun bacak kasına götürüyor.',
  next: 'Sıradaki görev: Tam Tur',
  start: 'akciger-toplardamari',
  muscle: true,
};

/**
 * Oyun Aşaması 8 (plan, the five card texts, hidden signposts and the map built by the student approved
 * 26 Dec 2026): mission 5, a whole loop without a guide.
 */
export const TAM_TUR: Mission = {
  id: 'tam-tur',
  world: '11-biyoloji',
  number: 5,
  name: 'Tam Tur',
  question: 'Kan vücutta nasıl tam bir tur atar?',
  outcome: ILK_DAMLA.outcome,
  steps: [
    { card: 'kucuk-dolasim', task: 'Kana oksijen kazandır', hint: 'Kanın oksijen aldığı yere git ve 3 alyuvar için "Yükle"yi basılı tut. Yolu sen bul.', goal: { load: 3 } },
    { card: 'sol-karincik-duvari', task: 'Kanı vücuda pompalayacak odayı bul', hint: 'Oksijenli kan kalbe döndü. Kanı bütün vücuda hangi oda pompalar?', goal: { enter: 'sol-karincik' } },
    { card: 'buyuk-dolasim', task: 'Kasa oksijen ver', hint: 'Kanı vücuda götür ve kas liflerinin yanında 3 alyuvar için "Bırak"ı basılı tut.', goal: { release: 3 } },
    { card: 'ana-toplardamarlar', task: 'Kanı kalbe geri getir', hint: 'Oksijeni azalan kan kalbin hangi odasına döner? Akışla ilerle.', goal: { enter: 'sag-kulakcik' } },
    { card: 'dolasim-homeostazi', task: 'Dolaşım haritasını tamamla', hint: 'Kanın yolunu sırayla dokunarak kur. Yanlışta küçük bir ipucu çıkar.', goal: { map: true } },
  ],
  summary:
    'Kan sağ karıncıktan akciğerlere gider, oksijen alıp sol kulakçığa döner (küçük dolaşım). Sol karıncık onu aort ile bütün vücuda gönderir; dokularda oksijen bırakan kan toplardamarlarla sağ kulakçığa döner (büyük dolaşım). Bu iki dolaşım hiç durmadan sürer ve vücudun iç dengesini (homeostazi) korur.',
  scene: 'heart',
  place: 'Bütün vücut',
  lead: 'Menti bu kez rehbersiz: kanı akciğerlere, oradan bütün vücuda götürüp kalbe geri getiriyor. Tabela yok, yolu sen bul.',
  next: 'Biyoloji dünyasının bütün görevlerini tamamladın!',
  start: 'vena-cava',
  tour: true,
};

/**
 * Oyun Aşaması 9 (plan, card texts, one laboratory and "Tahmin et → Ölç → Sonuç" approved 27 Dec 2026): the first
 * mission of the 9th grade Physics world "Akışkanlar". Each step is one experiment of `BATMAYAN_EXPERIMENTS` (lab.ts).
 * Outcome from the official MEB list (tymm.meb.gov.tr, 9. sınıf Fizik frame plan).
 */
export const BATMAYAN: Mission = {
  id: 'batmayan-ayakkabi',
  world: '9-fizik',
  number: 1,
  name: 'Batmayan Ayakkabı',
  question: 'Neden bazı ayakkabılar kara daha az batar?',
  outcome: { code: 'FİZ.9.3.1', text: 'Basınca yönelik bilimsel çıkarımlarda bulunabilme' },
  steps: [
    { card: 'yuzey-alani', task: 'Deney 1: Yüzeyi değiştir', hint: 'Bloğu kuma üç ayrı yüzüyle koy ve her birinde ne kadar battığını ölç.', goal: { lab: 0 } },
    { card: 'kuvvet', task: 'Deney 2: Ağırlık ekle', hint: 'Blok geniş yüzünde dursun. Üstüne 0, 1 ve 2 ek ağırlık koyup ölç.', goal: { lab: 1 } },
    { card: 'basinc', task: 'Deney 3: Ağır mı, dar mı?', hint: 'Ağır ama geniş duran blokla hafif ama dar duran bloğu karşılaştır.', goal: { lab: 2 } },
    { card: 'keskin-uclar', task: 'Deney 4: Çivi ile blok', hint: 'Hafif bir çiviyle ağır bir bloğu kuma bastır ve karşılaştır.', goal: { lab: 3 } },
  ],
  summary:
    'Basınç, kuvvetin yüzey alanına bölümüdür: P = F / A. Aynı kuvvet geniş bir yüzeye yayılırsa basınç azalır (kar ayakkabısı, paletli araç); küçük bir yüzeyde toplanırsa artar (çivi, iğne, bıçak).',
  scene: 'lab',
  place: 'Laboratuvar',
  lead: 'Menti laboratuvarda bir bloğu kuma koyuyor. Önce tahmin et, sonra ölç, sonra sonuç çıkar.',
  next: 'Sıradaki görev: Derinlik',
};

/** Oyun Aşaması 10: mission 2 of the Physics laboratory (FİZ.9.3.2); the experiments are in lab-liquid.ts. */
export const DERINLIK: Mission = {
  id: 'derinlik',
  world: '9-fizik',
  number: 2,
  name: 'Derinlik',
  question: 'Dalgıçlar derine indikçe neden zorlanır?',
  outcome: { code: 'FİZ.9.3.2', text: 'Durgun sıvılarda basınca yönelik bilimsel çıkarımlarda bulunabilme' },
  steps: [
    { card: 'derinlik', task: 'Deney 1: Derine in', hint: 'Basınç ölçeri suyun içinde 10, 20 ve 30 cm derinliğe indir ve ölç.', goal: { lab: 0 } },
    { card: 'yogunluk', task: 'Deney 2: Sıvıyı değiştir', hint: 'Ölçer hep 20 cm derinlikte. Alkolde, suda ve tuzlu suda ölç.', goal: { lab: 1 } },
    { card: 'kabin-sekli', task: 'Deney 3: Kabın şekli', hint: 'Biçimi farklı üç kapta su aynı yükseklikte. Her kabın dibinde ölç.', goal: { lab: 2 } },
    { card: 'sivi-basinci', task: 'Deney 4: Hangisi büyük?', hint: 'Derinliği ve sıvısı farklı üç düzeneği karşılaştır.', goal: { lab: 3 } },
  ],
  summary:
    'Durgun sıvılarda basınç derinliğe ve sıvının yoğunluğuna bağlıdır: P = h · d · g. Kabın şekli ve sıvının miktarı basıncı değiştirmez. Dalgıçlar derine indikçe üzerlerindeki su basıncı artar; bu yüzden uygun teçhizatla ve eğitimle dalarlar, yüzeye de yavaş çıkarlar. Aksi hâlde vurgun gibi ciddi sağlık sorunları olabilir.',
  scene: 'lab',
  place: 'Laboratuvar',
  lead: 'Menti dalgıçların neden zorlandığını merak ediyor. Basınç ölçeri sıvıya indir; önce tahmin et, sonra ölç, sonra sonuç çıkar.',
  next: 'Sıradaki görev: Baraj ve Su Kulesi',
};

export const BARAJ: Mission = {
  id: 'baraj-ve-su-kulesi',
  world: '9-fizik',
  number: 3,
  name: 'Baraj ve Su Kulesi',
  question: 'Sıvı basıncı günlük hayatta nasıl işimize yarar?',
  outcome: { code: 'FİZ.9.3.3', text: 'Sıvılarda basıncın kullanıldığı günlük hayat örneklerine ilişkin sorgulama yapabilme' },
  steps: [
    { card: 'su-kulesi', task: 'Su kulesi', hint: 'Üç evin musluğunda su basıncını ölç.', goal: { lab: 0 } },
    { card: 'baraj', task: 'Baraj', hint: 'Basınç ölçeri baraj duvarına daya; farklı derinliklerde ve iki gölde ölç.', goal: { lab: 1 } },
    { card: 'hidrolik', task: 'Hidrolik kaldıraç', hint: 'Küçük şırıngaya bastır; öteki pistonun kuvvetini ve ne kadar yükseldiğini ölç.', goal: { lab: 2 } },
    { card: 'bilesik-kaplar', task: 'Bileşik kaplar', hint: 'Altları bağlı kaplara su dök; her koldaki su yüksekliğini ölç.', goal: { lab: 3 } },
  ],
  summary:
    'Sıvı basıncı günlük hayatın her yerinde: su depoları yükseğe kurulur, çünkü musluktaki basıncı yükseklik farkı belirler. Baraj duvarları derindeki büyük basınca dayanmak için altta kalındır. Hidrolik sistemler basıncı sıvının her yerine iletir; küçük bir kuvvetle ağır yükler kaldırılır, ama büyük piston az yol alır. Bileşik kaplarda su her kolda aynı yüksekliğe çıkar.',
  scene: 'lab',
  place: 'Laboratuvar',
  lead: 'Menti sıvı basıncının günlük hayatta nerelerde kullanıldığını merak ediyor. Dört istasyondan istediğini seç; önce tahmin et, sonra ölç, sonra bulduğun bilgilerden doğru olanı seç.',
  next: 'Sıradaki görev: Açık Hava Basıncı',
  pick: true,
};

/** Oyun Aşaması 12: mission 4, the air's pressure (plan, cards and the fixed order approved 29 Dec 2026). */
export const ACIK_HAVA: Mission = {
  id: 'acik-hava-basinci',
  world: '9-fizik',
  number: 4,
  name: 'Açık Hava Basıncı',
  question: 'Havanın ağırlığı bize basınç yapar mı?',
  outcome: { code: 'FİZ.9.3.4', text: 'Açık hava basıncına ilişkin çıkarım yapabilme' },
  steps: [
    { card: 'acik-hava', task: 'Torricelli deneyi', hint: 'Cıva dolu tüpü cıva kabına ters çevir; cıva sütununun yüksekliğini ölç.', goal: { lab: 0 } },
    { card: 'yukseklik', task: 'Yükseğe çık', hint: 'Barometreyi deniz kenarından dağın zirvesine taşı; cıva sütununu ölç.', goal: { lab: 1 } },
    { card: 'hava-yogunlugu', task: 'Su ile hava', hint: 'Suda derine inince ve havada yükselince basıncın ne kadar değiştiğini karşılaştır.', goal: { lab: 2 } },
    { card: 'ruzgar', task: 'Rüzgâr', hint: 'İki odanın basıncını değiştir; borudaki fırıldağın hangi yöne döndüğüne bak.', goal: { lab: 3 } },
  ],
  summary:
    'Hava da bir akışkandır; ağırlığı yüzünden açık hava basıncı oluşur. Deniz seviyesinde bu basınç 76 cm cıva sütununu dengeler: 1 atm. Yükseğe çıktıkça üstteki hava azalır, basınç düşer; havanın yoğunluğu her yerde aynı olmadığı için bu düşüş düzgün değildir. Hava yüksek basınçtan alçak basınca akar; rüzgâr böyle oluşur. Pipetle su içmek, duvara yapışan vantuz ve uçakta kulakların tıkanması da açık hava basıncıyla ilgilidir.',
  scene: 'lab',
  place: 'Laboratuvar',
  lead: 'Menti havanın da bir ağırlığı olup olmadığını merak ediyor. Dört deneyi sırayla yap: önce tahmin et, sonra ölç, sonra ölçümlerle uyuşan sonucu seç.',
  next: 'Sıradaki görev: Kaldırma Kuvveti',
};

/** Oyun Aşaması 13: mission 5, what the buoyant force depends on (plan, cards and "Tasarla" first approved 30 Dec 2026). */
export const KALDIRMA: Mission = {
  id: 'kaldirma-kuvveti',
  world: '9-fizik',
  number: 5,
  name: 'Kaldırma Kuvveti',
  question: 'Sıvının cisimleri yukarı itmesi neye bağlıdır?',
  outcome: { code: 'FİZ.9.3.5', text: 'Kaldırma kuvvetini etkileyen değişkenleri belirlemeye yönelik deney yapabilme' },
  steps: [
    { card: 'kaldirma-kuvveti', task: 'Ne kadar battı?', hint: 'Bloğu dinamometreye as; suya farklı kadar batır ve dinamometreyi oku.', goal: { lab: 0 } },
    { card: 'sivi-yogunlugu', task: 'Sıvının cinsi', hint: 'Aynı bloğu alkole, suya ve tuzlu suya tamamen batır.', goal: { lab: 1 } },
    { card: 'cismin-agirligi', task: 'Cismin ağırlığı', hint: 'Aynı hacimde üç farklı metal bloğu suya tamamen batır.', goal: { lab: 2 } },
    { card: 'batma-derinligi', task: 'Derinlik', hint: 'Tamamen batmış bloğu farklı derinliklere indir.', goal: { lab: 3 } },
  ],
  summary:
    'Sıvılar içlerine batan cisimleri yukarı iter; bu kuvvete kaldırma kuvveti denir ve dinamometreyle ölçülür. Kaldırma kuvveti, cismin sıvıya batan hacmi ve sıvının yoğunluğu arttıkça artar; cismin ağırlığına, yapıldığı maddeye ve tamamen batmışken derinliğe bağlı değildir. Gemiler ve denizaltılar kaldırma kuvvetinden yararlanır; denizlerdeki plastik atıklar da kaldırma kuvveti yüzünden su yüzeyinde kalır ve çöp adaları oluşturur.',
  scene: 'lab',
  place: 'Laboratuvar',
  lead: 'Menti suyun cisimleri neden yukarı ittiğini merak ediyor. Her deneyde önce deneyini tasarla: yalnızca bir şeyi değiştir. Sonra tahmin et, ölç ve ölçümlerle uyuşan sonucu seç.',
  next: 'Sıradaki görev: Arşimet İlkesi',
};

/** Oyun Aşaması 14: mission 6, where the buoyant force comes from (plan, cards and "Hipotez kur" approved 31 Dec 2026). */
export const ARSIMET: Mission = {
  id: 'arsimet-ilkesi',
  world: '9-fizik',
  number: 6,
  name: 'Arşimet İlkesi',
  question: 'Kaldırma kuvveti nereden gelir?',
  outcome: { code: 'FİZ.9.3.6', text: 'Kaldırma kuvveti ile sıvılardaki basınca neden olan kuvvet arasındaki ilişkiye yönelik çıkarım yapabilme' },
  steps: [
    { card: 'arsimet-ilkesi', task: 'Taşan su', hint: 'Bloğu ağzına kadar dolu taşırma kabına batır; taşan suyu tart.', goal: { lab: 0 } },
    { card: 'kaldirma-formulu', task: 'Formülü bul', hint: 'Hacmi farklı blokları farklı sıvılara batır; hangi modelin uyduğunu bul.', goal: { lab: 1 } },
    { card: 'basinc-farki', task: 'Basınç farkı', hint: 'Bloğun üst ve alt yüzündeki sıvı basıncını ölç.', goal: { lab: 2 } },
    { card: 'altin-tac', task: 'Altın taç', hint: 'Taç, altın ve gümüş külçeyi taşırma kabına batır.', goal: { lab: 3 } },
  ],
  summary:
    "Sıvıya batan bir cisme etki eden kaldırma kuvveti, cismin yerinden çıkardığı sıvının ağırlığına eşittir: Fk = V · d · g. Bu kuvvet, sıvının cismin alt yüzüne üst yüzünden daha büyük basınç kuvveti yapmasından doğar. Arşimet bu ilkeyle tacın saf altın olmadığını anladı. Türkiye'de üretilen gemiler ve denizaltılar da bu ilkeye göre tasarlanır: gemi, ağırlığı kadar suyu yerinden çıkarınca yüzer; denizaltı ise depolarına su alıp boşaltarak batar ya da yükselir.",
  scene: 'lab',
  place: 'Laboratuvar',
  lead: 'Menti kaldırma kuvvetinin nereden geldiğini merak ediyor. Her deneyde önce hipotezini kur, sonra ölç ve ölçümlerle uyuşan sonucu seç.',
  next: 'Sıradaki görev: Bernoulli İlkesi',
};

/** Oyun Aşaması 15: mission 7, the last of "Akışkanlar" (plan, cards and "Tahmin et → Gözle → Açıkla" approved 1 Jan 2027). */
export const BERNOULLI: Mission = {
  id: 'bernoulli-ilkesi',
  world: '9-fizik',
  number: 7,
  name: 'Bernoulli İlkesi',
  question: 'Akışkan hızlanınca basıncı nasıl değişir?',
  outcome: {
    code: 'FİZ.9.3.7',
    text: 'Akışkanın geçtiği borunun kesit alanı ile akışkanın sürati ve boru çeperlerine yaptığı basınç arasındaki ilişkiye yönelik tümevarımsal akıl yürütebilme',
  },
  steps: [
    { card: 'akis-surati', task: 'Bahçe hortumu', hint: 'Hortumun ağzını daralt; suyun ne kadar uzağa gittiğini gözle.', goal: { lab: 0 } },
    { card: 'bernoulli', task: 'Daralan boru', hint: 'Borunun geniş, orta ve dar bölümündeki su sütunlarını gözle.', goal: { lab: 1 } },
    { card: 'hizli-hava', task: 'İki kâğıt', hint: 'Asılı iki kâğıdın arasına yavaş ve hızlı üfle.', goal: { lab: 2 } },
    { card: 'ruzgar-ve-cati', task: 'Rüzgâr ve çatı', hint: 'Vantilatörü üç kademede çalıştır; çatıya ne olduğunu gözle.', goal: { lab: 3 } },
  ],
  summary:
    'Bir akışkan daralan bir yerden geçerken hızlanır; akışkanın sürati arttıkça çevresine yaptığı basınç azalır. Buna Bernoulli ilkesi denir. Sprey şişesinde borunun ucundan hızla geçen hava orada basıncı azaltır ve sıvı yukarı yükselir. Hızla geçen bir trenin yanındaki havanın basıncı azalır; dışarıdaki hava yakındaki nesneleri trene doğru iter. Yelkenliler rüzgâra karşı gidebilir, yarış arabaları yola daha iyi basacak biçimde tasarlanır. Uçakların havalanmasında ve uçmasında ise yalnızca Bernoulli ilkesi etkili değildir.',
  scene: 'lab',
  place: 'Laboratuvar',
  lead: 'Menti suyun ve havanın hızlanınca neden farklı davrandığını merak ediyor. Her deneyde önce tahmin et, sonra gözle ve gözlemlerini anlatan açıklamayı seç.',
  next: 'Fizik "Akışkanlar" dünyasının bütün görevlerini tamamladın!',
};

/** The missions of every world, in order (each world's start screen lists its own). */
export const MISSIONS: Mission[] = [ILK_DAMLA, DORT_ODA, NEFES, KAS, TAM_TUR, BATMAYAN, DERINLIK, BARAJ, ACIK_HAVA, KALDIRMA, ARSIMET, BERNOULLI];
export const missionById = (id: string): Mission | undefined => MISSIONS.find((m) => m.id === id);

/** Short messages Menti shows in the heart (Oyun Aşaması 5). The heart sound note was approved on 16 Dec 2026. */
export const HEART_NOTES = {
  start: 'Ana toplardamardasın: vücuttan dönen kan oksijeni az olduğu için koyu kırmızı. Akışla kalbe ilerle.',
  sound:
    "Duyduğun 'lüp-dup' sesi kapakçıkların kapanma sesidir: 'lüp'te kulakçık ile karıncık arasındaki kapakçıklar, 'dup'ta atardamar kapakçıkları kapanır.",
  wait: 'Kapakçık kapalı. Kalp atışıyla açılınca geçeceksin.',
  wall: 'Burada çıkış yok. Tabelalara bak ve bir çıkışa yönel.',
  lung: 'Akciğerdesin: kan burada oksijen alıyor, rengi açılıyor.',
  body: 'Vücut dokularındasın: kan hücrelere oksijen bırakıyor, rengi koyulaşıyor.',
  passed: (valve: string) => `${valve} geçildi.`,
};

/** Menti's messages in Nefes Teslimatı (Oyun Aşaması 6). */
export const BREATH_NOTES = {
  start: 'Sağ karıncığa geliyorsun. Bu kan vücuttan döndü: oksijeni az, karbondioksiti çok.',
  lung: 'Akciğer kılcallarındasın: kan burada en yavaş akar. Duvardaki hava keseciklerine bak.',
  left: 'Akciğerden çıktın. Kan dolaşıp yine akciğere gelecek; orada devam edersin.',
  runner:
    'Koşucu hızlandı! Kasları çok karbondioksit üretiyor. Kanda karbondioksit artınca soluk alma merkezi soluk almayı hızlandırıyor.',
  loaded: (n: number, goal: number) => `Alyuvar oksijen aldı: ${n}/${goal}`,
  evidence: (text: string) => `Kanıt defterine yazıldı: ${text}`,
};

/** Menti's messages in Tam Tur (Oyun Aşaması 8): no signposts, so they ask rather than tell the way. */
export const TOUR_NOTES = {
  start: 'Ana toplardamardasın. Bu tur rehbersiz: tabela yok, kanın yolunu sen bul. Akışla kalbe ilerle.',
  room: (name: string) => `Bu oda: ${name}. Kan buradan nereye gider?`,
  wall: 'Burada çıkış yok. Kanın gideceği yeri düşün ve bir çıkışa yönel.',
  lung: 'Akciğer kılcallarındasın. Hava keseciklerinin yanında "Yükle"yi basılı tut.',
  body: 'Bacak kasının kılcallarındasın. Kas liflerinin yanında "Bırak"ı basılı tut.',
  loaded: (n: number, goal: number) => `Alyuvar oksijen aldı: ${n}/${goal}`,
  released: (n: number, goal: number) => `Oksijen kasa geçti: ${n}/${goal}`,
  map: 'Tur tamam! Şimdi kanın yolunu haritada sen kur.',
};

/** Menti's messages in Kas Acil Durumu (Oyun Aşaması 7). */
export const MUSCLE_NOTES = {
  start: 'Akciğer toplardamarındasın: bu kan akciğerden yeni geldi, oksijeni çok. Akışla kalbe ilerle.',
  body: 'Bacak kasının kılcallarındasın: kan burada yavaş akar. Duvardaki kas liflerine bak.',
  left: 'Kastan çıktın. Kan dolaşıp yine kasa gelecek; orada devam edersin.',
  sprint: 'Koşucu depar atıyor! Kas çok oksijen harcıyor. Kalp hızlandı: kasa daha çok kan gidiyor. Süre bitmeden oksijen bırak.',
  released: (n: number, goal: number) => `Oksijen kasa geçti: ${n}/${goal}`,
  next: 'Bu kas lifi oksijenini aldı. Halkalı sıradaki kas lifine yüz.',
  tired: 'Süre bitti, kas yoruldu. Tekrar dene: süre ve sayım baştan başladı.',
  darker: 'Alyuvar oksijenini bıraktı ve koyulaştı. Kas da karbondioksitini kana verdi.',
};

/**
 * Seconds of holding "Tara" to finish a scan, distance (scene units) at which a target can be scanned.
 * After the teacher's tablet test (15 Dec 2026: "tara arkada kalıyor, tara süresi uzun") the scan is
 * shorter, reaches further, Menti slows down to the target's speed while scanning, and a scan that
 * stops halfway empties slowly (was 1.5 s, 3.2 units, 2 units behind, emptied 4× faster).
 */
export const SCAN_SECONDS = 0.8;
export const SCAN_RANGE = 4.5;
/** A scan that stops halfway empties in this many seconds (a new press goes on from there). */
export const SCAN_EMPTY_SECONDS = 2;
/** A target is marked with a ring from this far ahead. */
export const MARK_AHEAD = 32;
export const MARK_BEHIND = 5;

/** Scan progress 0–1: fills while held near a target, empties slowly when let go or out of range. */
export function scanProgress(p: number, active: boolean, dt: number): number {
  const step = Math.min(Math.max(dt, 0), 0.25);
  return active ? Math.min(1, p + step / SCAN_SECONDS) : Math.max(0, p - step / SCAN_EMPTY_SECONDS);
}

/**
 * Menti's speed: while "Tara" is held with a target close enough (and "Hızlan" is not held), Menti swims
 * as fast as the target, so it does not fall behind. `cellFlow` = the target's share of the flow speed
 * (red blood cells 0.78–1, white blood cells 0.45–0.6). Plasma needs no slowing down.
 */
export function scanSpeed(normal: number, flow: number, o: { holding: boolean; boosting: boolean; inRange: boolean; kind: TargetKind | null; cellFlow: number }): number {
  if (!o.holding || o.boosting || !o.inRange || !o.kind || o.kind === 'plasma') return normal;
  return Math.min(normal, flow * o.cellFlow);
}

/**
 * Can a cell `along` units ahead (+) or behind (−) the capsule, (dx, dy) across, be the marked target?
 * Returns its distance to the capsule, or null when it is too far ahead or already behind.
 */
export function targetDistance(along: number, dx: number, dy: number): number | null {
  if (along < -MARK_BEHIND || along > MARK_AHEAD) return null;
  return Math.hypot(along, dx, dy);
}

/** The first step whose card is not yet in the archive; all found = replay from the start. */
export function firstStep(m: Mission, found: (id: CardId) => boolean): number {
  const i = m.steps.findIndex((s) => !found(s.card));
  return i < 0 ? 0 : i;
}

export function kindOfStep(m: Mission, step: number): TargetKind | null {
  const s = m.steps[step];
  return s && !s.goal ? (CARDS[s.card].kind ?? null) : null;
}

/**
 * Nefes Teslimatı and Kas Acil Durumu: what the step wants next to the air sacs or the muscle fibres:
 * "Tara", or the third button ("Yükle" in the lungs, "Bırak" in the muscle), or null.
 */
export function breathWant(step: MissionStep | undefined): 'scan' | 'load' | null {
  if (!step?.goal) return null;
  if ('scan' in step.goal) return 'scan';
  if ('load' in step.goal || 'release' in step.goal) return 'load';
  return null;
}

/** How many red blood cells the step wants loaded or emptied (0 = not such a step). */
export function loadGoal(step: MissionStep | undefined): number {
  if (!step?.goal) return 0;
  if ('load' in step.goal) return step.goal.load;
  if ('release' in step.goal) return step.goal.release;
  return 0;
}

/** Tam Tur: the step where the student builds the map of the blood's way. */
export function isMap(step: MissionStep | undefined): boolean {
  return !!step?.goal && 'map' in step.goal;
}

/**
 * Where the step's red blood cells are loaded or emptied: in the lungs or in the muscle. Steps without such a
 * goal keep the place of the step before them (Tam Tur changes the place in the middle of the mission).
 */
export function placeOfStep(m: Mission, step: number): 'lung' | 'body' {
  for (let i = Math.min(step, m.steps.length - 1); i >= 0; i--) {
    const g = m.steps[i].goal;
    if (g && 'load' in g) return 'lung';
    if (g && 'release' in g) return 'body';
    if (g && 'scan' in g) return g.scan === 'muscle' ? 'body' : 'lung';
  }
  return m.muscle ? 'body' : 'lung';
}

/** Kas Acil Durumu: the runner's sprint (faster heart, time limit). */
export function isSprint(step: MissionStep | undefined): boolean {
  return !!step?.goal && 'release' in step.goal && !!step.goal.sprint;
}

/** Dört Oda: does this heart event finish the step? */
export function goalReached(step: MissionStep | undefined, e: { type: string; room?: RoomId; exitId?: string }): boolean {
  if (!step?.goal) return false;
  if ('enter' in step.goal) return e.type === 'enter' && e.room === step.goal.enter;
  if ('pass' in step.goal) return e.type === 'pass' && e.exitId === step.goal.pass;
  return false;
}

/**
 * Nefes Teslimatı: how many observations are in the evidence notebook (see breath.ts EVIDENCE), from the
 * cards found so far and the cells loaded in the current step (nothing new is saved for it):
 * 1 = the first red blood cell turned bright, 2 = "Gaz alışverişi" found, 3 = "Soluk alma merkezi" found.
 */
export function evidenceFound(found: (id: CardId) => boolean, currentCard: CardId | null, loads: number): number {
  if (found('soluk-merkezi')) return 3;
  if (found('gaz-alisverisi')) return 2;
  return currentCard === 'gaz-alisverisi' && loads > 0 ? 1 : 0;
}
