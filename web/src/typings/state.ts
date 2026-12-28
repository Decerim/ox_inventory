import { Inventory } from './inventory';
import { Slot } from './slot';

export type InventorySide = 'leftInventory' | 'rightInventory';

export type SlotRef = {
  side: InventorySide;
  slot: number;
  /** Item the slot held when the move was made; the move is dropped if this no longer matches. */
  name?: string;
};

export type PendingMove = {
  id: number;
  from: SlotRef;
  to: SlotRef;
  count: number;
  /** Set once sent to the server: the expected content of each slot the server has not updated yet. */
  result?: { from?: Slot; to?: Slot };
};

export type State = {
  /** What is displayed: `confirmed` with every pending move applied on top. */
  leftInventory: Inventory;
  rightInventory: Inventory;
  /** Last state known to the server. */
  confirmed: Record<InventorySide, Inventory>;
  pendingMoves: PendingMove[];
  itemAmount: number;
  shiftPressed: boolean;
  isBusy: boolean;
  additionalMetadata: Array<{ metadata: string; value: string }>;
};
