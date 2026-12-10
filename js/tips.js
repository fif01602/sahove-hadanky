// ŠACHOVÝ TIP DŇA — karta pod peňaženkou, každý deň iný tip alebo zaujímavosť.
// Zatvorí sa krížikom (na zvyšok dňa); v nastaveniach sa dá úplne vypnúť.

import { state, saveAll } from './state.js'
import { getTodayString, getTodaySeed } from './utils.js'

const TIPS = [
  'V appke sú ukryté tajné kódy. Pozorný hráč ich nájde — skús napríklad dočítať Menu až úplne do konca… 🔍',
  'Pred každým ťahom sa spýtaj: čo chce urobiť súper svojím posledným ťahom?',
  'Šachy, brania, hrozby — v tomto poradí hľadaj ťahy v každej pozícii.',
  'Jazdec na okraji šachovnice je smutný jazdec — má najmenej políčok.',
  'V otvorení vyvíjaj figúry, ovládni stred a čo najskôr urob rošádu.',
  'Netahaj v otvorení tou istou figúrou dvakrát, ak na to nemáš dobrý dôvod.',
  'Veže patria na otvorené stĺpce — tam majú najviac priestoru.',
  'Dve veže na 7. rade (alebo 2. rade) sú často rozhodujúce.',
  'V koncovke je kráľ silná figúra — nechaj ho bojovať v strede.',
  'Vidlička: jedna figúra napadne dve súperove naraz. Najčastejšie ju robí jazdec.',
  'Väzba: figúra nemôže ustúpiť, lebo by odkryla cennejšiu figúru za sebou.',
  'Odkrytý útok: pohneš jednou figúrou a odkryješ útok inej. Ak je to šach, je to ešte silnejšie.',
  'Mat na poslednom rade: ak má kráľ pred sebou vlastných pešiakov, pozor na vežu alebo dámu na 1. či 8. rade.',
  'Keď si vo výhode, vymieňaj figúry. Keď si v nevýhode, vymieňaj pešiakov.',
  'Voľný pešiak treba tlačiť dopredu — čím je bližšie k premene, tým je silnejší.',
  'Strelec a jazdec majú približne rovnakú hodnotu, ale dva strelce sú v otvorenej pozícii veľmi silní.',
  'Hodnota figúr: pešiak 1, jazdec 3, strelec 3, veža 5, dáma 9.',
  'Ak nevieš, čo hrať, nájdi svoju najhoršie postavenú figúru a zlepši ju.',
  'Puzzle začni hľadaním všetkých šachov — aj tých, ktoré na prvý pohľad vyzerajú ako obeť.',
  'Pri riešení puzzle ťahaj až vtedy, keď vidíš celé riešenie, nie len prvý ťah.',
  'Nezabudni, že aj súper môže dať šach — skontroluj si, či tvoja kombinácia nemá dieru.',
  'Vedel si? Najdlhšia partia v zápase o titul majstra sveta trvala 136 ťahov (Carlsen – Nepomňaščij 2021).',
  'Vedel si? Najkratšia víťazná partia v zápase o titul mala len 17 ťahov (Anand – Gelfand 2012).',
  'Vedel si? Garri Kasparov sa stal majstrom sveta ako 22-ročný — najmladší v histórii až do roku 2024.',
  'Vedel si? Počet možných šachových partií je väčší ako počet atómov vo viditeľnom vesmíre.',
  'Vedel si? Slovo „mat“ pochádza z perzského „šáh mát“ — kráľ je bezradný.',
  'Vedel si? Rošáda v dnešnej podobe sa ustálila až v 16. – 17. storočí.',
  'Vedel si? V roku 1997 porazil počítač Deep Blue Kasparova v zápase — prvý raz stroj zdolal majstra sveta.',
  'Vedel si? Bobby Fischer vyhral majstrovstvá USA 1963/64 so skóre 11 : 0.',
  'Vedel si? Paul Morphy prestal vážne hrať šach už ako 22-ročný, keď porazil všetkých najlepších hráčov.',
  'Vedel si? Michail Tal dostal prezývku „čarodejník z Rigy“ vďaka odvážnym obetiam.',
  'Vedel si? Pešiak, ktorý sa dostane na poslednú radu, sa môže premeniť aj na jazdca — niekedy je to lepšie ako dáma.',
  'Vedel si? Ťah „en passant“ (braním mimochodom) existuje od 15. storočia, keď sa pešiaci naučili ťahať o dve políčka.',
  'Opozícia v koncovke kráľ + pešiak proti kráľovi: kráľ, ktorý nemusí ťahať, má výhodu.',
  'Pravidlo štvorca: zisti, či kráľ dobehne voľného pešiaka — nakresli si štvorec od pešiaka po rad premeny.',
  'Bláznov mat je najkratší možný mat — trvá len dva ťahy. Pozor na oslabené pole f2/f7!',
  'Pole f7 (a f2) je na začiatku partie najslabšie — chráni ho len kráľ.',
  'Obeť je ťah, pri ktorom dáš materiál, aby si získal niečo cennejšie: útok, čas alebo mat.',
  'Medzi-ťah: namiesto očakávaného brania najprv zahraj silnejší ťah, napríklad šach.',
  'Zugzwang: situácia, keď by si najradšej netahal, lebo každý ťah zhorší pozíciu.',
  'Remíza nastane aj trojitým opakovaním tej istej pozície.',
  'Pat nie je výhra! Ak súper nemá žiadny legálny ťah a nie je v šachu, je to remíza.',
  'Každý deň aspoň jedno puzzle — pravidelnosť ťa zlepší viac ako hodina raz za týždeň.',
  'Pri dennej výzve sa neponáhľaj — čas sa neráta, rátajú sa chyby.',
  'Skús režim 🛡 Prežitie — puzzle sú stále ťažšie a uvidíš, kde je tvoja hranica.',
  'Slabé témy nájdeš v profile — potom ich trénuj v 🎯 Tréningu na slabé miesta.',
]

export function areTipsOn() {
  return localStorage.getItem('tipsOff') !== 'true'
}

export function initTipOfDay() {
  const el = document.getElementById('tipCard')
  if (!el) return
  if (!areTipsOn() || state.tipClosedDate === getTodayString()) { el.hidden = true; return }
  const tip = TIPS[getTodaySeed() % TIPS.length]
  el.innerHTML = `<span class="tip-icon">💡</span><span class="tip-text"><b>Tip dňa:</b> ${tip}</span>
    <button class="tip-close" title="Zavrieť na dnes">✕</button>`
  el.hidden = false
  el.querySelector('.tip-close').addEventListener('click', () => {
    state.tipClosedDate = getTodayString()
    saveAll()
    el.hidden = true
  })
}
