// 🃏 ALBUM KARIET — dáta. Vzácnosti: common (bežná), rare (vzácna), epic (epická), legendary (legendárna).
// Každá karta má krátku zaujímavosť — pri zbieraní sa hráč aj niečo naučí.

export const CARD_RARITIES = {
  common:    { name: 'Bežná',      icon: '🟩', weight: 60, dupCoins: 2 },
  rare:      { name: 'Vzácna',     icon: '🟦', weight: 27, dupCoins: 5 },
  epic:      { name: 'Epická',     icon: '🟪', weight: 10, dupCoins: 12 },
  legendary: { name: 'Legendárna', icon: '🟨', weight: 3,  dupCoins: 30 },
}

export const CARD_SETS = [
  {
    id: 'figury', icon: '♟', name: 'Figúry', reward: 10,
    cards: [
      { id: 'f_pesiak', emoji: '♟️', name: 'Pešiak', rarity: 'common', fact: 'Pešiak je najslabšia figúra, no keď dôjde na posledný rad, môže sa premeniť aj na dámu.' },
      { id: 'f_jazdec', emoji: '🐴', name: 'Jazdec', rarity: 'common', fact: 'Jazdec ako jediný preskakuje figúry. Ťahá do tvaru písmena L.' },
      { id: 'f_strelec', emoji: '🏹', name: 'Strelec', rarity: 'common', fact: 'Strelec chodí po uhlopriečkach a celý život ostane na polí jednej farby.' },
      { id: 'f_veza', emoji: '🏰', name: 'Veža', rarity: 'rare', fact: 'Veža je v koncovke veľmi silná — najlepšie sa jej darí na otvorených stĺpcoch.' },
      { id: 'f_dama', emoji: '👸', name: 'Dáma', rarity: 'epic', fact: 'Dáma spája silu veže a strelca. Je to najsilnejšia figúra na šachovnici.' },
      { id: 'f_kral', emoji: '🤴', name: 'Kráľ', rarity: 'legendary', fact: 'Kráľa nemožno vziať — keď je v šachu a nemá kam ujsť, je to mat a partia končí.' },
    ],
  },
  {
    id: 'taktiky', icon: '⚔️', name: 'Taktiky', reward: 20,
    cards: [
      { id: 't_vidlicka', emoji: '🍴', name: 'Vidlička', rarity: 'common', fact: 'Jedna figúra napadne naraz dve súperove. Najčastejšie vidličky robí jazdec.' },
      { id: 't_vazba', emoji: '📌', name: 'Väzba', rarity: 'common', fact: 'Figúra sa nemôže pohnúť, lebo by za ňou ostala odkrytá cennejšia figúra alebo kráľ.' },
      { id: 't_obet', emoji: '🎁', name: 'Obeť', rarity: 'common', fact: 'Dobrovoľne dáš materiál, aby si získal útok, čas alebo rovno mat.' },
      { id: 't_odlakanie', emoji: '🧲', name: 'Odlákanie', rarity: 'common', fact: 'Prinútiš súperovu figúru opustiť pole, ktoré dôležito strážila.' },
      { id: 't_rontgen', emoji: '🩻', name: 'Röntgen', rarity: 'rare', fact: 'Útok „cez“ figúru — keď sa predná figúra pohne, zadná je napadnutá.' },
      { id: 't_odtah', emoji: '💨', name: 'Odťah', rarity: 'rare', fact: 'Pohneš figúrou a odkryješ útok inej figúry, ktorá stála za ňou.' },
      { id: 't_pretazenie', emoji: '🏋️', name: 'Preťaženie', rarity: 'rare', fact: 'Súperova figúra má strážiť dve veci naraz — a obe nestihne.' },
      { id: 't_medzitah', emoji: '⏸️', name: 'Medziťah', rarity: 'rare', fact: 'Namiesto očakávaného ťahu najprv zahráš silnú hrozbu a až potom pokračuješ.' },
      { id: 't_posledny_rad', emoji: '🧱', name: 'Mat na poslednom rade', rarity: 'epic', fact: 'Kráľ je uväznený za vlastnými pešiakmi a veža či dáma mu dá mat na poslednom rade.' },
      { id: 't_dvojity', emoji: '⚡', name: 'Dvojitý šach', rarity: 'epic', fact: 'Šach dávajú dve figúry naraz. Jediná obrana je pohnúť kráľom.' },
      { id: 't_zugzwang', emoji: '🥶', name: 'Zugzwang', rarity: 'epic', fact: 'Súper by najradšej netiahol vôbec — každý jeho ťah mu pozíciu zhorší.' },
      { id: 't_duseny', emoji: '😵', name: 'Dusený mat', rarity: 'legendary', fact: 'Kráľa obklopujú vlastné figúry a mat mu dá jazdec. Jeden z najkrajších matov.' },
    ],
  },
  {
    id: 'rozpravka', icon: '🐉', name: 'Rozprávková šachovnica', reward: 15,
    cards: [
      { id: 'r_skriatok', emoji: '🧝', name: 'Škriatok rošády', rarity: 'common', fact: 'Rošáda je jediný ťah, pri ktorom sa naraz pohnú dve figúry — kráľ a veža.' },
      { id: 'r_sova', emoji: '🦉', name: 'Múdra sova', rarity: 'common', fact: 'Pred každým ťahom sa oplatí spýtať: čo chce urobiť súper?' },
      { id: 'r_duch', emoji: '👻', name: 'Duch en passant', rarity: 'rare', fact: 'Braním mimochodom vezmeš pešiaka, ktorý práve prešiel dve polia — akoby tam ešte stál.' },
      { id: 'r_vila', emoji: '🧚', name: 'Víla premeny', rarity: 'rare', fact: 'Premena pešiaka nemusí byť vždy na dámu — niekedy je lepší jazdec.' },
      { id: 'r_obor', emoji: '🗿', name: 'Obor z veže', rarity: 'rare', fact: 'Dve veže na siedmom rade sú obávaná sila — v angličtine sa im hovorí „prasatá na siedmom“, lebo zožerú všetko, čo tam nájdu.' },
      { id: 'r_carodej', emoji: '🧙', name: 'Čarodej diagonál', rarity: 'epic', fact: 'Dvojica strelcov spolu ovláda celú šachovnicu — v otvorenej pozícii je to veľká výhoda.' },
      { id: 'r_zlaty_kon', emoji: '🦄', name: 'Zlatý kôň', rarity: 'epic', fact: 'Jazdec na poli chránenom pešiakom, odkiaľ ho súper nevyženie, sa volá „predsunutý“.' },
      { id: 'r_drak', emoji: '🐉', name: 'Šachový drak', rarity: 'legendary', fact: 'Dračia varianta je ostrá obrana v sicílskej. Názov má podľa súhvezdia Drak, ktoré pripomína rozostavenie čiernych pešiakov.' },
    ],
  },
  {
    id: 'svet', icon: '🌍', name: 'Šachový svet', reward: 10,
    cards: [
      { id: 's_hodiny', emoji: '⏱️', name: 'Šachové hodiny', rarity: 'common', fact: 'Hodiny merajú čas každému hráčovi zvlášť. Keď ti padne praporček, prehral si na čas.' },
      { id: 's_park', emoji: '🌳', name: 'Bleskovka v parku', rarity: 'common', fact: 'Bleskový šach sa hrá na pár minút. Rýchle videnie taktík sa trénuje práve úlohami!' },
      { id: 's_kaviaren', emoji: '☕', name: 'Šachová kaviareň', rarity: 'rare', fact: 'V 18. a 19. storočí sa šach často hrával v kaviarňach — v parížskej Café de la Régence hrávali aj slávni majstri.' },
      { id: 's_simultanka', emoji: '🎪', name: 'Simultánka', rarity: 'rare', fact: 'Jeden silný hráč hrá naraz proti mnohým súperom a chodí od dosky k doske.' },
      { id: 's_olympiada', emoji: '🏅', name: 'Šachová olympiáda', rarity: 'epic', fact: 'Na šachovej olympiáde súťažia celé krajiny ako družstvá. Hrá ju takmer 190 krajín.' },
      { id: 's_majster', emoji: '🏆', name: 'Veľmajster', rarity: 'legendary', fact: 'Veľmajster je najvyšší šachový titul. Na jeho získanie treba výborné výsledky na turnajoch.' },
    ],
  },
]

export const ALL_CARDS = CARD_SETS.flatMap(s => s.cards.map(c => ({ ...c, set: s.id })))
export const cardById = id => ALL_CARDS.find(c => c.id === id)

export const ALBUM_COMPLETE_REWARD = 50 // 💎 za celý album

// Balíčky. guarantee = posledná karta má aspoň túto vzácnosť.
export const PACKS = [
  { id: 'basic', icon: '🎴', name: 'Balíček kariet', size: 3, price: 60, currency: 'coins', desc: '3 náhodné karty' },
  { id: 'premium', icon: '💠', name: 'Zlatý balíček', size: 3, price: 8, currency: 'diamonds', guarantee: 'epic', desc: '3 karty, z toho aspoň 1 epická alebo legendárna' },
]
