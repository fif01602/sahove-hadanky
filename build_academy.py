# Generuje js/academy-data.js pre 🎓 Šachovú akadémiu z puzzles.json.
# Pre každú lekciu vyberie 1 ukážkovú úlohu + 5 úloh s rastúcim ratingom,
# pre každú kapitolu 10 úloh na skúšku. Výber je deterministický (hash FEN),
# takže opakované spustenie dá rovnaké lekcie. Spustenie: python build_academy.py

import hashlib
import json

FILES = 'abcdefgh'


def board_from_fen(fen):
    rows = fen.split()[0].split('/')
    b = {}
    for r, row in enumerate(rows):
        f = 0
        for ch in row:
            if ch.isdigit():
                f += int(ch)
            else:
                b[FILES[f] + str(8 - r)] = ch
                f += 1
    return b


def player_pieces(p):
    """Typy figúr (malým písmenom), ktorými ťahá riešiteľ — po poradí ťahov."""
    b = board_from_fen(p['fen'])
    out = []
    for i, uci in enumerate(p['moves']):
        fr, to = uci[:2], uci[2:4]
        piece = b.pop(fr, None)
        if piece is None:
            return out
        if i % 2 == 0:
            out.append(piece.lower())
        b[to] = piece if len(uci) == 4 else (uci[4].upper() if piece.isupper() else uci[4])
    return out


def h(p):
    return hashlib.md5(p['fen'].encode()).hexdigest()


# (id, ikona, názov, téma(y) – všetky musia sedieť, rating od–do, max. ťahov riešiteľa,
#  filter figúr: 'first:n' = prvý ťah jazdcom, 'last:q' = posledný ťah dámou, teória)
CHAPTERS = [
    ('c1', '🐣', 'Prvé maty', 'Mat ukončí partiu okamžite. Nauč sa ho vidieť jedným ťahom.', [
        ('mat_dama', '♕', 'Mat dámou', ['mateIn1'], 400, 950, 1, 'last:q',
         'Dáma je najsilnejšia figúra — často dá mat sama, keď ju kryje iná figúra alebo kráľ. Hľadaj políčko tesne pri súperovom kráľovi.'),
        ('mat_veza', '♖', 'Mat vežou', ['mateIn1'], 400, 1000, 1, 'last:r',
         'Veža dáva mat najčastejšie na okraji šachovnice — kráľ je uväznený za vlastnými pešiakmi alebo na krajnom rade.'),
        ('mat_lahka', '♘', 'Mat ľahkou figúrou', ['mateIn1'], 500, 1100, 1, 'last:nb',
         'Jazdec a strelec dávajú mat zriedkavejšie, ale o to krajšie. Jazdcov šach sa nedá zablokovať!'),
        ('mat_rad', '🧱', 'Mat na poslednom rade', ['backRankMate', 'mateIn1'], 500, 1100, 1, None,
         'Kráľ za neposunutými pešiakmi nemá kam ujsť. Veža alebo dáma na poslednom rade = mat.'),
        ('mat_mix', '💀', 'Mat v 1 — mix', ['mateIn1'], 900, 1350, 1, None,
         'Teraz všetko dokopy. Pred každým ťahom skontroluj všetky šachy — mat je medzi nimi!'),
    ]),
    ('c2', '🎯', 'Ber, čo visí', 'Nechránená figúra je darček. Nauč sa ho nevynechať.', [
        ('visi1', '🎯', 'Visiaca figúra', ['hangingPiece'], 500, 1000, 2, None,
         'Figúra, ktorú nič nechráni, „visí“. Pred každým ťahom sa spýtaj: čo môžem zobrať zadarmo?'),
        ('visi2', '🎁', 'Visiaca figúra II', ['hangingPiece'], 1000, 1450, 2, None,
         'Niekedy visiaca figúra nie je hneď na očiach — hľadaj ďaleké ťahy strelcov, veží a dámy.'),
        ('chytena', '🪤', 'Chytená figúra', ['trappedPiece'], 900, 1600, 3, None,
         'Figúra, ktorá nemá kam ustúpiť, je chytená. Napadni ju a ona padne.'),
        ('obranca', '🛡', 'Odstráň obrancu', ['capturingDefender'], 900, 1700, 3, None,
         'Keď figúru chráni len jeden obranca, zober ho — a figúra zostane bez ochrany.'),
    ]),
    ('c3', '🍴', 'Vidličky', 'Jeden ťah, dva útoky. Súper zachráni len jednu figúru.', [
        ('vid_jazdec', '♘', 'Vidlička jazdcom', ['fork'], 600, 1250, 2, 'first:n',
         'Jazdec je kráľ vidličiek — skáče a napáda figúry, ktoré ho nemôžu zobrať späť. Najsilnejšia je vidlička so šachom.'),
        ('vid_dama', '♕', 'Vidlička dámou', ['fork'], 650, 1300, 2, 'first:q',
         'Dáma napáda vo všetkých smeroch naraz. Hľadaj šach, ktorý zároveň napadne nechránenú figúru.'),
        ('vid_pesiak', '♙', 'Vidlička pešiakom', ['fork'], 600, 1400, 2, 'first:p',
         'Najlacnejšia figúra napáda dve drahšie — súper stratí materiál, nech urobí čokoľvek.'),
        ('vid_ostatne', '♖', 'Vidlička vežou, strelcom aj kráľom', ['fork'], 800, 1500, 2, 'first:rbk',
         'Vidličku vie urobiť každá figúra — aj kráľ! Hľadaj dve nechránené figúry na jednej línii útoku.'),
    ]),
    ('c4', '📌', 'Väzby a napichnutia', 'Figúry na jednej línii sú zraniteľné.', [
        ('vazba1', '📌', 'Väzba', ['pin'], 800, 1300, 2, None,
         'Zviazaná figúra nemôže ťahať, lebo by odkryla kráľa alebo cennejšiu figúru za sebou. Napadni ju ešte raz!'),
        ('vazba2', '🧷', 'Väzba II', ['pin'], 1300, 1750, 3, None,
         'Väzbu môžeš vytvoriť aj zneužiť. Zviazaná figúra je zlý obranca — to, čo „chráni“, v skutočnosti nechráni.'),
        ('napich', '🗡', 'Napichnutie', ['skewer'], 900, 1600, 2, None,
         'Opak väzby: vpredu stojí cennejšia figúra. Keď uhne, zoberieš tú za ňou.'),
        ('rtg', '🔮', 'Röntgenový útok', ['xRayAttack'], 1000, 1800, 3, None,
         'Figúra pôsobí „cez“ inú figúru na tej istej línii — po výmene sa jej sila ukáže.'),
    ]),
    ('c5', '👁', 'Odkryté útoky', 'Ťahom jednej figúry zaútočia dve.', [
        ('odkryty', '👁', 'Odkrytý útok', ['discoveredAttack'], 800, 1500, 2, None,
         'Keď uhneš figúrou, otvorí sa línia figúre za ňou. Útočia zrazu dve figúry naraz.'),
        ('odkr_sach', '⚠️', 'Odkrytý šach', ['discoveredCheck'], 900, 1600, 2, None,
         'Ak sa otvorí línia na kráľa, súper musí riešiť šach — a figúra, ktorá uhla, si medzitým vezme, čo chce.'),
        ('dvoj_sach', '⚡', 'Dvojitý šach', ['doubleCheck'], 900, 1800, 3, None,
         'Šach od dvoch figúr naraz sa nedá zablokovať ani zobrať — kráľ musí utiecť. Často to končí matom.'),
    ]),
    ('c6', '👑', 'Matové vzory', 'Slávne maty, ktoré sa opakujú v tisíckach partií.', [
        ('duseny', '🐴', 'Dusený mat', ['smotheredMate'], 700, 1700, 3, None,
         'Kráľa obkľúčia vlastné figúry a jazdec dá mat. Často mu predchádza obeť dámy.'),
        ('anastazia', '🌹', 'Anastasiin mat', ['anastasiaMate'], 700, 1700, 3, None,
         'Jazdec zatvorí únikové políčka a veža alebo dáma dá mat na okraji šachovnice.'),
        ('arabsky', '🏜', 'Arabský mat', ['arabianMate'], 600, 1600, 3, None,
         'Najstarší známy mat: veža a jazdec spolu zamknú kráľa v rohu.'),
        ('boden', '✂️', 'Bodenov mat', ['bodenMate'], 600, 1700, 3, None,
         'Dva strelci na krížiacich sa diagonálach — kráľ uväznený medzi nimi.'),
        ('epolety', '🎖', 'Epoletový mat', ['epauletteMate'], 600, 1600, 3, None,
         'Kráľovi z oboch strán prekážajú vlastné veže ako „epolety“ na pleciach — dáma dá mat spredu.'),
        ('opera', '🎭', 'Operný mat', ['operaMate'], 600, 1600, 3, None,
         'Veža dá mat na poslednom rade a strelec kryje jej políčko. Pomenovaný podľa Morphyho partie v opere.'),
    ]),
    ('c7', '🧠', 'Pokročilá taktika', 'Ťahy, ktoré by ťa nenapadli na prvý pohľad.', [
        ('odvedenie', '↩', 'Odvedenie', ['deflection'], 1100, 1800, 3, None,
         'Obranca má dôležitú úlohu. Prinúť ho odísť — a jeho úloha zostane nesplnená.'),
        ('pritiahnutie', '🧲', 'Pritiahnutie', ['attraction'], 1100, 1800, 3, None,
         'Obeťou pritiahneš súperovu figúru (často kráľa) na zlé políčko, kde ju čaká útok.'),
        ('uvolnenie', '🧹', 'Uvoľnenie línie', ['clearance'], 1200, 1900, 3, None,
         'Vlastná figúra prekáža. Uhni ňou so silným ťahom a uvoľni cestu ďalšej.'),
        ('prerusenie', '🚧', 'Prerušenie', ['interference'], 1200, 1900, 3, None,
         'Postav figúru medzi súperovho obrancu a to, čo bráni. Spojenie sa preruší.'),
        ('medzitah', '⏸', 'Medziťah', ['intermezzo'], 1300, 2000, 3, None,
         'Predtým, než urobíš očakávaný ťah (napr. vzatie späť), vlož silnejší — šach alebo hrozbu.'),
        ('tichy', '🤫', 'Tichý ťah', ['quietMove'], 1300, 2000, 3, None,
         'Ani šach, ani vzatie — a predsa víťazný. Tichý ťah pripraví neodvratnú hrozbu.'),
    ]),
    ('c8', '💥', 'Kombinácie', 'Viac ťahov dopredu: obete a útok na kráľa.', [
        ('mat2a', '💀', 'Mat v 2', ['mateIn2'], 800, 1300, 2, None,
         'Prvý ťah pripraví mat — často šachom, ktorý kráľa vyženie na zlé políčko. Počítaj všetky odpovede súpera.'),
        ('mat2b', '☠️', 'Mat v 2 — ťažší', ['mateIn2'], 1300, 1800, 2, None,
         'Niekedy je prvý ťah tichý alebo obeť. Hľadaj ťahy, ktoré súperovi vezmú posledné úniky.'),
        ('mat3', '🔥', 'Mat v 3', ['mateIn3'], 1100, 1800, 3, None,
         'Tri ťahy dopredu. Väčšinou sú to samé šachy — vynútené ťahy sa počítajú najľahšie.'),
        ('obet', '💎', 'Obeť', ['sacrifice'], 1000, 1700, 3, None,
         'Daruj materiál, aby si získal viac — mat, väčší materiál alebo rozhodujúci útok.'),
        ('utok', '⚔', 'Útok na kráľa', ['kingsideAttack'], 900, 1600, 3, None,
         'Keď je súperov kráľ slabo chránený, priveď figúry bližšie a udri.'),
    ]),
    ('c9', '🏁', 'Koncovky', 'Keď je figúr málo, rozhoduje každý pešiak.', [
        ('premena', '👑', 'Premena pešiaka', ['promotion'], 700, 1500, 3, None,
         'Pešiak na poslednom rade sa zmení na dámu. Niekedy treba najprv odstrániť strážcu premeny.'),
        ('postup', '🏃', 'Postúpený pešiak', ['advancedPawn'], 900, 1600, 3, None,
         'Pešiak blízko premeny je ako ďalšia figúra — súper mu musí venovať pozornosť. Využi to!'),
        ('pesiakova', '♙', 'Pešiaková koncovka', ['pawnEndgame'], 900, 1900, 3, None,
         'Len kráľ a pešiaci. Rozhoduje aktivita kráľa, opozícia a počítanie ťahov k premene.'),
        ('vezova', '♜', 'Vežová koncovka', ['rookEndgame'], 800, 1600, 3, None,
         'Najčastejšia koncovka v partii. Aktívna veža a šachy zboku často rozhodnú.'),
    ]),
]

LESSON_SIZE = 5
EXAM_SIZE = 10


def piece_ok(p, rule):
    if not rule:
        return True
    where, kinds = rule.split(':')
    pcs = player_pieces(p)
    if not pcs:
        return False
    return (pcs[0] if where == 'first' else pcs[-1]) in kinds


def pick_spread(cands, n, lo, hi, used):
    """n úloh rovnomerne rozložených v pásme ratingu, od najľahšej."""
    cands = [p for p in cands if h(p) not in used]
    cands.sort(key=lambda p: (int(p['rating']), h(p)))
    out = []
    for i in range(n):
        target = lo + (hi - lo) * i / max(1, n - 1)
        best = min((p for p in cands if p not in out), key=lambda p: (abs(int(p['rating']) - target), h(p)), default=None)
        if best is None:
            break
        out.append(best)
    out.sort(key=lambda p: int(p['rating']))
    return out


def slim(p):
    return {'fen': p['fen'], 'moves': p['moves'], 'rating': int(p['rating'])}


def main():
    puzzles = json.load(open('puzzles.json', encoding='utf-8'))
    for p in puzzles:
        p['_t'] = set(p['theme'].split())
    used = set()
    out = []
    for cid, icon, name, desc, lessons in CHAPTERS:
        ch = {'id': cid, 'icon': icon, 'name': name, 'desc': desc, 'lessons': []}
        pool_for_exam = []
        for lid, licon, lname, themes, lo, hi, maxpl, rule, theory in lessons:
            cands = [p for p in puzzles
                     if all(t in p['_t'] for t in themes)
                     and lo - 100 <= int(p['rating']) <= hi + 100
                     and (len(p['moves']) + 1) // 2 <= maxpl
                     and piece_ok(p, rule)]
            # ukážka = najľahšia krátka úloha z témy
            ex = pick_spread(cands, 1, lo - 100, lo - 100, used)
            for p in ex:
                used.add(h(p))
            picked = pick_spread(cands, LESSON_SIZE, lo, hi, used)
            for p in picked:
                used.add(h(p))
            if len(picked) < LESSON_SIZE or not ex:
                raise SystemExit(f'Málo úloh pre lekciu {lid}: {len(picked)} (kandidátov {len(cands)})')
            ch['lessons'].append({
                'id': lid, 'icon': licon, 'name': lname, 'theory': theory,
                'example': slim(ex[0]), 'puzzles': [slim(p) for p in picked],
            })
            pool_for_exam.extend(cands)
            print(f'{cid}/{lid}: {len(cands)} kandidátov, ratingy {[int(p["rating"]) for p in picked]}')
        # skúška: 10 úloh z tém celej kapitoly, mierne ťažších
        los = [l[4] for l in lessons]
        his = [l[5] for l in lessons]
        lo, hi = sum(los) // len(los), max(his)
        uniq = {h(p): p for p in pool_for_exam}.values()
        exam = pick_spread(list(uniq), EXAM_SIZE, lo, hi, used)
        for p in exam:
            used.add(h(p))
        ch['exam'] = [slim(p) for p in exam]
        print(f'{cid} skúška: {[int(p["rating"]) for p in exam]}')
        out.append(ch)

    js = ('// VYGENEROVANÉ skriptom build_academy.py z puzzles.json — neupravuj ručne.\n'
          '// Úloha: fen = pozícia, v ktorej je riešiteľ na ťahu; moves[0] = jeho ťah, ďalej striedavo súper/riešiteľ.\n'
          'export const ACADEMY = ' + json.dumps(out, ensure_ascii=False, indent=1) + '\n')
    open('js/academy-data.js', 'w', encoding='utf-8').write(js)
    n = sum(len(c['lessons']) for c in out)
    print(f'Hotovo: {len(out)} kapitol, {n} lekcií, {len(used)} úloh.')


if __name__ == '__main__':
    main()
