import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Inventory } from '../../typings';
import WeightBar from '../utils/WeightBar';
import WeightIcon from '../utils/icons/WeightIcon';
import SlingIcon from '../utils/icons/SlingIcon';
import InventorySlot from './InventorySlot';
import { getSling, getTotalWeight } from '../../helpers';
import { useAppSelector } from '../../store';
import { useIntersection } from '../../hooks/useIntersection';
import { Locale } from '../../store/locale';

const PAGE_SIZE = 30;

const InventoryGrid: React.FC<{ inventory: Inventory }> = ({ inventory }) => {
  const weight = useMemo(
    () => (inventory.maxWeight !== undefined ? Math.floor(getTotalWeight(inventory.items) * 1000) / 1000 : 0),
    [inventory.maxWeight, inventory.items]
  );
  const [page, setPage] = useState(0);
  const containerRef = useRef(null);
  const { ref, entry } = useIntersection({ threshold: 0.5 });
  const sling = getSling(inventory);
  const isBusy = useAppSelector((state) => state.inventory.isBusy);

  useEffect(() => {
    if (entry && entry.isIntersecting) {
      setPage((prev) => ++prev);
    }
  }, [entry]);
  return (
    <>
      <div className="inventory-grid-wrapper" style={{ pointerEvents: isBusy ? 'none' : 'auto' }}>
        <div className="inventory-grid-header-wrapper">
          <p className="inventory-grid-title">{inventory.label}</p>
          {inventory.maxWeight ? (
            <div className="inventory-weight-chip">
              <WeightIcon />
              <p>
                {weight / 1000}
                <span>/{inventory.maxWeight / 1000}kg</span>
              </p>
              <WeightBar percent={(weight / inventory.maxWeight) * 100} />
            </div>
          ) : null}
        </div>
        <div className={`inventory-grid-container${sling ? ' has-sling' : ''}`} ref={containerRef}>
          <>
            {inventory.items.slice(0, Math.min((page + 1) * PAGE_SIZE, inventory.slots)).map((item, index) => (
              <InventorySlot
                key={`${inventory.type}-${inventory.id}-${item.slot}`}
                item={item}
                ref={index === (page + 1) * PAGE_SIZE - 1 ? ref : null}
                inventoryType={inventory.type}
                inventoryGroups={inventory.groups}
                inventoryId={inventory.id}
              />
            ))}
          </>
        </div>
        {sling && (
          <div className="inventory-sling">
            <div className="inventory-sling-label">
              <SlingIcon />
              <p>{Locale.ui_sling || 'Sling'}</p>
            </div>
            <InventorySlot
              item={sling}
              inventoryType={inventory.type}
              inventoryGroups={inventory.groups}
              inventoryId={inventory.id}
            />
          </div>
        )}
      </div>
    </>
  );
};

export default InventoryGrid;
