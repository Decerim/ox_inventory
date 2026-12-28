import React from 'react';

const getColor = (percent: number, durability?: boolean) => {
  if (durability) return percent > 50 ? 'var(--success)' : percent > 20 ? 'var(--warning)' : 'var(--error)';

  return percent < 75 ? 'var(--accent)' : percent < 95 ? 'var(--warning)' : 'var(--error)';
};

const WeightBar: React.FC<{ percent: number; durability?: boolean }> = ({ percent, durability }) => {
  return (
    <div className={durability ? 'durability-bar' : 'weight-bar'}>
      <div
        style={{
          visibility: percent > 0 ? 'visible' : 'hidden',
          height: '100%',
          borderRadius: 'inherit',
          width: `${Math.min(percent, 100)}%`,
          backgroundColor: getColor(percent, durability),
          transition: `background ${0.3}s ease, width ${0.3}s ease`,
        }}
      ></div>
    </div>
  );
};
export default WeightBar;
