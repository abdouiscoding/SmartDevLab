import type { PowerTier } from '../types';
import { TIER_LABEL } from '../config';

/** Signal-style bars that show how powerful a node is (1 to 4). */
export default function PowerMeter({ tier }: { tier: PowerTier }) {
  return (
    <div className="power" role="img" aria-label={`Power level: ${TIER_LABEL[tier]}, ${tier} of 4`}>
      <span className="power-bars" aria-hidden="true">
        {[1, 2, 3, 4].map((step) => (
          <span key={step} className={step <= tier ? 'is-on' : undefined} style={{ height: 6 + step * 3 }} />
        ))}
      </span>
      <span className="power-label">{TIER_LABEL[tier]}</span>
    </div>
  );
}
