import { discardMove, sendMove, withPendingMoves, writeResult } from '../helpers/moves';
import { PendingMove } from '../typings';

export const queueMoveReducer = withPendingMoves<PendingMove>((state, action) => {
  state.pendingMoves.push(action.payload);
});

export const sendMoveReducer = withPendingMoves<number>((state, action) => {
  const move = state.pendingMoves.find((move) => move.id === action.payload);

  if (move && !sendMove(state, move)) discardMove(state, move.id);
});

export const confirmMoveReducer = withPendingMoves<number>((state, action) => {
  const index = state.pendingMoves.findIndex((move) => move.id === action.payload);

  if (index === -1) return;

  const [move] = state.pendingMoves.splice(index, 1);

  writeResult(state.confirmed, move, move.result);
});

export const rejectMoveReducer = withPendingMoves<number>((state, action) => {
  discardMove(state, action.payload);
});
