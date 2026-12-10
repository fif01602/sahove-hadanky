# ♟ Šachové úlohy

Webová appka na trénovanie šachových taktických úloh (puzzle) — beží úplne
v prehliadači, bez servera či databázy.

🔗 **Hraj online:** https://fif01602.github.io/sahove-hadanky/

## Čo appka vie

- Riešenie taktických puzzle z databázy Lichess (filtrovanie podľa obtiažnosti a témy)
- **Denná výzva**, **Puzzle Rush**, **Tréning na slabé miesta**, **Detektív blunderov**
  a **Hráč vs Počítač** (vlastné jednoduché šachové AI)
- Achievementy s úrovňami (Bronz → Legenda), denné a týždenné questy, obľúbené puzzle,
  história, graf vývoja ratingu
- 🪙 **Mince** a 💎 **diamanty** za puzzle, questy, achievementy a výhry proti počítaču,
  ⇄ **výmenník** medzi menami
- 🔥 **Séria dní** s ❄️ zmrazovačmi a 🛒 **obchod** s kozmetikou profilu
  (ikony, rámčeky, štýly mena)
- Svetlá/tmavá/nočná téma a viacero farieb šachovnice

## Spustenie lokálne (Windows)

Dvojklik na `SPUSTIT.bat` — appka sa spustí v prehliadači bez potreby čokoľvek
inštalovať (viac v `server.ps1`).

## Vývoj

Appka je čisto statická (HTML/CSS/JS, ES moduly) — žiadny build krok.
Zoznam puzzle sa generuje skriptom `convert.py` z Lichess databázy puzzle
(`lichess_db_puzzle.csv`, CC0 licencia) do `puzzles.json`.



    
 filip dancak