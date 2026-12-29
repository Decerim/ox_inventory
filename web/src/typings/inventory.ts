import { Slot } from './slot';

export enum InventoryType {
  PLAYER = 'player',
  SHOP = 'shop',
  CONTAINER = 'container',
  CRAFTING = 'crafting',
  DROP = 'drop',
  NEWDROP = 'newdrop',
}

export type Inventory = {
  id: string;
  type: string;
  slots: number;
  /** A player's slot for a long gun. It isn't part of the grid, and is kept after the last item in `items`. */
  slingSlot?: number;
  items: Slot[];
  maxWeight?: number;
  label?: string;
  groups?: Record<string, number>;
};
