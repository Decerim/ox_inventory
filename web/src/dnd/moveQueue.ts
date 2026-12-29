import { store } from '../store';
import { confirmMove, queueMove, rejectMove, sendMove, setContainerWeight } from '../store/inventory';
import { getSlot } from '../helpers';
import { InventoryType, SlotRef } from '../typings';
import { fetchNui } from '../utils/fetchNui';

/** How long to wait for a new drop to open before making the next move. */
const NEW_DROP_TIMEOUT = 1000;

let nextId = 0;
let isSending = false;
let isClosing = false;
let idleCallbacks: (() => void)[] = [];

const getState = () => store.getState().inventory;

const waitForNewDrop = (previousId: string) =>
  new Promise<void>((resolve) => {
    const finish = () => {
      clearTimeout(timeout);
      unsubscribe();
      resolve();
    };
    const timeout = setTimeout(finish, NEW_DROP_TIMEOUT);
    const unsubscribe = store.subscribe(() => {
      if (getState().confirmed.rightInventory.id !== previousId || isClosing) finish();
    });
  });

const sendNextMove = async (id: number) => {
  store.dispatch(sendMove(id));

  const { pendingMoves, confirmed } = getState();
  const move = pendingMoves.find((move) => move.id === id);

  // The slots changed since the player made this move
  if (!move) return;

  const toInventory = confirmed[move.to.side];

  try {
    // Inventory types are read now, as a new drop may have opened since the move was made
    const response = await fetchNui<boolean | number>('swapItems', {
      fromSlot: move.from.slot,
      fromType: confirmed[move.from.side].type,
      toSlot: move.to.slot,
      toType: toInventory.type,
      count: move.count,
    });

    if (response === false) {
      store.dispatch(rejectMove(id));
      return;
    }

    store.dispatch(confirmMove(id));

    if (typeof response === 'number') store.dispatch(setContainerWeight(response));
  } catch (error) {
    store.dispatch(rejectMove(id));
    return;
  }

  // Moving items before the new drop has opened would create another one, but it won't open once closed
  if (
    !isClosing &&
    toInventory.type === InventoryType.NEWDROP &&
    getState().confirmed.rightInventory.id === toInventory.id
  )
    await waitForNewDrop(toInventory.id);
};

const sendMoves = async () => {
  if (isSending) return;

  isSending = true;

  try {
    while (getState().pendingMoves.length > 0) await sendNextMove(getState().pendingMoves[0].id);
  } finally {
    isSending = false;
  }

  const callbacks = idleCallbacks;
  idleCallbacks = [];
  callbacks.forEach((callback) => callback());
};

/** Shows a move immediately, then sends it to the server once any earlier moves are done. */
export const moveItem = (from: SlotRef, to: SlotRef, count: number) => {
  isClosing = false;
  store.dispatch(queueMove({ id: ++nextId, from, to, count }));
  sendMoves();
};

/** Runs a callback once the server has handled every move, or immediately if there are none. */
export const afterMoves = (callback: () => void) => {
  isSending ? idleCallbacks.push(callback) : callback();
};

/** Runs a callback once the remaining moves are done, without waiting for new drops to open. */
export const finishMoves = (callback: () => void) => {
  isClosing = true;
  afterMoves(callback);
};

/** Same as afterMoves, but skipped if the player's slot turns out to not hold the item. */
export const afterMovesWithItem = (item: { slot: number; name?: string }, callback: () => void) =>
  afterMoves(() => {
    if (getSlot(getState().leftInventory, item.slot)?.name === item.name) callback();
  });
