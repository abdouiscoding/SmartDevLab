import { useMemo, useState } from 'react';
import { LayoutGrid, List, Search } from 'lucide-react';
import NodeCard from '../components/NodeCard';
import ReserveModal from '../components/ReserveModal';
import Segmented from '../components/Segmented';
import Toggle from '../components/Toggle';
import { ErrorNote, Loading } from '../components/PageState';
import { api } from '../api';
import { usePreferences } from '../context/PreferencesContext';
import { TYPE_LABEL } from '../config';
import { useApi } from '../lib/useApi';
import { usePageTitle } from '../lib/usePageTitle';
import type { Equipment as EquipmentItem, EquipmentStatus, EquipmentType } from '../types';

type TypeFilter = 'all' | EquipmentType;
type SortKey = 'recommended' | 'power' | 'name';

const TYPES: { value: TypeFilter; label: string }[] = [
  { value: 'all', label: 'All' },
  { value: 'GPU_NODE', label: 'GPU nodes' },
  { value: 'IOT_CLUSTER', label: 'IoT clusters' },
  { value: 'VR_HEADSET', label: 'VR headsets' },
  { value: 'IOT_KIT', label: 'IoT kits' },
];

const SORTS: { value: SortKey; label: string }[] = [
  { value: 'recommended', label: 'Recommended' },
  { value: 'power', label: 'Most powerful' },
  { value: 'name', label: 'Name' },
];

const STATUS_RANK: Record<EquipmentStatus, number> = { AVAILABLE: 0, IN_USE: 1, MAINTENANCE: 2 };

export default function Equipment() {
  usePageTitle('Equipment');
  const { data, error, loading, reload } = useApi(api.equipment.list, [], { intervalMs: 30_000 });
  const { prefs, setPref } = usePreferences();

  const [query, setQuery] = useState('');
  const [type, setType] = useState<TypeFilter>('all');
  const [availableOnly, setAvailableOnly] = useState(false);
  const [sort, setSort] = useState<SortKey>('recommended');
  const [selected, setSelected] = useState<EquipmentItem | null>(null);

  const nodes = useMemo(() => data ?? [], [data]);

  const visible = useMemo(() => {
    const q = query.trim().toLowerCase();
    const list = nodes.filter((node) => {
      if (type !== 'all' && node.type !== type) return false;
      if (availableOnly && node.status !== 'AVAILABLE') return false;
      if (!q) return true;
      return [node.name, node.cpu ?? '', node.gpu ?? '', TYPE_LABEL[node.type]].some((text) => text.toLowerCase().includes(q));
    });

    switch (sort) {
      case 'power':
        return list.sort((a, b) => b.tier - a.tier || a.name.localeCompare(b.name));
      case 'name':
        return list.sort((a, b) => a.name.localeCompare(b.name));
      default:
        return list.sort((a, b) => STATUS_RANK[a.status] - STATUS_RANK[b.status] || a.name.localeCompare(b.name));
    }
  }, [nodes, query, type, availableOnly, sort]);

  const hasFilters = query !== '' || type !== 'all' || availableOnly;

  function clearFilters() {
    setQuery('');
    setType('all');
    setAvailableOnly(false);
  }

  return (
    <>
      <header className="page-head">
        <div>
          <h1>Equipment</h1>
          <p>GPU nodes and IoT clusters run your environment for you. VR headsets and IoT kits are collected from a smart locker.</p>
        </div>
      </header>

      <div className="toolbar">
        <div className="input-wrap">
          <Search size={17} className="input-icon" aria-hidden="true" />
          <input
            type="search"
            className="input input--icon"
            placeholder="Search by name, processor or graphics card"
            aria-label="Search equipment"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
          />
        </div>

        <div className="toolbar-end">
          <select className="select select--auto" aria-label="Sort equipment" value={sort} onChange={(e) => setSort(e.target.value as SortKey)}>
            {SORTS.map((option) => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </select>

          <Segmented
            label="Layout"
            iconOnly
            value={prefs.equipmentView}
            onChange={(view) => setPref('equipmentView', view)}
            options={[
              { value: 'grid', label: 'Grid view', icon: <LayoutGrid size={16} /> },
              { value: 'list', label: 'List view', icon: <List size={16} /> },
            ]}
          />
        </div>
      </div>

      <div className="filters">
        <div className="chips" role="group" aria-label="Filter by type">
          {TYPES.map((option) => (
            <button
              key={option.value}
              type="button"
              className={`chip${type === option.value ? ' is-active' : ''}`}
              aria-pressed={type === option.value}
              onClick={() => setType(option.value)}
            >
              {option.label}
            </button>
          ))}
        </div>

        <div className="toggle-field">
          <span>Available only</span>
          <Toggle label="Available only" checked={availableOnly} onChange={setAvailableOnly} />
        </div>
      </div>

      {error && <ErrorNote message={error} onRetry={reload} />}
      {loading && !data && <Loading />}

      {data &&
        (visible.length > 0 ? (
          <>
            <p className="result-count">
              {visible.length} of {nodes.length} items
            </p>
            <div className={prefs.equipmentView === 'list' ? 'node-list' : 'node-grid'}>
              {visible.map((node) => (
                <NodeCard key={node.id} node={node} view={prefs.equipmentView} onReserve={setSelected} />
              ))}
            </div>
          </>
        ) : (
          <div className="card">
            <div className="empty">
              <h3>No equipment matches your filters</h3>
              <p>Try a different search or remove a filter.</p>
              {hasFilters && (
                <button type="button" className="btn btn-secondary btn-sm" onClick={clearFilters}>
                  Clear filters
                </button>
              )}
            </div>
          </div>
        ))}

      {selected && <ReserveModal node={selected} onClose={() => setSelected(null)} onDone={reload} />}
    </>
  );
}
