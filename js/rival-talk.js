// 💬 SÚPERI ROZPRÁVAJÚ — počas partie proti súperovi (rivals.js) súper komentuje hru podľa povahy.
// Udalosti: take (súper ti zobral figúrku), takeBig (dámu/vežu), lose (ty si mu zobral), loseBig,
// check (súper ti dal šach), checked (ty si mu dal šach), idle (občas len tak).
// vs-computer.js volá rivalLine(rival, udalosť) a hlášku ukáže v stavovom riadku.

const LINES = {
  pepko: {
    take: ['Mňam, zobral som ti figúrku! Smiem?', 'Ojój, to som nechcel… ale beriem!'],
    takeBig: ['Wau, mám tvoju dámu! Mama mi neuverí!', 'Zobral som niečo veľké! Je to dobré?'],
    lose: ['Hej, to bola moja obľúbená figúrka!', 'Kam zmizol môj kôň?!'],
    loseBig: ['Moja dáma! Bez nej neviem hrať…', 'Nieee, to nebolo fér… alebo bolo?'],
    check: ['Šach! Hovorí sa to takto, však?', 'Šach! Hihi.'],
    checked: ['Áá, môj kráľ je v nebezpečí!', 'Kam mám ísť kráľom? Pomóc!'],
    idle: ['Hmm, ktorou figúrkou som chcel ísť?', 'Šach je fakt zábava!', 'Toto je moja prvá partia tento týždeň.'],
  },
  marta: {
    take: ['Prepáč, zlatko, ale to sa nedalo nechať tak.', 'Opatrne, opatrne… a už je moja.'],
    takeBig: ['Ojoj, tvoju dámu som si musela zobrať.', 'Toto ti bude chýbať, však?'],
    lose: ['No toto, ty si mi ju zobral? Šikovné.', 'Hmm, to som prehliadla. Okuliare!'],
    loseBig: ['Moja dáma! Kde som ja mala oči…', 'No čo už, aj tak by sa mi nehodila.'],
    check: ['Šach, zlatko. Ale pomaly, nikam sa neponáhľaj.', 'Opatrne s tým kráľom!'],
    checked: ['Ale, ale, šach mojej kráľovnej… teda kráľovi.', 'No, no, pomaly s tými šachmi.'],
    idle: ['Daj si čas, šach nie je preteky.', 'Rošáda je najlepší priateľ šachistu.', 'Mám tu koláčik, keď vyhráš.'],
  },
  fero: {
    take: ['Hehe, papám!', 'Lišiak berie všetko, čo sa hýbe!'],
    takeBig: ['Tvoja dáma je moja! Hehe!', 'Veľký úlovok pre lišiaka!'],
    lose: ['Au! To štíplo.', 'Hm, tak to si si dovolil, čo?'],
    loseBig: ['Moja dáma?! Toto ti nezabudnem!', 'Grr, tak teraz prídem po teba!'],
    check: ['Šach! Kam utečieš?', 'Šach! Lišiak je na love!'],
    checked: ['Šach mne? Tak to je drzosť!', 'Hehe, to ma len pošteklilo.'],
    idle: ['Útok je najlepšia obrana!', 'Cítim brania…', 'Nevieš, kde máš kráľa? Ja áno!'],
  },
  jozef: {
    take: ['Za mojich čias sa figúrky nestrácali tak ľahko.', 'Ďakujem pekne, beriem.'],
    takeBig: ['Dáma za nič? Ech, mládež.', 'To ťa naučí strážiť si figúry.'],
    lose: ['Hm, dobre zahraté. Nečakal som.', 'Tak to bolo pekné, chlapče.'],
    loseBig: ['No hľa, aj starý pes sa pomýli.', 'Moja dáma… Ech, už nevidím tak dobre.'],
    check: ['Šach. Rozmýšľaj, kam pôjdeš.', 'Šach. Pozor na otvorené línie.'],
    checked: ['Šach? Pamätám si, keď mi ho dal majster sveta.', 'Hm, šikovné.'],
    idle: ['Najprv rozvoj, potom útok.', 'Stred šachovnice je ako námestie — kto ho má, ten vládne.', 'Kedysi som hral šach v parku každý deň.'],
  },
  viktor: {
    take: ['Ďalšia korisť.', 'Vlk nemá zľutovanie.'],
    takeBig: ['Tvoja dáma je moja. Kráľ je ďalší.', 'Veľká korisť. Výborne.'],
    lose: ['Grr… To bolo len škrabnutie.', 'Myslíš, že ma to zastaví?'],
    loseBig: ['Grrr! Za toto zaplatíš.', 'Ranený vlk je najnebezpečnejší.'],
    check: ['Šach. Cítim strach tvojho kráľa.', 'Šach. Utekaj, kým môžeš.'],
    checked: ['Šach mne? Smiešne.', 'Vlk sa nebojí.'],
    idle: ['Tvoj kráľ je blízko… veľmi blízko.', 'Vlci lovia v svorke. Moje figúry tiež.', 'Ticho pred búrkou.'],
  },
  ema: {
    take: ['Toto by na skúške neprešlo.', 'Nekrytá figúra = ľahká korisť. Zapíš si to.'],
    takeBig: ['Strata dámy. Za toto by bola päťka.', 'Dámu treba chrániť, píše sa to v každej učebnici.'],
    lose: ['Výborne, správna odpoveď.', 'Dobre, vidím, že si sa učil.'],
    loseBig: ['Zaujímavé… Toto ide do mojej prednášky.', 'Hm, to bola moja chyba. Body pre teba.'],
    check: ['Šach. Aké máš možnosti? Vymenuj ich.', 'Šach. Pozor na otázku navyše.'],
    checked: ['Šach. Správne, ale stačí to?', 'Pekný šach. Ale myslel si aj na ďalší ťah?'],
    idle: ['Ktorý ťah je kandidát? Rozmýšľaj nahlas.', 'Šach je logika a predstavivosť.', 'Dobre si to rozmysli, je to skúška.'],
  },
  robo: {
    take: ['FIGÚRA ODSTRÁNENÁ.', 'MATERIÁL +1. VÝPOČET POKRAČUJE.'],
    takeBig: ['DÁMA ZNIČENÁ. ŠANCA NA VÝHRU: 94 %.', 'VEĽKÁ STRATA ZISTENÁ. U TEBA.'],
    lose: ['CHYBA V MATRICI.', 'NEOČAKÁVANÉ. PREPOČÍTAVAM…'],
    loseBig: ['KRITICKÁ CHYBA. DÁMA STRATENÁ.', 'TOTO NEBOLO V PROGRAME!'],
    check: ['ŠACH. VYPOČÍTANÝ.', 'ŠACH. MOŽNOSTI ÚNIKU: MÁLO.'],
    checked: ['ŠACH ZAREGISTROVANÝ.', 'VAROVANIE: KRÁĽ NAPADNUTÝ.'],
    idle: ['BZZZ… POČÍTAM 3 000 000 POZÍCIÍ.', 'EMÓCIE: NENAINŠTALOVANÉ.', 'PREDPOVEĎ: TVOJ ĎALŠÍ ŤAH BUDE ZLÝ.'],
  },
  kral: {
    take: ['Každá chyba sa platí.', 'Veľmajster nič neodpúšťa.'],
    takeBig: ['Bez dámy je cesta ku korune dlhá.', 'Kráľovná padla. Kráľ zostáva.'],
    lose: ['Dobre. Ukáž, čo ešte vieš.', 'Odvážne. Konečne zaujímavá partia.'],
    loseBig: ['Moja dáma… Si silnejší, než som čakal.', 'Rešpekt. Ale ešte nie je koniec.'],
    check: ['Šach. Koruna sa nedáva zadarmo.', 'Šach. Myslíš, že si pripravený?'],
    checked: ['Šach kráľovi? Odvážne.', 'Zaujímavé. Pokračuj.'],
    idle: ['Prešiel si všetkými. Teraz príde skutočná skúška.', 'Trpezlivosť je zbraň veľmajstra.', 'Koruna je ťažká.'],
  },
}

// Ako často súper hovorí (aby to nebolo pri každom ťahu).
const CHANCE = { take: 0.7, takeBig: 1, lose: 0.7, loseBig: 1, check: 0.8, checked: 0.7, idle: 0.15 }
const last = {}

export function rivalLine(rival, event) {
  const set = rival && LINES[rival.id] && LINES[rival.id][event]
  if (!set || Math.random() >= CHANCE[event]) return ''
  let i = Math.floor(Math.random() * set.length)
  if (set.length > 1 && last[rival.id] === set[i]) i = (i + 1) % set.length // nezopakuj tú istú hlášku hneď
  last[rival.id] = set[i]
  return set[i]
}

// udalosť po ťahu: byRival = ťahal súper
export function moveEvent(move, inCheck, byRival) {
  if (move && move.captured) {
    const big = move.captured === 'q' || move.captured === 'r'
    return byRival ? (big ? 'takeBig' : 'take') : (big ? 'loseBig' : 'lose')
  }
  if (inCheck) return byRival ? 'check' : 'checked'
  return 'idle'
}
