import { current } from '@reduxjs/toolkit';
import { isEqual } from 'lodash-es';
import { getItemData, itemDurability } from '../helpers';
import { discardMove, settleSlot, withPendingMoves } from '../helpers/moves';
import { Items } from '../store/items';
import { Inventory, InventoryType, Slot } from '../typings';

/** Fills in empty slots, keeping the identity of unchanged slots so they don't re-render. */
export const buildInventory = (inventory: Inventory, previous?: Inventory): Inventory => {
  const curTime = Math.floor(Date.now() / 1000);
  const slots = new Map<number, Slot>();

  Object.values(inventory.items).forEach((item) => {
    if (item && !slots.has(item.slot)) slots.set(item.slot, item);
  });

  // Shop and crafting slots also depend on the player's groups and items, so they always need to update.
  const reusable =
    previous?.id === inventory.id &&
    previous?.type === inventory.type &&
    inventory.type !== InventoryType.SHOP &&
    inventory.type !== InventoryType.CRAFTING
      ? previous?.items
      : undefined;

  return {
    ...inventory,
    items: Array.from(Array(inventory.slots + (inventory.slingSlot === undefined ? 0 : 1)), (_, index) => {
      const slot = index < inventory.slots ? index + 1 : (inventory.slingSlot as number);
      let item: Slot = slots.get(slot) || { slot };

      if (item.name) {
        if (typeof Items[item.name] === 'undefined') getItemData(item.name);

        item = { ...item, durability: itemDurability(item.metadata, curTime) } as Slot;
      }

      const existing = reusable?.[index];

      return existing && isEqual(existing, item) ? existing : item;
    }),
  };
};

export const setupInventoryReducer = withPendingMoves<{
  leftInventory?: Inventory;
  rightInventory?: Inventory;
  /** Shown while waiting for the server to open the inventory; can't be interacted with yet. */
  preview?: boolean;
}>((state, action) => {
  const { leftInventory, rightInventory, preview } = action.payload;
  const previous = current(state.confirmed);

  if (leftInventory) state.confirmed.leftInventory = buildInventory(leftInventory, previous.leftInventory);

  if (rightInventory) {
    state.confirmed.rightInventory = buildInventory(rightInventory, previous.rightInventory);

    const openedNewDrop =
      previous.rightInventory.type === InventoryType.NEWDROP && rightInventory.type === InventoryType.DROP;

    // Moves involving an inventory that is no longer open can't be made anymore.
    if (previous.rightInventory.id !== rightInventory.id && !openedNewDrop) {
      current(state.pendingMoves).forEach((move) => {
        const refs = [move.from, move.to].filter(({ side }) => side === 'rightInventory');

        if (!refs.length) return;

        move.result ? refs.forEach((ref) => settleSlot(state, ref)) : discardMove(state, move.id);
      });
    }
  }

  state.shiftPressed = false;
  state.isBusy = !!preview;
});
