export default function ProfileTabs({ tabs, active, onSelect }) {
  return (
    <div className="ph-tabs" role="tablist" aria-label="Profile sections">
      {tabs.map((tab) => (
        <button
          key={tab.id}
          type="button"
          role="tab"
          aria-selected={active === tab.id}
          onClick={() => onSelect(tab.id)}
        >
          {tab.label}
          {tab.count !== undefined && tab.count !== null && <span>{tab.count}</span>}
        </button>
      ))}
    </div>
  );
}
