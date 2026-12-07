import { Cpu, HardDrive, Lock, MapPin, MemoryStick, QrCode, Timer, Zap } from 'lucide-react';
import type { Equipment } from '../types';
import type { EquipmentView } from '../context/PreferencesContext';
import { MAX_HOURS, TYPE_LABEL } from '../config';
import PowerMeter from './PowerMeter';
import StatusBadge from './StatusBadge';

interface NodeCardProps {
  node: Equipment;
  view?: EquipmentView;
  onReserve: (node: Equipment) => void;
}

function loadTone(load: number): 'low' | 'mid' | 'high' {
  if (load >= 90) return 'high';
  if (load >= 70) return 'mid';
  return 'low';
}

export default function NodeCard({ node, view = 'grid', onReserve }: NodeCardProps) {
  const offline = node.status === 'MAINTENANCE';
  const load = node.currentLoad ?? 0;

  return (
    <article className={`node-card${view === 'list' ? ' node-card--list' : ''}`}>
      <div className="node-head">
        <div>
          <h3 className="node-name">{node.name}</h3>
          <p className="node-category">{TYPE_LABEL[node.type]}</p>
          <PowerMeter tier={node.tier} />
          {node.description && <p className="node-desc">{node.description}</p>}
        </div>
        <StatusBadge status={node.status} />
      </div>

      {node.computing ? (
        <dl className="node-specs">
          <div>
            <dt>
              <Cpu size={14} /> Processor
            </dt>
            <dd title={node.cpu ?? undefined}>{node.cores} cores</dd>
          </div>
          <div>
            <dt>
              <MemoryStick size={14} /> Memory
            </dt>
            <dd>{node.ramGb} GB</dd>
          </div>
          <div>
            <dt>
              <Zap size={14} /> Graphics
            </dt>
            <dd>{node.gpu ?? 'None'}</dd>
          </div>
          <div>
            <dt>
              <HardDrive size={14} /> Storage
            </dt>
            <dd>{node.storage ?? '-'}</dd>
          </div>
        </dl>
      ) : (
        <dl className="node-specs">
          <div>
            <dt>
              <Lock size={14} /> Smart locker
            </dt>
            <dd>Locker {node.lockerId}</dd>
          </div>
          <div>
            <dt>
              <QrCode size={14} /> Pick-up
            </dt>
            <dd>QR code</dd>
          </div>
          <div>
            <dt>
              <Timer size={14} /> Longest loan
            </dt>
            <dd>{MAX_HOURS.loan} h</dd>
          </div>
          <div>
            <dt>
              <MapPin size={14} /> Location
            </dt>
            <dd>{node.location ?? '-'}</dd>
          </div>
        </dl>
      )}

      <div className="node-load">
        <div className="node-load-row">
          <span>
            <MapPin size={13} /> {node.location ?? 'Lab'}
          </span>
          <span>{offline ? 'Offline' : node.computing ? `${load}% load` : `Locker ${node.lockerId}`}</span>
        </div>
        {node.computing && (
          <div className="meter-track meter-track--sm">
            <div className={`meter-fill meter-fill--${loadTone(load)}`} style={{ width: `${offline ? 0 : load}%` }} />
          </div>
        )}
      </div>

      <div className="node-foot">
        <p className="node-price">
          {node.computing ? `Up to ${MAX_HOURS.computing} h per booking` : `Loans up to ${MAX_HOURS.loan} h`}
        </p>
        <button type="button" className="btn btn-primary btn-sm" disabled={offline} onClick={() => onReserve(node)}>
          Reserve
        </button>
      </div>
    </article>
  );
}
