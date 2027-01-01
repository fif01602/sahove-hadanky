// OBCHOD + PROFIL — kozmetika (ikony, rámčeky, štýly mena) a zmrazovače série.
// Bežné veci sa platia mincami 🪙, vzácne diamantmi 💎. Kúpené veci sa
// zobrazia na profile hore vľavo pri Menu.

import { state, saveAll } from './state.js'
import { titleById, checkAchievements } from './achievements.js'
import { spend, updateCoinsDisplay, updateDiamondsDisplay } from './coins.js'
import { redeemCode, promoTabHtml } from './promo.js'
import { soundAchievement, previewSoundPack } from './audio.js'
import { previewEffect } from './confetti.js'
import { refreshStreakUi, MAX_FREEZERS } from './day-streak.js'
import { setPieceSet, pieceImageUrl } from './game-instance.js'
import { applyBoardTheme, currentBoardTheme } from './board-theme.js'
import { happyPrice } from './happy-hour.js'
import { isAlbumReleased, albumShopHtml } from './album.js'
import { HINT_PACKS, addHints, hintsLeft, freeHintToday } from './hints.js'
import { shields, addShield, SHIELD_MAX, SHIELD_PRICE } from './play-bonus.js'

const FREEZER_PRICE = 50 // 🪙
const NAME_MAX_LENGTH = 16

export const RARITIES = {
  free:      { name: 'Základ' },
  common:    { name: 'Bežné' },
  rare:      { name: 'Vzácne' },
  epic:      { name: 'Epické' },
  legendary: { name: 'Legendárne' },
  event:     { name: 'Limitované' },
}

// currency: 'coins' | 'diamonds'; price 0 = predvolené (každý ho má)
const ITEMS = [
  // IKONY — šachové figúrky (cls = farba sady; za znakom je neviditeľný U+FE0E = textová, nie emoji podoba)
  { id: 'icon_default', type: 'icon', name: 'Pešiak', value: '♟︎', cls: 'piece piece-white', price: 0, currency: 'coins', rarity: 'free' },
  { id: 'icon_w_knight', type: 'icon', name: 'Jazdec', value: '♞︎', cls: 'piece piece-white', price: 50, currency: 'coins', rarity: 'common' },
  { id: 'icon_w_bishop', type: 'icon', name: 'Strelec', value: '♝︎', cls: 'piece piece-white', price: 50, currency: 'coins', rarity: 'common' },
  { id: 'icon_w_rook', type: 'icon', name: 'Veža', value: '♜︎', cls: 'piece piece-white', price: 80, currency: 'coins', rarity: 'common' },
  { id: 'icon_w_queen', type: 'icon', name: 'Dáma', value: '♛︎', cls: 'piece piece-white', price: 150, currency: 'coins', rarity: 'rare' },
  { id: 'icon_w_king', type: 'icon', name: 'Kráľ', value: '♚︎', cls: 'piece piece-white', price: 200, currency: 'coins', rarity: 'rare' },
  { id: 'icon_b_pawn', type: 'icon', name: 'Čierny pešiak', value: '♟︎', cls: 'piece piece-black', price: 30, currency: 'coins', rarity: 'common' },
  { id: 'icon_b_knight', type: 'icon', name: 'Čierny jazdec', value: '♞︎', cls: 'piece piece-black', price: 50, currency: 'coins', rarity: 'common' },
  { id: 'icon_b_bishop', type: 'icon', name: 'Čierny strelec', value: '♝︎', cls: 'piece piece-black', price: 50, currency: 'coins', rarity: 'common' },
  { id: 'icon_b_rook', type: 'icon', name: 'Čierna veža', value: '♜︎', cls: 'piece piece-black', price: 80, currency: 'coins', rarity: 'common' },
  { id: 'icon_b_queen', type: 'icon', name: 'Čierna dáma', value: '♛︎', cls: 'piece piece-black', price: 150, currency: 'coins', rarity: 'rare' },
  { id: 'icon_b_king', type: 'icon', name: 'Čierny kráľ', value: '♚︎', cls: 'piece piece-black', price: 200, currency: 'coins', rarity: 'rare' },

  // IKONY — zvieratá a postavy
  { id: 'icon_fox',     type: 'icon', name: 'Líška',       value: '🦊', price: 30,  currency: 'coins',    rarity: 'common' },
  { id: 'icon_cat',     type: 'icon', name: 'Mačka',       value: '🐱', price: 30,  currency: 'coins',    rarity: 'common' },
  { id: 'icon_dog',     type: 'icon', name: 'Psík',        value: '🐶', price: 30,  currency: 'coins',    rarity: 'common' },
  { id: 'icon_frog',    type: 'icon', name: 'Žaba',        value: '🐸', price: 30,  currency: 'coins',    rarity: 'common' },
  { id: 'icon_panda',   type: 'icon', name: 'Panda',       value: '🐼', price: 60,  currency: 'coins',    rarity: 'common' },
  { id: 'icon_owl',     type: 'icon', name: 'Sova',        value: '🦉', price: 60,  currency: 'coins',    rarity: 'common' },
  { id: 'icon_penguin', type: 'icon', name: 'Tučniak',     value: '🐧', price: 60,  currency: 'coins',    rarity: 'common' },
  { id: 'icon_lion',    type: 'icon', name: 'Lev',         value: '🦁', price: 120, currency: 'coins',    rarity: 'rare' },
  { id: 'icon_wolf',    type: 'icon', name: 'Vlk',         value: '🐺', price: 120, currency: 'coins',    rarity: 'rare' },
  { id: 'icon_tiger',   type: 'icon', name: 'Tiger',       value: '🐯', price: 120, currency: 'coins',    rarity: 'rare' },
  { id: 'icon_robot',   type: 'icon', name: 'Robot',       value: '🤖', price: 150, currency: 'coins',    rarity: 'rare' },
  { id: 'icon_wizard',  type: 'icon', name: 'Čarodej',     value: '🧙', price: 200, currency: 'coins',    rarity: 'rare' },
  { id: 'icon_skull',   type: 'icon', name: 'Lebka',       value: '💀', price: 20,  currency: 'diamonds', rarity: 'epic' },
  { id: 'icon_alien',   type: 'icon', name: 'Mimozemšťan', value: '👽', price: 20,  currency: 'diamonds', rarity: 'epic' },
  { id: 'icon_dragon',  type: 'icon', name: 'Drak',        value: '🐉', price: 40,  currency: 'diamonds', rarity: 'epic' },
  { id: 'icon_unicorn', type: 'icon', name: 'Jednorožec',  value: '🦄', price: 40,  currency: 'diamonds', rarity: 'epic' },
  { id: 'icon_brain',   type: 'icon', name: 'Génius',      value: '🧠', price: 60,  currency: 'diamonds', rarity: 'legendary' },
  { id: 'icon_crown',   type: 'icon', name: 'Kráľ',        value: '👑', price: 80,  currency: 'diamonds', rarity: 'legendary' },

  // IKONY — zlaté figúrky (za diamanty)
  { id: 'icon_g_knight', type: 'icon', name: 'Zlatý jazdec', value: '♞︎', cls: 'piece piece-gold', price: 30, currency: 'diamonds', rarity: 'epic' },
  { id: 'icon_g_rook', type: 'icon', name: 'Zlatá veža', value: '♜︎', cls: 'piece piece-gold', price: 30, currency: 'diamonds', rarity: 'epic' },
  { id: 'icon_g_queen', type: 'icon', name: 'Zlatá dáma', value: '♛︎', cls: 'piece piece-gold', price: 50, currency: 'diamonds', rarity: 'epic' },
  { id: 'icon_g_king', type: 'icon', name: 'Zlatý kráľ', value: '♚︎', cls: 'piece piece-gold', price: 80, currency: 'diamonds', rarity: 'legendary' },

  // RÁMČEKY (value = CSS trieda)
  { id: 'frame_none',    type: 'frame', name: 'Bez rámčeka', value: 'frame-none',    price: 0,   currency: 'coins',    rarity: 'free' },
  { id: 'frame_wood',    type: 'frame', name: 'Drevený',     value: 'frame-wood',    price: 40,  currency: 'coins',    rarity: 'common' },
  { id: 'frame_bronze',  type: 'frame', name: 'Bronzový',    value: 'frame-bronze',  price: 80,  currency: 'coins',    rarity: 'common' },
  { id: 'frame_silver',  type: 'frame', name: 'Strieborný',  value: 'frame-silver',  price: 150, currency: 'coins',    rarity: 'rare' },
  { id: 'frame_gold',    type: 'frame', name: 'Zlatý',       value: 'frame-gold',    price: 300, currency: 'coins',    rarity: 'rare' },
  { id: 'frame_ice',     type: 'frame', name: 'Ľadový',      value: 'frame-ice',     price: 35,  currency: 'diamonds', rarity: 'epic' },
  { id: 'frame_fire',    type: 'frame', name: 'Ohnivý',      value: 'frame-fire',    price: 35,  currency: 'diamonds', rarity: 'epic' },
  { id: 'frame_neon',    type: 'frame', name: 'Neónový',     value: 'frame-neon',    price: 50,  currency: 'diamonds', rarity: 'epic' },
  { id: 'frame_rainbow', type: 'frame', name: 'Dúhový',      value: 'frame-rainbow', price: 80,  currency: 'diamonds', rarity: 'legendary' },

  // ŠTÝLY MENA (value = CSS trieda)
  { id: 'name_default', type: 'name', name: 'Obyčajné',      value: 'name-default', price: 0,   currency: 'coins',    rarity: 'free' },
  { id: 'name_red',     type: 'name', name: 'Červené',       value: 'name-red',     price: 40,  currency: 'coins',    rarity: 'common' },
  { id: 'name_blue',    type: 'name', name: 'Modré',         value: 'name-blue',    price: 40,  currency: 'coins',    rarity: 'common' },
  { id: 'name_green',   type: 'name', name: 'Zelené',        value: 'name-green',   price: 40,  currency: 'coins',    rarity: 'common' },
  { id: 'name_pink',    type: 'name', name: 'Ružové',        value: 'name-pink',    price: 40,  currency: 'coins',    rarity: 'common' },
  { id: 'name_gold',    type: 'name', name: 'Zlaté',         value: 'name-gold',    price: 120, currency: 'coins',    rarity: 'rare' },
  { id: 'name_sunset',  type: 'name', name: 'Západ slnka',   value: 'name-sunset',  price: 20,  currency: 'diamonds', rarity: 'epic' },
  { id: 'name_ocean',   type: 'name', name: 'Oceán',         value: 'name-ocean',   price: 20,  currency: 'diamonds', rarity: 'epic' },
  { id: 'name_neon',    type: 'name', name: 'Neón',          value: 'name-neon',    price: 35,  currency: 'diamonds', rarity: 'epic' },
  { id: 'name_fire',    type: 'name', name: 'Oheň',          value: 'name-fire',    price: 50,  currency: 'diamonds', rarity: 'legendary' },
  { id: 'name_rainbow', type: 'name', name: 'Dúha',          value: 'name-rainbow', price: 80,  currency: 'diamonds', rarity: 'legendary' },

  // LIMITOVANÉ (vianočný event) — kupujú sa za 🎁 len v okne eventu počas jeho trvania.
  // V bežnom obchode sa ukážu iba vtedy, keď ich hráč už vlastní.
  { id: 'icon_xmas_tree',    type: 'icon',  name: 'Stromček',  value: '🎄', price: 10, currency: 'gifts', rarity: 'event', event: 'xmas2026' },
  { id: 'icon_xmas_gift',    type: 'icon',  name: 'Darček',    value: '🎁', price: 10, currency: 'gifts', rarity: 'event', event: 'xmas2026' },
  { id: 'icon_xmas_cookie',  type: 'icon',  name: 'Medovník',  value: '🍪', price: 10, currency: 'gifts', rarity: 'event', event: 'xmas2026' },
  { id: 'icon_xmas_bell',    type: 'icon',  name: 'Zvonček',   value: '🔔', price: 12, currency: 'gifts', rarity: 'event', event: 'xmas2026' },
  { id: 'icon_xmas_snowman', type: 'icon',  name: 'Snehuliak', value: '⛄', price: 15, currency: 'gifts', rarity: 'event', event: 'xmas2026' },
  { id: 'icon_xmas_deer',    type: 'icon',  name: 'Sob',       value: '🦌', price: 20, currency: 'gifts', rarity: 'event', event: 'xmas2026' },
  { id: 'icon_xmas_star',    type: 'icon',  name: 'Hviezda',   value: '🌟', price: 25, currency: 'gifts', rarity: 'event', event: 'xmas2026' },
  { id: 'icon_xmas_santa',   type: 'icon',  name: 'Mikuláš',   value: '🎅', price: 35, currency: 'gifts', rarity: 'event', event: 'xmas2026' },
  // Exkluzívna — len z 24. okienka adventného kalendára, nepredáva sa (price: null)
  // Exkluzívna — za porazenie všetkých súperov (rivals.js), nepredáva sa
  { id: 'icon_rivals_hunter', type: 'icon',  name: 'Lovec súperov', value: '🏹', price: null, currency: 'diamonds', rarity: 'event', event: 'rivals' },
  { id: 'icon_advent_angel', type: 'icon',  name: 'Anjel',     value: '👼', price: null, currency: 'gifts', rarity: 'event', event: 'advent2026' },
  // Exkluzívna — za všetky skúšky Šachovej akadémie (academy.js), nepredáva sa
  { id: 'icon_academy_grad', type: 'icon',  name: 'Absolvent', value: '🎓', price: null, currency: 'diamonds', rarity: 'event', event: 'academy' },
  { id: 'board_xmas',        type: 'board', name: 'Vianočná šachovnica', value: 'xmas', price: 60, currency: 'gifts', rarity: 'event', event: 'xmas2026' },
  { id: 'frame_xmas',        type: 'frame', name: 'Vianočný',            value: 'frame-xmas', price: 30, currency: 'gifts', rarity: 'event', event: 'xmas2026' },
  { id: 'name_candy',        type: 'name',  name: 'Cukrová palička',     value: 'name-candy', price: 30, currency: 'gifts', rarity: 'event', event: 'xmas2026' },
  { id: 'effect_xmas',       type: 'effect', name: 'Vianočná nádielka',  value: 'xmas', emoji: '🎁', price: 40, currency: 'gifts', rarity: 'event', event: 'xmas2026' },
  { id: 'pieces_xmas',       type: 'pieces', name: 'Vianočné figúrky',   value: 'xmas', price: 80, currency: 'gifts', rarity: 'event', event: 'xmas2026' },

  // LIMITOVANÉ (🎉 Šťastná hodinka) — nedajú sa kúpiť, len kódom, ktorý sa ukáže na konci hodinky
  { id: 'icon_hh_clover',  type: 'icon',  name: 'Štvorlístok',        value: '🍀', price: null, currency: 'coins', rarity: 'event', event: 'happyhour' },
  { id: 'icon_hh_star',    type: 'icon',  name: 'Padajúca hviezda',   value: '🌠', price: null, currency: 'coins', rarity: 'event', event: 'happyhour' },
  { id: 'icon_hh_party',   type: 'icon',  name: 'Oslava',             value: '🥳', price: null, currency: 'coins', rarity: 'event', event: 'happyhour' },
  { id: 'icon_hh_jackpot', type: 'icon',  name: 'Jackpot',            value: '🎰', price: null, currency: 'coins', rarity: 'event', event: 'happyhour' },
  { id: 'icon_hh_rocket',  type: 'icon',  name: 'Raketa',             value: '🚀', price: null, currency: 'coins', rarity: 'event', event: 'happyhour' },
  { id: 'frame_lucky',     type: 'frame', name: 'Šťastný',            value: 'frame-lucky', price: null, currency: 'coins', rarity: 'event', event: 'happyhour' },
  { id: 'name_lucky',      type: 'name',  name: 'Zlatá horúčka',      value: 'name-lucky',  price: null, currency: 'coins', rarity: 'event', event: 'happyhour' },

  // LIMITOVANÉ (⚔️ spoloční bossovia, live-boss.js) — najvyššia odmena po porážke
  { id: 'icon_boss_dragon', type: 'icon', name: 'Drakobijec', value: '🐲', price: null, currency: 'coins', rarity: 'event', event: 'boss' },
  { id: 'icon_boss_king',   type: 'icon', name: 'Kráľobijec', value: '👹', price: null, currency: 'coins', rarity: 'event', event: 'boss' },
  { id: 'icon_boss_ice',    type: 'icon', name: 'Lámač ľadu', value: '🧊', price: null, currency: 'coins', rarity: 'event', event: 'boss' },
  { id: 'icon_boss_bunny',  type: 'icon', name: 'Lovec zajacov', value: '🥕', price: null, currency: 'coins', rarity: 'event', event: 'boss' },
  { id: 'icon_boss_kraken', type: 'icon', name: 'Krotiteľ krakena', value: '🐙', price: null, currency: 'coins', rarity: 'event', event: 'boss' },

  // LIMITOVANÉ (🤝 Pozvi kamaráta, invite.js) — za pozvaných kamarátov
  { id: 'icon_invite_hello',  type: 'icon', name: 'Nováčik',        value: '👋', price: null, currency: 'coins', rarity: 'event', event: 'pozvi' },
  { id: 'icon_invite_friend', type: 'icon', name: 'Dobrý kamarát',  value: '🤝', price: null, currency: 'coins', rarity: 'event', event: 'pozvi' },
  { id: 'icon_invite_star',   type: 'icon', name: 'Ambasádor',      value: '📣', price: null, currency: 'coins', rarity: 'event', event: 'pozvi' },
  { id: 'icon_invite_crown',  type: 'icon', name: 'Hviezda klubu',  value: '🌟', price: null, currency: 'coins', rarity: 'event', event: 'pozvi' },

  // LIMITOVANÉ (📱 Hra ako appka, install.js) — za prvé spustenie z plochy
  { id: 'icon_app_phone', type: 'icon', name: 'Appkár', value: '📱', price: null, currency: 'coins', rarity: 'event', event: 'appka' },

  // LIMITOVANÉ (🥂 Silvester, silvester.js · 🎯 Predsavzatie, resolution.js)
  { id: 'icon_silv_2027', type: 'icon', name: 'Silvester 2027',   value: '🥂', price: null, currency: 'coins', rarity: 'event', event: 'silvester' },
  { id: 'icon_silv_fire', type: 'icon', name: 'Ohňostrojár',      value: '🎆', price: null, currency: 'coins', rarity: 'event', event: 'silvester' },
  { id: 'icon_goal_2027', type: 'icon', name: 'Predsavzatie 2027', value: '🎯', price: null, currency: 'coins', rarity: 'event', event: 'predsavzatie' },
  // 📈 ratingové míľniky (rating-milestones.js) — nedajú sa kúpiť
  // 🗓️ výzva 2027 (year-challenge.js)
  { id: 'icon_year_1000', type: 'icon', name: 'Tisícka 2027',  value: '🏅', price: null, currency: 'coins', rarity: 'event', event: 'year2027' },
  { id: 'icon_year_2027', type: 'icon', name: 'Legenda 2027',  value: '🎆', price: null, currency: 'coins', rarity: 'event', event: 'year2027' },
  { id: 'icon_rating_1200', type: 'icon', name: 'Bronzový šachista',  value: '🥉', price: null, currency: 'coins', rarity: 'event', event: 'rating' },
  { id: 'icon_rating_1600', type: 'icon', name: 'Strieborný šachista', value: '🥈', price: null, currency: 'coins', rarity: 'event', event: 'rating' },
  { id: 'icon_rating_2000', type: 'icon', name: 'Zlatý šachista',     value: '🥇', price: null, currency: 'coins', rarity: 'event', event: 'rating' },
  { id: 'icon_rating_2500', type: 'icon', name: 'Diamantový šachista', value: '💠', price: null, currency: 'coins', rarity: 'event', event: 'rating' },
  { id: 'icon_track_gold', type: 'icon', name: 'Lovec truhlíc',    value: '🗝️', price: null, currency: 'coins', rarity: 'event', event: 'track' },

  // LIMITOVANÉ (🎡 Koleso šťastia) — len z 🍀 jackpotu na kolese
  { id: 'icon_wheel_wheel',    type: 'icon', name: 'Koleso šťastia', value: '🎡', price: null, currency: 'coins', rarity: 'event', event: 'koleso' },
  { id: 'icon_wheel_envelope', type: 'icon', name: 'Šťastná obálka', value: '🧧', price: null, currency: 'coins', rarity: 'event', event: 'koleso' },
  { id: 'icon_wheel_pinata',   type: 'icon', name: 'Piňata',         value: '🪅', price: null, currency: 'coins', rarity: 'event', event: 'koleso' },

  // LIMITOVANÉ (💘 Valentínsky mini event 12.–15. 2. 2027) — kupujú sa za 💝 v okne Valentína
  { id: 'icon_val_choco',    type: 'icon',  name: 'Čokoláda',      value: '🍫', price: 10, currency: 'hearts', rarity: 'event', event: 'valentin2027' },
  { id: 'icon_val_letter',   type: 'icon',  name: 'Ľúbostný list', value: '💌', price: 12, currency: 'hearts', rarity: 'event', event: 'valentin2027' },
  { id: 'icon_val_rose',     type: 'icon',  name: 'Ruža',          value: '🌹', price: 15, currency: 'hearts', rarity: 'event', event: 'valentin2027' },
  { id: 'icon_val_teddy',    type: 'icon',  name: 'Macko',         value: '🧸', price: 18, currency: 'hearts', rarity: 'event', event: 'valentin2027' },
  { id: 'icon_val_cupid',    type: 'icon',  name: 'Amor',          value: '💘', price: 25, currency: 'hearts', rarity: 'event', event: 'valentin2027' },
  { id: 'frame_heart',       type: 'frame', name: 'Srdcový',       value: 'frame-heart', price: 35, currency: 'hearts', rarity: 'event', event: 'valentin2027' },
  { id: 'name_love',         type: 'name',  name: 'Ružová láska',  value: 'name-love',   price: 35, currency: 'hearts', rarity: 'event', event: 'valentin2027' },
  { id: 'board_valentin',    type: 'board', name: 'Valentínska šachovnica', value: 'valentin', price: 60, currency: 'hearts', rarity: 'event', event: 'valentin2027' },
  // LIMITOVANÉ (🎭 Fašiangy 5.–9. 2. 2027) — kupujú sa za 🎭 v okne Fašiangov
  { id: 'icon_fas_mask',     type: 'icon',  name: 'Maska',          value: '🎭', price: 10, currency: 'masks', rarity: 'event', event: 'fasiangy2027' },
  { id: 'icon_fas_donut',    type: 'icon',  name: 'Šiška',          value: '🍩', price: 12, currency: 'masks', rarity: 'event', event: 'fasiangy2027' },
  { id: 'icon_fas_clown',    type: 'icon',  name: 'Šašo',           value: '🤡', price: 15, currency: 'masks', rarity: 'event', event: 'fasiangy2027' },
  { id: 'icon_fas_confetti', type: 'icon',  name: 'Konfety',        value: '🎊', price: 20, currency: 'masks', rarity: 'event', event: 'fasiangy2027' },
  { id: 'frame_carnival',    type: 'frame', name: 'Karnevalový',    value: 'frame-carnival', price: 35, currency: 'masks', rarity: 'event', event: 'fasiangy2027' },
  { id: 'name_confetti',     type: 'name',  name: 'Konfety',        value: 'name-confetti',  price: 35, currency: 'masks', rarity: 'event', event: 'fasiangy2027' },
  { id: 'board_karneval',    type: 'board', name: 'Karnevalová šachovnica', value: 'karneval', price: 60, currency: 'masks', rarity: 'event', event: 'fasiangy2027' },

  // LIMITOVANÉ (event Majstri šachu 2027) — za 🏆 trofeje v okne eventu
  { id: 'icon_m_kasparov',  type: 'icon',  name: 'Kasparov',          value: '♚︎', cls: 'piece piece-gold', price: 12, currency: 'trophies', rarity: 'event', event: 'masters2027' },
  { id: 'icon_m_fischer',   type: 'icon',  name: 'Fischer',           value: '♔︎', cls: 'piece piece-gold', price: 14, currency: 'trophies', rarity: 'event', event: 'masters2027' },
  { id: 'icon_m_carlsen',   type: 'icon',  name: 'Carlsen',           value: '♛︎', cls: 'piece piece-gold', price: 17, currency: 'trophies', rarity: 'event', event: 'masters2027' },
  { id: 'frame_laurel',     type: 'frame', name: 'Vavrínový veniec',  value: 'frame-laurel',     price: 24, currency: 'trophies', rarity: 'event', event: 'masters2027' },
  { id: 'name_master_gold', type: 'name',  name: 'Zlato majstrov',    value: 'name-master-gold', price: 30, currency: 'trophies', rarity: 'event', event: 'masters2027' },
  { id: 'board_tournament', type: 'board', name: 'Turnajová šachovnica', value: 'tournament', price: 45, currency: 'trophies', rarity: 'event', event: 'masters2027' },
  // odmena zo 100. (poslednej) úrovne passu (bezplatná linka) — nepredáva sa
  // MASTERY PASS (Exploring Masters) — len z passu za 🎓 mastery body, nepredávajú sa
  { id: 'icon_mastery_knight', type: 'icon',  name: 'Majstrovský jazdec', value: '♞︎', cls: 'piece piece-mastery', price: null, currency: 'coins', rarity: 'event', event: 'mastery' },
  { id: 'frame_mastery',       type: 'frame', name: 'Majstrovský',        value: 'frame-mastery', price: null, currency: 'coins', rarity: 'event', event: 'mastery' },
  { id: 'icon_mastery_crown',  type: 'icon',  name: 'Koruna majstrov',    value: '👑', price: null, currency: 'coins', rarity: 'event', event: 'mastery' },
  { id: 'name_mastery',        type: 'name',  name: 'Smaragdové meno',    value: 'name-mastery', price: null, currency: 'coins', rarity: 'event', event: 'mastery' },
  { id: 'icon_mastery_temple', type: 'icon',  name: 'Sieň slávy',         value: '🏛', price: null, currency: 'coins', rarity: 'event', event: 'mastery' },
  { id: 'board_mastery',       type: 'board', name: 'Majstrovská šachovnica', value: 'mastery', price: null, currency: 'coins', rarity: 'event', event: 'mastery' },
  { id: 'pieces_mastery',      type: 'pieces', name: 'Majstrovské figúrky', value: 'mastery', price: null, currency: 'coins', rarity: 'event', event: 'mastery' },
  { id: 'effect_crowns',       type: 'effect', name: 'Dážď korún',        value: 'crowns', emoji: '👑', price: null, currency: 'coins', rarity: 'event', event: 'mastery' },
  { id: 'name_legend',         type: 'name',  name: 'Legenda',            value: 'name-legend', price: null, currency: 'coins', rarity: 'event', event: 'mastery' },
  { id: 'icon_legend',         type: 'icon',  name: 'Legenda šachu',      value: '🌟', price: null, currency: 'coins', rarity: 'event', event: 'mastery' },
  { id: 'icon_trophy',      type: 'icon',  name: 'Trofej',            value: '🏆', price: null, currency: 'trophies', rarity: 'event', event: 'pass2027' },

  // ŠACHOVNICE — prvé štyri sú zadarmo, ostatné sa kupujú (farby v css/board-themes.css)
  { id: 'board_classic', type: 'board', name: 'Klasika',  value: 'classic', price: 0,   currency: 'coins',    rarity: 'free' },
  { id: 'board_green',   type: 'board', name: 'Zelená',   value: 'green',   price: 0,   currency: 'coins',    rarity: 'free' },
  { id: 'board_blue',    type: 'board', name: 'Modrá',    value: 'blue',    price: 0,   currency: 'coins',    rarity: 'free' },
  { id: 'board_wood',    type: 'board', name: 'Drevo',    value: 'wood',    price: 0,   currency: 'coins',    rarity: 'free' },
  { id: 'board_pink',    type: 'board', name: 'Ružová',   value: 'pink',    price: 150, currency: 'coins',    rarity: 'common' },
  { id: 'board_ocean',   type: 'board', name: 'Oceán',    value: 'ocean',   price: 200, currency: 'coins',    rarity: 'common' },
  { id: 'board_marble',  type: 'board', name: 'Mramor',   value: 'marble',  price: 300, currency: 'coins',    rarity: 'rare' },
  { id: 'board_night',   type: 'board', name: 'Nočná',    value: 'night',   price: 350, currency: 'coins',    rarity: 'rare' },
  { id: 'board_lava',    type: 'board', name: 'Láva',     value: 'lava',    price: 20,  currency: 'diamonds', rarity: 'epic' },
  { id: 'board_galaxy',  type: 'board', name: 'Galaxia',  value: 'galaxy',  price: 30,  currency: 'diamonds', rarity: 'legendary' },

  // ZVUKOVÉ BALÍČKY — tóny pri ťahoch a výhrach (js/audio.js)
  { id: 'sound_classic', type: 'sound', name: 'Klasické',  value: 'classic', emoji: '🔔', price: 0,   currency: 'coins',    rarity: 'free' },
  { id: 'sound_wood',    type: 'sound', name: 'Drevené',   value: 'wood',    emoji: '🪵', price: 120, currency: 'coins',    rarity: 'common' },
  { id: 'sound_retro',   type: 'sound', name: 'Retro 8-bit', value: 'retro', emoji: '👾', price: 200, currency: 'coins',    rarity: 'rare' },
  { id: 'sound_magic',   type: 'sound', name: 'Kúzelné',   value: 'magic',   emoji: '🪄', price: 15,  currency: 'diamonds', rarity: 'epic' },

  // EFEKTY VÝHRY — namiesto konfiet pri vyriešení (js/confetti.js)
  { id: 'effect_confetti',  type: 'effect', name: 'Konfety',    value: 'confetti',  emoji: '🎊', price: 0,   currency: 'coins',    rarity: 'free' },
  { id: 'effect_stars',     type: 'effect', name: 'Hviezdy',    value: 'stars',     emoji: '⭐', price: 150, currency: 'coins',    rarity: 'common' },
  { id: 'effect_hearts',    type: 'effect', name: 'Srdiečka',   value: 'hearts',    emoji: '💖', price: 200, currency: 'coins',    rarity: 'common' },
  { id: 'effect_snow',      type: 'effect', name: 'Sneženie',   value: 'snow',      emoji: '❄️', price: 250, currency: 'coins',    rarity: 'rare' },
  { id: 'effect_coins',     type: 'effect', name: 'Dážď mincí', value: 'coins',     emoji: '🪙', price: 20,  currency: 'diamonds', rarity: 'epic' },
  { id: 'effect_fireworks', type: 'effect', name: 'Ohňostroj',  value: 'fireworks', emoji: '🎆', price: 30,  currency: 'diamonds', rarity: 'legendary' },

  // SADY FIGÚROK — vlastné obrázky figúrok (img/chesspieces/<value>/, vyrobené skriptom make_pieces.py)
  { id: 'pieces_classic', type: 'pieces', name: 'Klasické',         value: 'classic', price: 0,   currency: 'coins',    rarity: 'free' },
  { id: 'pieces_wood',    type: 'pieces', name: 'Drevené',          value: 'wood',    price: 150, currency: 'coins',    rarity: 'common' },
  { id: 'pieces_ice',     type: 'pieces', name: 'Ľadové',           value: 'ice',     price: 250, currency: 'coins',    rarity: 'rare' },
  { id: 'pieces_gold',    type: 'pieces', name: 'Zlato a striebro', value: 'gold',    price: 400, currency: 'coins',    rarity: 'rare' },
  { id: 'pieces_neon',    type: 'pieces', name: 'Neónové',          value: 'neon',    price: 15,  currency: 'diamonds', rarity: 'epic' },
  { id: 'pieces_gem',     type: 'pieces', name: 'Smaragd a rubín',  value: 'gem',     price: 25,  currency: 'diamonds', rarity: 'legendary' },
]

const TABS = [
  { id: 'icon',    label: '😀 Ikony' },
  { id: 'frame',   label: '⭕ Rámčeky' },
  { id: 'name',    label: '✨ Mená' },
  { id: 'pieces',  label: '♟ Figúrky' },
  { id: 'board',   label: '🏁 Šachovnice' },
  { id: 'sound',   label: '🔊 Zvuky' },
  { id: 'effect',  label: '🎉 Efekty' },
  { id: 'freezer', label: '❄️ Zmrazovače a 🛡️ štíty' },
  { id: 'hints',   label: '💡 Nápovedy' },
  { id: 'cards',   label: '🃏 Balíčky', when: () => isAlbumReleased() },
  { id: 'promo',   label: '🎟️ Kódy' },
]

// Poradie v obchode: od základných po legendárne (v rámci vzácnosti podľa ITEMS).
const RARITY_ORDER = Object.keys(RARITIES)

const EQUIP_KEY = { icon: 'equippedIcon', frame: 'equippedFrame', name: 'equippedNameStyle', pieces: 'equippedPieces', sound: 'equippedSound', effect: 'equippedEffect' }
export const CURRENCY_ICON = { coins: '🪙', diamonds: '💎', gifts: '🎁', trophies: '🏆', hearts: '💝', masks: '🎭' }

let activeTab = 'icon'
// 🎉 tlačidlo „Uplatniť“ v banneri šťastnej hodinky — otvorí obchod na karte Kódy a kód hneď uplatní
export function redeemPromo(code) {
  openShop('promo')
  redeem(code)
}

let pendingBuyId = null // druhý klik na cenu = potvrdenie nákupu
let message = ''

// 🌟 sezóny pridávajú svoje ikony za behu (season.js)
export const addItem = item => { if (!ITEMS.some(i => i.id === item.id)) ITEMS.push(item) }
export const itemById = id => ITEMS.find(i => i.id === id)
export const isOwned = item => item.price === 0 || state.ownedItems.includes(item.id)
const balance = currency => ({ coins: state.coins, diamonds: state.diamonds, gifts: state.giftCoins, trophies: state.trophies }[currency])

// Sada figúrok na šachovnici (obrázky v img/chesspieces/<sada>/, viď game-instance.js)
export function applyPieceSet() {
  const item = itemById(state.equippedPieces) || itemById('pieces_classic')
  setPieceSet(item.value)
}

export function piecesPreviewHtml(item) {
  return '<span class="pieces-preview">' +
    ['wK', 'wN', 'bQ', 'bN'].map(p => `<img src="${pieceImageUrl(p, item.value)}" alt="">`).join('') +
    '</span>'
}

export const getAllItems = () => ITEMS

// Cena po zľave šťastnej hodinky (len bežné veci za 🪙 a 💎, nie limitované z eventov)
const onSale = item => !item.event && (item.currency === 'coins' || item.currency === 'diamonds') && happyPrice(item.price) !== item.price
const priceOf = item => onSale(item) ? happyPrice(item.price) : item.price

export function getEventItems(eventId) {
  return ITEMS.filter(i => i.event === eventId)
}

function escapeHtml(text) {
  return text.replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]))
}

// HTML avatara (ikona v rámčeku) — používa profil v lište aj obchod.
export function avatarHtml(iconId, frameId, size) {
  const icon = itemById(iconId) || itemById('icon_default')
  const frame = itemById(frameId) || itemById('frame_none')
  return `<span class="avatar avatar-${size} ${frame.value}"><span class="avatar-icon ${icon.cls || ''}">${icon.value}</span></span>`
}

export function nameHtml(styleId, text = state.profileName) {
  const style = itemById(styleId) || itemById('name_default')
  return `<span class="profile-name ${style.value}">${escapeHtml(text)}</span>`
}

// PROFIL V HORNEJ LIŠTE
// Nasadený titul (len ak je jeho achievement odomknutý), inak ''
export function titleHtml() {
  const t = titleById(state.equippedTitle)
  if (!t || !state.unlockedAchievements.includes(t.id)) return ''
  // titleStyle (napr. 'rainbow' pre titul Majster z passu) má prednosť pred farbou úrovne
  return `<span class="profile-title ${t.titleStyle ? 'title-' + t.titleStyle : 'title-level-' + t.level}">${t.title}</span>`
}

export function renderProfile() {
  document.getElementById('profileBtn').innerHTML =
    avatarHtml(state.equippedIcon, state.equippedFrame, 'sm') +
    `<span class="profile-text">${nameHtml(state.equippedNameStyle)}${titleHtml()}</span>`
}

// 🎟️ promo kód (promo.js) — overenie je asynchrónne (SHA-256)
async function redeem(code) {
  const input = document.getElementById('promoInput')
  const res = await redeemCode(code !== undefined ? code : input ? input.value : '', id => (itemById(id) || { name: id }).name)
  message = res.html
  renderShop()
  if (res.ok) { updateCoinsDisplay(); updateDiamondsDisplay(); refreshStreakUi(); renderProfile(); checkAchievements() }
}

// Vloženie kódu zo schránky jedným klikom (aj celý odkaz ?kod=… sa rozpozná)
async function pasteCode() {
  try {
    const text = await navigator.clipboard.readText()
    const m = /[?&]kod=([^&\s]+)/.exec(text)
    const input = document.getElementById('promoInput')
    if (input) input.value = m ? decodeURIComponent(m[1]) : text.trim().slice(0, 24)
    if (input && input.value) redeem()
  } catch {
    message = '📋 Schránka nie je dostupná — vlož kód ručne (Ctrl+V).'
    renderShop()
  }
}

// Odkaz ?kod=SUPERI → otvorí obchod na karte Kódy a kód hneď uplatní (stačí jeden klik na odkaz).
function checkPromoLink() {
  const code = new URLSearchParams(location.search).get('kod')
  if (!code) return
  const url = new URL(location.href)
  url.searchParams.delete('kod')
  history.replaceState(null, '', url)
  openShop('promo')
  redeem(code)
}

export function initShop() {
  renderProfile()
  applyPieceSet()
  const modal = document.getElementById('shopModal')

  modal.addEventListener('click', e => {
    const el = e.target.closest('[data-shop]')
    if (!el) return
    const action = el.dataset.shop
    const id = el.dataset.id

    if (action === 'close') { closeShop(); return }
    if (action === 'tab') { activeTab = el.dataset.tab; pendingBuyId = null; message = '' }
    else if (action === 'buy') buy(id)
    else if (action === 'equip') equip(id)
    else if (action === 'buyFreezer') buyFreezer()
    else if (action === 'buyHints') buyHints(id)
    else if (action === 'buyShield') buyShield()
    else if (action === 'preview') {
      const item = itemById(id)
      if (item.type === 'sound') previewSoundPack(item.value)
      else previewEffect(item.value)
      return
    }
    else if (action === 'saveName') saveName()
    else if (action === 'redeem') { redeem(); return }
    else if (action === 'paste') { pasteCode(); return }
    renderShop()
  })

  modal.addEventListener('keydown', e => {
    if (e.key === 'Enter' && e.target.id === 'promoInput') { redeem(); return }
    if (e.key === 'Enter' && e.target.id === 'profileNameInput') {
      saveName()
      renderShop()
    }
  })

  document.addEventListener('keydown', e => {
    if (e.key === 'Escape' && modal.classList.contains('open')) closeShop()
  })

  checkPromoLink()
}

export function openShop(tab) {
  if (tab) activeTab = tab
  pendingBuyId = null
  message = ''
  document.getElementById('streakPanel').classList.remove('open')
  document.getElementById('traderPanel').classList.remove('open')
  document.getElementById('shopModal').classList.add('open')
  document.getElementById('shopBackdrop').classList.add('open')
  renderShop()
}

export function closeShop() {
  document.getElementById('shopModal').classList.remove('open')
  document.getElementById('shopBackdrop').classList.remove('open')
}

function buy(id) {
  const item = itemById(id)
  if (!item || isOwned(item)) return
  const price = priceOf(item)
  if (balance(item.currency) < price) return
  // Prvý klik len opýta potvrdenie, druhý kúpi.
  if (pendingBuyId !== id) {
    pendingBuyId = id
    message = ''
    return
  }
  spend(item.currency, price)
  state.ownedItems.push(item.id)
  if (item.type === 'board') applyBoardTheme(item.value)
  else state[EQUIP_KEY[item.type]] = item.id // kúpená vec sa rovno nasadí
  pendingBuyId = null
  message = '🎉 Kúpené: ' + item.name + '!'
  saveAll()
  soundAchievement()
  renderProfile()
  applyPieceSet()
}

// Pre stránku profilu: všetky položky daného typu (icon/frame/name) a nasadenie
export function getItemsOfType(type) {
  return ITEMS.filter(i => i.type === type)
}

export function equipItem(id) {
  equip(id)
}

function equip(id) {
  const item = itemById(id)
  if (!item || !isOwned(item)) return
  if (item.type === 'board') applyBoardTheme(item.value)
  else state[EQUIP_KEY[item.type]] = item.id
  pendingBuyId = null
  message = ''
  saveAll()
  renderProfile()
  applyPieceSet()
}

function buyShield() {
  if (shields() >= SHIELD_MAX || state.coins < SHIELD_PRICE) return
  if (pendingBuyId !== 'shield') { pendingBuyId = 'shield'; message = ''; return }
  pendingBuyId = null
  spend('coins', SHIELD_PRICE)
  addShield()
  message = `🛡️ Štít comba kúpený! Máš ${shields()} / ${SHIELD_MAX}.`
  saveAll()
  soundAchievement()
}

function shieldHtml() {
  const n = shields(), full = n >= SHIELD_MAX
  const slots = Array.from({ length: SHIELD_MAX }, (_, i) => `<span class="freezer-slot shield-slot ${i < n ? 'filled' : ''}">🛡️</span>`).join('')
  const btn = full ? '<button class="shop-btn equipped" disabled>Zásoba je plná</button>'
    : state.coins < SHIELD_PRICE ? `<button class="shop-btn locked" disabled>🪙 ${SHIELD_PRICE}</button>`
    : pendingBuyId === 'shield' ? `<button class="shop-btn confirm" data-shop="buyShield">Kúpiť za 🪙 ${SHIELD_PRICE}?</button>`
    : `<button class="shop-btn price coins" data-shop="buyShield">Kúpiť za 🪙 ${SHIELD_PRICE}</button>`
  return `
    <div class="freezer-card">
      <div class="freezer-slots">${slots}</div>
      <div class="freezer-count">🛡️ Štít comba · ${n} / ${SHIELD_MAX}</div>
      <p class="freezer-text">Keď pri combe <b>3 a viac</b> spravíš chybu, štít sa <b>použije sám</b> a combo sa nepreruší
        (raz za úlohu). Pred nápovedou ani preskočením úlohy nechráni.</p>
      ${btn}
    </div>`
}

function buyFreezer() {
  if (state.streakFreezers >= MAX_FREEZERS || state.coins < FREEZER_PRICE) return
  spend('coins', FREEZER_PRICE)
  state.streakFreezers++
  message = '❄️ Zmrazovač kúpený! Máš ' + state.streakFreezers + ' / ' + MAX_FREEZERS + '.'
  saveAll()
  soundAchievement()
  refreshStreakUi()
}

function saveName() {
  const input = document.getElementById('profileNameInput')
  const name = input.value.trim().slice(0, NAME_MAX_LENGTH)
  if (!name) return
  state.profileName = name
  message = '✅ Meno uložené.'
  saveAll()
  renderProfile()
}

// VYKRESLENIE OBCHODU
function renderShop() {
  const modal = document.getElementById('shopModal')
  modal.innerHTML = `
    <div class="shop-head">
      <div class="shop-title">🛒 Obchod</div>
      <div class="shop-balance">
        <span class="shop-coins">🪙 ${state.coins}</span>
        <span class="shop-diamonds">💎 ${state.diamonds}</span>
      </div>
      <button class="shop-close" data-shop="close" title="Zavrieť">✕</button>
    </div>

    <div class="shop-profile">
      ${avatarHtml(state.equippedIcon, state.equippedFrame, 'lg')}
      <div class="shop-profile-info">
        ${nameHtml(state.equippedNameStyle)}
        <div class="shop-name-edit">
          <input id="profileNameInput" type="text" maxlength="${NAME_MAX_LENGTH}" value="${escapeHtml(state.profileName)}" placeholder="Tvoje meno">
          <button data-shop="saveName">Uložiť</button>
        </div>
      </div>
    </div>

    <div class="shop-tabs">
      ${TABS.filter(t => !t.when || t.when()).map(t => `<button class="shop-tab ${t.id === activeTab ? 'active' : ''}" data-shop="tab" data-tab="${t.id}">${t.label}</button>`).join('')}
    </div>

    ${message ? `<div class="shop-message">${message}</div>` : ''}

    <div class="shop-content">
      ${activeTab === 'freezer' ? freezerHtml() + shieldHtml() : activeTab === 'hints' ? hintsHtml() : activeTab === 'promo' ? promoTabHtml() : activeTab === 'cards' ? albumShopHtml() : itemsHtml(activeTab)}
    </div>
  `
  // na karte Kódy rovno písať (na mobile nie — vyskočila by klávesnica)
  if (activeTab === 'promo' && !matchMedia('(pointer: coarse)').matches) {
    const inp = document.getElementById('promoInput')
    if (inp && !inp.value) inp.focus()
  }
}

export function itemPreviewHtml(item) {
  if (item.type === 'icon') return avatarHtml(item.id, state.equippedFrame, 'md')
  if (item.type === 'frame') return avatarHtml(state.equippedIcon, item.id, 'md')
  if (item.type === 'pieces') return piecesPreviewHtml(item)
  if (item.type === 'board') return boardPreviewHtml(item)
  if (item.type === 'sound' || item.type === 'effect') {
    return `<span class="fx-preview"><span class="fx-emoji">${item.emoji}</span>
      <button class="fx-play" data-shop="preview" data-id="${item.id}" title="Vyskúšať">▶ Ukážka</button></span>`
  }
  return nameHtml(item.id, state.profileName)
}

export const isEquipped = item => item.type === 'board' ? currentBoardTheme === item.value : state[EQUIP_KEY[item.type]] === item.id

// Náhľad šachovnice 4×4 (triedy .bt-<téma> .bt-l / .bt-d v css/board-themes.css)
function boardPreviewHtml(item) {
  return `<span class="board-preview bt-${item.value}">` + Array.from({ length: 16 }, (_, i) =>
    `<span class="${(Math.floor(i / 4) + i) % 2 === 0 ? 'bt-l' : 'bt-d'}"></span>`).join('') + '</span>'
}

function itemButtonHtml(item) {
  const equipped = isEquipped(item)
  if (equipped) return `<button class="shop-btn equipped" disabled>✓ Používaš</button>`
  if (isOwned(item)) return `<button class="shop-btn equip" data-shop="equip" data-id="${item.id}">Použiť</button>`

  const icon = CURRENCY_ICON[item.currency]
  const price = priceOf(item)
  const old = onSale(item) ? `<s class="shop-old-price">${item.price}</s> ` : '' // 🏷️ výpredaj šťastnej hodinky
  if (balance(item.currency) < price) {
    return `<button class="shop-btn locked" disabled>${icon} ${old}${price}</button>`
  }
  if (pendingBuyId === item.id) {
    return `<button class="shop-btn confirm" data-shop="buy" data-id="${item.id}">Kúpiť za ${price} ${icon}?</button>`
  }
  return `<button class="shop-btn price ${item.currency}" data-shop="buy" data-id="${item.id}">${icon} ${old}${price}</button>`
}

function itemsHtml(type) {
  return `<div class="shop-grid ${type === 'name' ? 'shop-grid-names' : ''}">` +
    ITEMS.filter(i => i.type === type && (!i.event || isOwned(i)))
      .sort((a, b) => RARITY_ORDER.indexOf(a.rarity) - RARITY_ORDER.indexOf(b.rarity))
      .map(item => `
      <div class="shop-item rarity-${item.rarity} ${isEquipped(item) ? 'is-equipped' : ''}">
        <div class="shop-item-preview">${itemPreviewHtml(item)}</div>
        <div class="shop-item-name">${item.name}</div>
        <div class="shop-item-rarity">${RARITIES[item.rarity].name}</div>
        ${itemButtonHtml(item)}
      </div>
    `).join('') + '</div>'
}

// 💡 balíčky nápovied (spotrebný tovar — dá sa kupovať opakovane)
function hintsHtml() {
  return `
    <div class="freezer-card">
      <div class="freezer-count">💡 Máš <b>${hintsLeft()}</b> nápovied</div>
      <p class="freezer-text">Každý deň máš <b>1 nápovedu zadarmo</b>${freeHintToday() ? ' (dnes ešte nevyužitá ✅)' : ''}. Ďalšie sa berú zo zásoby.
        Nápovedy získaš aj v 🛤️ dennom tracku a v Mastery passe.</p>
    </div>
    <div class="shop-grid">${HINT_PACKS.map(p => {
      const icon = CURRENCY_ICON[p.currency]
      const btn = balance(p.currency) < p.price ? `<button class="shop-btn locked" disabled>${icon} ${p.price}</button>`
        : pendingBuyId === p.id ? `<button class="shop-btn confirm" data-shop="buyHints" data-id="${p.id}">Kúpiť za ${p.price} ${icon}?</button>`
        : `<button class="shop-btn price ${p.currency}" data-shop="buyHints" data-id="${p.id}">${icon} ${p.price}</button>`
      return `<div class="shop-item rarity-common">
          <div class="shop-item-preview"><span class="hp-big">💡<b>${p.n}</b></span></div>
          <div class="shop-item-name">${p.name}</div>
          <div class="shop-item-rarity">${p.n} nápovied</div>
          ${btn}
        </div>`
    }).join('')}</div>`
}

function buyHints(id) {
  const p = HINT_PACKS.find(x => x.id === id)
  if (!p || balance(p.currency) < p.price) return
  if (pendingBuyId !== id) { pendingBuyId = id; message = ''; return }
  pendingBuyId = null
  spend(p.currency, p.price)
  addHints(p.n)
  message = `💡 Kúpené: ${p.n} nápovied! Teraz máš ${hintsLeft()}.`
  saveAll()
  soundAchievement()
}

function freezerHtml() {
  const full = state.streakFreezers >= MAX_FREEZERS
  const enough = state.coins >= FREEZER_PRICE
  const slots = Array.from({ length: MAX_FREEZERS }, (_, i) =>
    `<span class="freezer-slot ${i < state.streakFreezers ? 'filled' : ''}">❄️</span>`).join('')
  let button
  if (full) button = `<button class="shop-btn equipped" disabled>Zásoba je plná</button>`
  else if (!enough) button = `<button class="shop-btn locked" disabled>🪙 ${FREEZER_PRICE}</button>`
  else button = `<button class="shop-btn price coins" data-shop="buyFreezer">Kúpiť za 🪙 ${FREEZER_PRICE}</button>`

  return `
    <div class="freezer-card">
      <div class="freezer-slots">${slots}</div>
      <div class="freezer-count">${state.streakFreezers} / ${MAX_FREEZERS}</div>
      <p class="freezer-text">
        Keď jeden deň nevyriešiš ani jedno puzzle, zmrazovač sa <b>použije automaticky</b>
        a tvoja 🔥 séria dní sa nepreruší. Na každý vynechaný deň padne jeden zmrazovač.
      </p>
      <p class="freezer-text">Naraz môžeš mať najviac ${MAX_FREEZERS}.</p>
      <p class="freezer-secret">❄️ psst… tajný kód: MRAZIK</p>
      ${button}
    </div>
  `
}
