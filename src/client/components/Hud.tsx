type HudProps = {
  coins: number;
  reputation: number;
  customerIndex: number;
  totalCustomers: number;
  complete?: boolean;
};

export const Hud = ({
  coins,
  reputation,
  customerIndex,
  totalCustomers,
  complete = false,
}: HudProps) => (
  <div className="px-hud">
    <div className="px-progress" aria-label={`Customer ${customerIndex + 1} of ${totalCustomers}`}>
      {Array.from({ length: totalCustomers }, (_, i) => {
        const done = complete || i < customerIndex;
        const current = !complete && i === customerIndex;
        return (
          <span
            key={i}
            className={`px-cup${done ? ' done' : ''}${current ? ' current' : ''}`}
            aria-hidden="true"
          />
        );
      })}
    </div>
    <div className="px-stats">
      <span className="px-stat">
        <i className="px-icon coin" aria-hidden="true" />
        {coins}
      </span>
      <span className="px-stat">
        <i className="px-icon star" aria-hidden="true" />
        {reputation}
      </span>
    </div>
  </div>
);
