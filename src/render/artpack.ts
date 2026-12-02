import type { FurnitureKey } from './furniture';
import type { ItemId } from '../core/gameTypes';

// Which file in public/assets/artpack holds each item's icon.
//
// Explicit rather than derived from ITEM_IDS' key order: the icons come from a
// sheet whose reading order happens to match today, and reordering ITEMS would
// silently swap every icon with no test failing. A Record<ItemId, string> makes
// a missing icon a compile error instead.
//
// Produced by tools/build-artpack.mjs from 05_物品图标.png.
export const ITEM_ICON_FILES: Record<ItemId, string> = {
  clean_water: 'item-clean_water.png',
  dirty_water: 'item-dirty_water.png',
  ration_pack: 'item-ration_pack.png',
  bread: 'item-bread.png',
  medkit: 'item-medkit.png',
  battery: 'item-battery.png',
  scrap_metal: 'item-scrap_metal.png',
  wood: 'item-wood.png',
  cloth: 'item-cloth.png',
  tape: 'item-tape.png',
  filter: 'item-filter.png',
  wire: 'item-wire.png',
  fuse: 'item-fuse.png',
  crowbar: 'item-crowbar.png',
  flashlight: 'item-flashlight.png',
};

// Texture key -> file for the four characters. These used to be baked by
// pixelArt.ts as one shared `drawHumanoid` shape in four colours, so the player,
// both neighbours and the night threat were the same figure with different paint.
// tools/build-characters.mjs draws them instead, on one 32x48 canvas with a
// shared foot baseline and one shared palette.
//
// Explicit rather than derived: the game asks for these keys by literal
// ('player', 'wanderer') or by expression (npc_alin / npc_xiaozhou), and a
// missing entry has to be a compile error rather than a green placeholder box.
//
// The four residents after the wanderer are different: they have no painted
// sheet. Their walk cycles are baked from the palettes in walkcycle.ts, which is
// what CharacterColors.bulk exists for — see LAOCHEN_COLORS. Keeping them in this
// list still matters, because it is the single place that makes "a character the
// game can draw" a finite, checked set.
export const CHARACTER_KEYS = [
  'player',
  'npc_alin',
  'npc_xiaozhou',
  'wanderer',
  'npc_laochen',
  'npc_azhen',
  'npc_daliu',
  'npc_xiaoman',
] as const;

export type CharacterKey = (typeof CHARACTER_KEYS)[number];

// Only the painted four have a file. BootScene loads exactly what is listed
// here, and bakeWalkSheets() fills in the rest — a null means "bake it", not
// "missing". Typing this as Partial is deliberate: a new resident that forgets
// to declare a sheet must not be a load of `assets/artpack/undefined.png`.
export const CHARACTER_FILES: Partial<Record<CharacterKey, string>> = {
  player: 'char-player.png',
  npc_alin: 'char-alin.png',
  npc_xiaozhou: 'char-xiaozhou.png',
  wanderer: 'char-wanderer.png',
};

// Texture keys for the rest of the pack, so a rename has one home.
export const ART_SLOT_KEY = 'ui-slot';
export const ART_BANNER_WIN_KEY = 'art-banner-win';
export const ART_BANNER_LOSE_KEY = 'art-banner-lose';
// 第 1 章结算卡的绘制背景（400x250，owner 提供，调色板内 9 色）。
// 只有 chapter 分支用它；胜负卡沿用原来的程序化面板，不改既有观感。
export const CHAPTER1_CLEAR_BG_KEY = 'chapter1-clear-bg';
// 夜幕的冷色叠加纹理（512x512 无缝平铺，alpha 5-31）。可选合成层：
// 现有夜幕是纯 alpha 0.6 黑罩，审查里记过「有压暗、没色温」。
export const NIGHT_OVERLAY_KEY = 'night-overlay';

// The room itself. These replace the 16x16 procedural tile_wall / tile_floor,
// which repeated a flat brick 80 times across a wall and read as graph paper next
// to the art pack's props. One 1280px-wide image per band instead, so the wall has
// directional light, peeling paint, stains and pipes drawn into it.
//
// The door and window live here too. They used to be baked at 24x56 and 32x40,
// which was right when the player was a 48px silhouette and wrong the moment the
// characters became 64x96 — a door shorter than the person walking through it. The
// owner's renders are rebuilt at 44x104 and 56x76 instead.
export const ENV_WALL_KEY = 'env-wall';
export const ENV_FLOOR_KEY = 'env-floor';
export const TILE_DOOR_KEY = 'tile_door';
export const TILE_WINDOW_KEY = 'tile_window';

// The title screen's painted background — the owner's dorm-corridor render.
// It is the first thing anyone sees, so it is the one place in this project
// where a painted image outranks the procedural art: a title screen sells a
// mood, and a 1672x941 render does that better than any column of rectangles
// this codebase could generate. Gameplay stays pixel art.
export const TITLE_BG_KEY = 'title-dorm';

// ── the bunk rows ─────────────────────────────────────────────────────────
//
// A dormitory floor is not four rooms with one bed each; it is ranks of packed
// bunks with a body under every blanket. These three sprites are the furniture
// for that reading, and they come with their own alpha channel (96x64, RGBA,
// hard-edged - measured 0.0% partial alpha, so no magenta halo to clean).
//
//   bunk-sleeper  someone is in it, blanket lifted
//   bunk-empty    stripped mattress, nobody home
//   bunk-loaded   mattress with a bundle on it
//
// Only `-sleeper` is drawn by the dorm rows today. The other two are loaded
// because "the bed you already searched" and "the bed you dismantled" are the
// obvious next two states, and registering all three keeps the loader honest
// about what the art pack actually contains.
export const BUNK_SLEEPER_KEY = 'env-bunk-sleeper';
export const BUNK_EMPTY_KEY = 'env-bunk-empty';
export const BUNK_LOADED_KEY = 'env-bunk-loaded';

// ── the people on the floor ───────────────────────────────────────────────
//
// The bunk rows are the furniture. These four are the population: a hundred
// thousand people live in this tower and the bottom of it is where they still
// are, so a slum bay is a corridor you have to step over people to walk down.
//
//   sleep-side-a/b  64x32, lying on their side, blanket over the legs
//   sit-a/b         48x56, upright against the wall, knees up
//
// Two of each rather than one: a hundred bodies from a single sprite is a
// pattern, and the eye finds the repeat in under a second. Drawn origin-bottom
// on the floor line - both sheets put the figure on the bottom edge of the
// canvas, so that one origin is the whole alignment story.
export const SLEEP_A_KEY = 'env-sleep-a';
export const SLEEP_B_KEY = 'env-sleep-b';
export const SIT_A_KEY = 'env-sit-a';
export const SIT_B_KEY = 'env-sit-b';

// Under-bed debris: what a bed looks like once you have been through it.
export const UNDERBED_A_KEY = 'env-underbed-a';
export const UNDERBED_B_KEY = 'env-underbed-b';

export const ENV_FILES: Record<string, string> = {
  [ENV_WALL_KEY]: 'wall.png',
  [ENV_FLOOR_KEY]: 'floor.png',
  [TILE_DOOR_KEY]: 'tile-door.png',
  [TILE_WINDOW_KEY]: 'tile-window.png',
  [BUNK_SLEEPER_KEY]: 'dorm/bunk-sleeper.png',
  [BUNK_EMPTY_KEY]: 'dorm/bunk-empty.png',
  [BUNK_LOADED_KEY]: 'dorm/bunk-loaded.png',
  [SLEEP_A_KEY]: 'dorm/sleep-side-a.png',
  [SLEEP_B_KEY]: 'dorm/sleep-side-b.png',
  [SIT_A_KEY]: 'dorm/sit-a.png',
  [SIT_B_KEY]: 'dorm/sit-b.png',
  [UNDERBED_A_KEY]: 'dorm/underbed-a.png',
  [UNDERBED_B_KEY]: 'dorm/underbed-b.png',

  // ── the wall detail pack (restored 2026-12-02) ───────────────────────────
  //
  // These 54 files came back from integrate/sprint-01 after they were lost in
  // the deploy-line branch. Their absence was silent: buildWallDressing guards
  // every fixture with `if (!scene.textures.exists(key)) continue`, so with no
  // files on disk the wall fell back to 30 rectangles and the room measured
  // fine while looking empty.
  //
  // 18 wall bands: six tiers x three variants (a normal / b worn / c accident).
  // The variant is `floor % 3`, so two neighbouring floors never share a wall -
  // 18 files buy "every floor looks different" without 55.
  'env-wall-slum-a': 'walls/wall-slum-a.png',
  'env-wall-slum-b': 'walls/wall-slum-b.png',
  'env-wall-slum-c': 'walls/wall-slum-c.png',
  'env-wall-dorm-a': 'walls/wall-dorm-a.png',
  'env-wall-dorm-b': 'walls/wall-dorm-b.png',
  'env-wall-dorm-c': 'walls/wall-dorm-c.png',
  'env-wall-industry-a': 'walls/wall-industry-a.png',
  'env-wall-industry-b': 'walls/wall-industry-b.png',
  'env-wall-industry-c': 'walls/wall-industry-c.png',
  'env-wall-commercial-a': 'walls/wall-commercial-a.png',
  'env-wall-commercial-b': 'walls/wall-commercial-b.png',
  'env-wall-commercial-c': 'walls/wall-commercial-c.png',
  'env-wall-vip-a': 'walls/wall-vip-a.png',
  'env-wall-vip-b': 'walls/wall-vip-b.png',
  'env-wall-vip-c': 'walls/wall-vip-c.png',
  'env-wall-core-a': 'walls/wall-core-a.png',
  'env-wall-core-b': 'walls/wall-core-b.png',
  'env-wall-core-c': 'walls/wall-core-c.png',

  // Six floor bands, one per tier.
  'env-floor-slum': 'floors/floor-slum.png',
  'env-floor-dorm': 'floors/floor-dorm.png',
  'env-floor-industry': 'floors/floor-industry.png',
  'env-floor-commercial': 'floors/floor-commercial.png',
  'env-floor-vip': 'floors/floor-vip.png',
  'env-floor-core': 'floors/floor-core.png',

  // 12 real wall fixtures. These replace the drawn rectangles: a valve wheel, a
  // fusebox with its door ajar, a fire extinguisher - silhouettes carry far
  // more weight per object than 2px lines do.
  'env-fixture-vent': 'fixtures/vent.png',
  'env-fixture-junction': 'fixtures/junction.png',
  'env-fixture-notice': 'fixtures/notice.png',
  'env-fixture-valve': 'fixtures/valve.png',
  'env-fixture-bracket': 'fixtures/bracket.png',
  'env-fixture-hooks': 'fixtures/hooks.png',
  'env-fixture-extinguisher': 'fixtures/extinguisher.png',
  'env-fixture-fusebox': 'fixtures/fusebox.png',
  'env-fixture-gauge': 'fixtures/gauge.png',
  'env-fixture-cable': 'fixtures/cable.png',
  'env-fixture-hazard': 'fixtures/hazard.png',
  'env-fixture-plate': 'fixtures/plate.png',

  // Six wall stains, 64x64 with alpha, laid on at low opacity. The only art in
  // the project meant to be seen THROUGH: a water streak or a scorch mark reads
  // as the wall's history, not as an object hung on it.
  'env-stain-water': 'stains/stain-water.png',
  'env-stain-scorch': 'stains/stain-scorch.png',
  'env-stain-crack': 'stains/stain-crack.png',
  'env-stain-hole': 'stains/stain-hole.png',
  'env-stain-scratch': 'stains/stain-scratch.png',
  'env-stain-hand': 'stains/stain-hand.png',

  // Doors and windows by tier. Before this every floor shared one door and one
  // window - a single slab drawn 55 times, in a tower whose premise is that the
  // floors are not the same place.
  'env-door-slum': 'doors/door-slum.png',
  'env-door-slum-reinforced': 'doors/door-slum-reinforced.png',
  'env-door-dorm': 'doors/door-dorm.png',
  'env-door-dorm-broken': 'doors/door-dorm-broken.png',
  'env-door-commercial': 'doors/door-commercial.png',
  'env-window-slum': 'doors/window-slum.png',
  'env-window-dorm': 'doors/window-dorm.png',
  'env-window-commercial': 'doors/window-commercial.png',
  'env-window-commercial-cracked': 'doors/window-commercial-cracked.png',

  // Crates: intact / forced / broken. Three states of the same box, so a looted
  // container can show what happened to it instead of just vanishing.
  'env-crate-intact': 'crates/crate-intact.png',
  'env-crate-forced': 'crates/crate-forced.png',
  'env-crate-broken': 'crates/crate-broken.png',
};

// ── per-floor backdrops ────────────────────────────────────────────────────
//
// The five floors used to share ONE wall.png and ONE floor.png, told apart only
// by a colour wash in FLOOR_AMBIENCE. Measured on the shipped art that meant
// wall.png was 0.0% warm and floor.png 0.0% warm - every floor was the same
// grey-blue corridor with a different tint, which is exactly what it looked
// like.
//
// A first pass wired five backdrops cut from the art library, and it was the
// wrong subject: those strips painted four self-contained rooms with doors off
// an empty corridor, i.e. an apartment block. This tower is a dormitory for tens
// of thousands of people - a floor should read as ranks of bunk beds packed
// together, not four private rooms. The wiring below is kept because it is
// correct and tested; the images are withdrawn until the repaint lands.
//
// `null` means "this floor has no painted backdrop yet" and the scene falls
// back to the shared wall+floor pair. Keeping the Record keyed by the playable
// floor union means every floor is accounted for at compile time - a new floor
// either gets an image or an explicit null, it cannot be forgotten.
//
// To install a repaint: drop 1280x200 files in public/assets/env/ and replace
// the null with the filename. No other code changes.
export const FLOOR_BACKDROP_PREFIX = 'floor-backdrop';

/** Playable floors. Mirrors PLAYABLE_FLOORS_V01 in src/core/constants.ts. */
type PlayableFloor = 1 | 2 | 3 | 4 | 5;

/**
 * Floor -> backdrop file, or null when that floor has no painted backdrop.
 *
 * Images are 1280x200 (one world-width by one floor-height) so they need no
 * scaling; a stretched backdrop squashes every door in the painting.
 * tools/build-floor-backdrops.mjs produces them from 2880px source strips and
 * is kept for the repaint.
 */
export const FLOOR_BACKDROP_FILES: Record<PlayableFloor, string | null> = {
  1: null,
  2: null,
  3: null,
  4: null,
  5: null,
};

/** The floors that currently have a painted backdrop. */
export function floorsWithBackdrop(): number[] {
  return Object.entries(FLOOR_BACKDROP_FILES)
    .filter(([, file]) => file !== null)
    .map(([floor]) => Number(floor));
}

export function floorBackdropKey(floor: number): string {
  return `${FLOOR_BACKDROP_PREFIX}-${floor}`;
}

// Which file holds each furniture texture. The seven procedural drawers in
// pixelArt.ts used to own these; they are gone now, so this is the only list.
//
// Every prop is scaled to a common standing height by tools/build-artpack.mjs
// rather than used at its native 100-220px — a 228px wardrobe would run off the
// top of a wall whose usable band is ~150px, and a scene where one prop is twice
// the height of the next reads as pasted stickers.
export const FURNITURE_FILES: Record<FurnitureKey, string> = {
  furn_bed: 'furn-bed.png',
  furn_cabinet: 'furn-cabinet.png',
  furn_crate_wood: 'furn-crate_wood.png',
  furn_crate_metal: 'furn-crate_metal.png',
  furn_workbench: 'furn-workbench.png',
  furn_watertank: 'furn-watertank.png',
  furn_fusebox: 'furn-fusebox.png',
  furn_shelf: 'furn-shelf.png',
  furn_counter: 'furn-counter.png',
};
