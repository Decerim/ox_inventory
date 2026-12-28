import { createSlice, isFulfilled, isPending, isRejected, PayloadAction } from '@reduxjs/toolkit';
import type { RootState } from '.';
import {
  confirmMoveReducer,
  queueMoveReducer,
  refreshSlotsReducer,
  rejectMoveReducer,
  sendMoveReducer,
  setupInventoryReducer,
} from '../reducers';
import { withPendingMoves } from '../helpers/moves';
import { Inventory, State } from '../typings';

const emptyInventory: Inventory = {
  id: '',
  type: '',
  slots: 0,
  maxWeight: 0,
  items: [],
};

const initialState: State = {
  leftInventory: emptyInventory,
  rightInventory: emptyInventory,
  confirmed: {
    leftInventory: emptyInventory,
    rightInventory: emptyInventory,
  },
  pendingMoves: [],
  additionalMetadata: new Array(),
  itemAmount: 0,
  shiftPressed: false,
  isBusy: false,
};

export const inventorySlice = createSlice({
  name: 'inventory',
  initialState,
  reducers: {
    setupInventory: setupInventoryReducer,
    refreshSlots: refreshSlotsReducer,
    queueMove: queueMoveReducer,
    sendMove: sendMoveReducer,
    confirmMove: confirmMoveReducer,
    rejectMove: rejectMoveReducer,
    setAdditionalMetadata: (state, action: PayloadAction<Array<{ metadata: string; value: string }>>) => {
      const metadata = [];

      for (let i = 0; i < action.payload.length; i++) {
        const entry = action.payload[i];
        if (!state.additionalMetadata.find((el) => el.value === entry.value)) metadata.push(entry);
      }

      state.additionalMetadata = [...state.additionalMetadata, ...metadata];
    },
    setItemAmount: (state, action: PayloadAction<number>) => {
      state.itemAmount = action.payload;
    },
    setShiftPressed: (state, action: PayloadAction<boolean>) => {
      state.shiftPressed = action.payload;
    },
    setContainerWeight: withPendingMoves<number>(({ confirmed }, action) => {
      const container = confirmed.leftInventory.items.find(
        (item) => item.metadata?.container === confirmed.rightInventory.id
      );

      if (!container) return;

      container.weight = action.payload;
    }),
  },
  extraReducers: (builder) => {
    // Buying and crafting wait for the server; moving items goes through the move queue instead.
    builder.addMatcher(isPending, (state) => {
      state.isBusy = true;
    });
    builder.addMatcher(isFulfilled, (state) => {
      state.isBusy = false;
    });
    builder.addMatcher(isRejected, (state) => {
      state.isBusy = false;
    });
  },
});

export const {
  setAdditionalMetadata,
  setItemAmount,
  setShiftPressed,
  setupInventory,
  refreshSlots,
  queueMove,
  sendMove,
  confirmMove,
  rejectMove,
  setContainerWeight,
} = inventorySlice.actions;
export const selectLeftInventory = (state: RootState) => state.inventory.leftInventory;
export const selectRightInventory = (state: RootState) => state.inventory.rightInventory;
export const selectItemAmount = (state: RootState) => state.inventory.itemAmount;
export const selectIsBusy = (state: RootState) => state.inventory.isBusy;

export default inventorySlice.reducer;
