//import toast from "react-hot-toast";
import { fetchNui } from '../utils/fetchNui';
import { afterMovesWithItem } from './moveQueue';
import { Slot } from '../typings';

export const onUse = (item: Slot) => {
  //toast.success(`Use ${item.name}`);
  afterMovesWithItem(item, () => fetchNui('useItem', item.slot));
};
