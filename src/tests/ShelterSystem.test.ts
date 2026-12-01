import { describe, expect, it } from 'vitest';
import { addToInventory, createNewGame } from '../core/gameState';
import { ALIN_REPAIR_GATE_FLAG } from '../data/floorGates';
import { countItem } from '../systems/InventorySystem';
import { inflict } from '../systems/SicknessSystem';
import { availableShelterActions, finishNight, resolveShelterAction, shouldShelterBeAttacked } from '../systems/ShelterSystem';
import { setFlag } from '../systems/WorldFlags';

describe('ShelterSystem', () => {
  it('offers the four shelter actions on the starting floor', () => {
    const state = createNewGame(42);
    expect(availableShelterActions(state)).toEqual(['rest', 'treat', 'repair', 'care']);
  });

  it('rest succeeds once and rejects a second action', () => {
    const state = createNewGame(42);
    const first = resolveShelterAction(state, 'rest');
    expect(first.ok).toBe(true);
    expect(state.shelterPlan).toEqual({ day: 1, action: 'rest', resolved: true });
    expect(state.player.stress).toBe(14);

    const second = resolveShelterAction(state, 'care');
    expect(second.ok).toBe(false);
    expect(second.reason).toContain('已经安排');
  });

  it('treatment fails without a medkit and does not remove anything', () => {
    const state = createNewGame(42);
    inflict(state, 'wound', 50, 360);
    const result = resolveShelterAction(state, 'treat');
    expect(result.ok).toBe(false);
    expect(state.player.inventory.slots).toHaveLength(3);
    expect(state.player.ailments?.map((a) => a.id)).toEqual(['wound']);
    expect(state.shelterPlan).toBeUndefined();
  });

  it('treatment consumes one medkit and clears a wound atomically', () => {
    const state = createNewGame(42);
    addToInventory(state.player.inventory, 'medkit', 1);
    inflict(state, 'wound', 50, 360);
    const result = resolveShelterAction(state, 'treat');
    expect(result.ok).toBe(true);
    expect(state.player.ailments).toEqual([]);
    expect(state.player.inventory.slots.some((slot) => slot.itemId === 'medkit')).toBe(false);
  });

  it('care consumes food and repair uses the existing reinforced-door recipe', () => {
    const state = createNewGame(42);
    addToInventory(state.player.inventory, 'ration_pack', 1);
    expect(resolveShelterAction(state, 'care').ok).toBe(true);

    const repairState = createNewGame(42);
    addToInventory(repairState.player.inventory, 'wood', 2);
    addToInventory(repairState.player.inventory, 'tape', 1);
    setFlag(repairState, ALIN_REPAIR_GATE_FLAG);
    expect(resolveShelterAction(repairState, 'repair').ok).toBe(true);
    expect(repairState.player.homeUpgrades).toContain('reinforced_door');
  });

  it('does not let shelter repair consume the closed gate reserve', () => {
    const state = createNewGame(43);
    addToInventory(state.player.inventory, 'wood', 2);
    addToInventory(state.player.inventory, 'tape', 1);

    const result = resolveShelterAction(state, 'repair');

    expect(result.ok).toBe(false);
    expect(result.reason).toContain('预留给阿林维修通道');
    expect(countItem(state.player.inventory, 'wood')).toBe(2);
    expect(countItem(state.player.inventory, 'tape')).toBe(1);
    expect(state.player.homeUpgrades).not.toContain('reinforced_door');
    expect(state.shelterPlan).toBeUndefined();
  });

  it('requires a resolved shelter action before sleep and advances to next day', () => {
    const state = createNewGame(42);
    state.gameMinuteOfDay = 1200;
    expect(finishNight(state).ok).toBe(false);
    resolveShelterAction(state, 'rest');
    const result = finishNight(state);
    expect(result.ok).toBe(true);
    expect(state.day).toBe(2);
    expect(state.gameMinuteOfDay).toBe(360);
    expect(state.shelterPlan).toBeUndefined();
    expect(state.diary?.some((event) => event.kind === 'shelter_rested')).toBe(true);
  });

  it('rest clears sleep-cured ailments during the night settlement', () => {
    const state = createNewGame(42);
    state.gameMinuteOfDay = 1200;
    inflict(state, 'cold', 40, 360);
    resolveShelterAction(state, 'rest');
    const result = finishNight(state);
    expect(result.healedAilments).toEqual(['cold']);
    expect(state.player.ailments).toEqual([]);
  });

  it('replays a shelter attack for the same seed and repair blocks it', () => {
    expect(shouldShelterBeAttacked(1, 1, 'rest')).toBe(true);
    expect(shouldShelterBeAttacked(1, 1, 'rest')).toBe(true);
    expect(shouldShelterBeAttacked(1, 1, 'repair')).toBe(false);

    const attacked = createNewGame(1);
    attacked.gameMinuteOfDay = 1200;
    resolveShelterAction(attacked, 'rest');
    const attackResult = finishNight(attacked);
    expect(attackResult.attacked).toBe(true);
    expect(attackResult.attackDamage).toBe(12);
    expect(attacked.player.hp).toBe(88);
    expect(attacked.diary?.some((event) => event.kind === 'shelter_attacked')).toBe(true);

    const repaired = createNewGame(1);
    repaired.gameMinuteOfDay = 1200;
    repaired.player.inventory.slots.push({ itemId: 'wood', quantity: 2 }, { itemId: 'tape', quantity: 1 });
    resolveShelterAction(repaired, 'repair');
    const repairResult = finishNight(repaired);
    expect(repairResult.attacked).toBe(false);
    expect(repaired.player.hp).toBe(100);
  });
});
