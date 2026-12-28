import { store } from '../store';
import { afterMovesWithItem } from './moveQueue';
import { Slot } from '../typings';
import { fetchNui } from '../utils/fetchNui';

export const onGive = (item: Slot) => {
  const {
    inventory: { itemAmount },
  } = store.getState();
  afterMovesWithItem(item, () => fetchNui('giveItem', { slot: item.slot, count: itemAmount }));
};
