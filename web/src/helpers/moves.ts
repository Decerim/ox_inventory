import { CaseReducer, createNextState, current, original, PayloadAction } from '@reduxjs/toolkit';
import { canStack, getSlot, getSlotIndex, isSlotWithItem, itemDurability } from '.';
import { Items } from '../store/items';
import { Inventory, InventorySide, PendingMove, Slot, SlotRef, State } from '../typings';

type Inventories = Record<InventorySide, Inventory>;

const touches = (move: PendingMove, ref: SlotRef) =>
  [move.from, move.to].some(({ side, slot }) => side === ref.side && slot === ref.slot);

/** Returns the content of both slots after a move, or null if the slots no longer hold what the player moved. */
const resolveMove = (inventories: Inventories, { from, to, count }: PendingMove): { from: Slot; to: Slot } | null => {
  const source = getSlot(inventories[from.side], from.slot);
  const target = getSlot(inventories[to.side], to.slot);

  if (!source || !target || !isSlotWithItem(source)) return null;
  if (source.name !== from.name || target.name !== to.name) return null;

  const curTime = Math.floor(Date.now() / 1000);
  const hasTarget = isSlotWithItem(target, true);

  if (hasTarget && !(Items[source.name]?.stack && canStack(source, target))) {
    return {
      from: { ...target, slot: from.slot, durability: itemDurability(target.metadata, curTime) },
      to: { ...source, slot: to.slot, durability: itemDurability(source.metadata, curTime) },
    };
  }

  const moved = Math.min(count, source.count);
  const remaining = source.count - moved;
  const pieceWeight = source.weight / source.count;

  return {
    from: remaining > 0 ? { ...source, count: remaining, weight: pieceWeight * remaining } : { slot: from.slot },
    to: hasTarget
      ? { ...target, count: target.count + moved, weight: pieceWeight * (target.count + moved) }
      : {
          ...source,
          slot: to.slot,
          count: moved,
          weight: pieceWeight * moved,
          durability: itemDurability(source.metadata, curTime),
        },
  };
};

const setSlot = (inventory: Inventory, slot: Slot) => {
  inventory.items[getSlotIndex(inventory, slot.slot)] = slot;
};

export const writeResult = (inventories: Inventories, move: PendingMove, result: PendingMove['result']) => {
  if (result?.from) setSlot(inventories[move.from.side], result.from);
  if (result?.to) setSlot(inventories[move.to.side], result.to);
};

/** Marks a move as sent, storing its expected outcome. Returns false if it can no longer be made. */
export const sendMove = (state: State, move: PendingMove) => {
  const result = resolveMove(current(state.confirmed), move);

  if (!result) return false;

  move.result = result;
  return true;
};

/** Removes a move, along with any later unsent move which relied on its outcome. */
export const discardMove = (state: State, id: number) => {
  const index = state.pendingMoves.findIndex((move) => move.id === id);

  if (index === -1) return;

  const discarded = [state.pendingMoves[index]];

  state.pendingMoves = state.pendingMoves.filter((move, i) => {
    if (i <= index) return i !== index;
    if (!discarded.some((other) => touches(other, move.from) || touches(other, move.to))) return true;

    discarded.push(move);
    return false;
  });
};

/** The server sent new content for a slot, so it takes priority over what a sent move predicted. */
export const settleSlot = (state: State, ref: SlotRef) => {
  state.pendingMoves.forEach((move) => {
    if (!move.result) return;
    if (move.from.side === ref.side && move.from.slot === ref.slot) delete move.result.from;
    if (move.to.side === ref.side && move.to.slot === ref.slot) delete move.result.to;
  });
};

/** Rebuilds the displayed inventories from the confirmed state and the pending moves. */
const applyPendingMoves = (state: State): State => {
  const { confirmed, pendingMoves } = state;

  // Only the arrays are copied; untouched slots keep their identity so they don't re-render.
  const inventories: Inventories = {
    leftInventory: { ...confirmed.leftInventory, items: [...confirmed.leftInventory.items] },
    rightInventory: { ...confirmed.rightInventory, items: [...confirmed.rightInventory.items] },
  };

  pendingMoves.forEach((move) => {
    writeResult(inventories, move, move.result || resolveMove(inventories, move) || undefined);
  });

  return { ...state, ...inventories };
};

/** Wraps a reducer which changes the confirmed state or the pending moves, to update what is displayed. */
export const withPendingMoves =
  <T>(reducer: (state: State, action: PayloadAction<T>) => void): CaseReducer<State, PayloadAction<T>> =>
  (state, action) =>
    applyPendingMoves(
      createNextState(original(state) as State, (draft) => {
        reducer(draft, action);
      })
    );
