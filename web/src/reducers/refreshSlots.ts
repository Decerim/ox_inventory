import { getSlotIndex, itemDurability } from '../helpers';
import { settleSlot, withPendingMoves } from '../helpers/moves';
import { Items } from '../store/items';
import { InventorySide, InventoryType, Slot, State } from '../typings';
import { buildInventory } from './setupInventory';

export type ItemsPayload = { item: Slot; inventory?: string | number };

interface Payload {
  items?: ItemsPayload | ItemsPayload[];
  itemCount?: Record<string, number>;
  weightData?: { inventoryId: string; maxWeight: number };
  slotsData?: { inventoryId: string; slots: number };
}

const getSideById = ({ confirmed }: State, id: string): InventorySide | null =>
  id === confirmed.leftInventory.id ? 'leftInventory' : id === confirmed.rightInventory.id ? 'rightInventory' : null;

export const refreshSlotsReducer = withPendingMoves<Payload>((state, action) => {
  const { items, itemCount, weightData, slotsData } = action.payload;
  const { confirmed } = state;

  if (items) {
    const curTime = Math.floor(Date.now() / 1000);

    Object.values(Array.isArray(items) ? items : [items])
      .filter((data) => !!data)
      .forEach(({ item, inventory }) => {
        // The player's slots are sent as "player", or with their id when the server rejects a move.
        const side =
          !inventory || inventory === InventoryType.PLAYER || inventory === confirmed.leftInventory.id
            ? 'leftInventory'
            : 'rightInventory';

        confirmed[side].items[getSlotIndex(confirmed[side], item.slot)] = {
          ...item,
          durability: itemDurability(item.metadata, curTime),
        } as Slot;
        settleSlot(state, { side, slot: item.slot });
      });
  }

  if (itemCount) {
    Object.entries(itemCount).forEach(([name, count]) => {
      const item = Items[name];

      if (item) item.count += count;
      else console.log(`Item data for ${name} is undefined`);
    });
  }

  // Refresh maxWeight when SetMaxWeight is ran while an inventory is open
  if (weightData) {
    const side = getSideById(state, weightData.inventoryId);

    if (side) confirmed[side].maxWeight = weightData.maxWeight;
  }

  if (slotsData) {
    const side = getSideById(state, slotsData.inventoryId);

    if (side) confirmed[side] = buildInventory({ ...confirmed[side], slots: slotsData.slots });
  }
});
