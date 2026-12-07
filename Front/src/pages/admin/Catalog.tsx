import { useState } from 'react';
import type { FormEvent } from 'react';
import Field from '../../components/Field';
import Modal from '../../components/Modal';
import StatusBadge from '../../components/StatusBadge';
import Toggle from '../../components/Toggle';
import { ErrorNote, Loading } from '../../components/PageState';
import { api } from '../../api';
import type { EquipmentInput, ImageInput } from '../../api';
import { errorMessage } from '../../api/client';
import { TIER_LABEL, TYPE_LABEL } from '../../config';
import { toNumberOrNull } from '../../lib/format';
import { useApi } from '../../lib/useApi';
import { usePageTitle } from '../../lib/usePageTitle';
import type { Equipment, EquipmentType, PowerTier, SoftwareImage } from '../../types';

const TYPES = Object.keys(TYPE_LABEL) as EquipmentType[];
const COMPUTING: EquipmentType[] = ['GPU_NODE', 'IOT_CLUSTER'];

function ImageModal({ image, onClose, onDone }: { image: SoftwareImage | null; onClose: () => void; onDone: () => void }) {
  const [form, setForm] = useState<ImageInput>({
    name: image?.name ?? '',
    tag: image?.tag ?? '',
    description: image?.description ?? '',
    targetType: image?.targetType ?? null,
    enabled: image?.enabled ?? true,
  });
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const set = <K extends keyof ImageInput>(key: K, value: ImageInput[K]) => setForm((f) => ({ ...f, [key]: value }));

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!form.name.trim() || !form.tag.trim()) return setError('Name and tag are required.');
    setBusy(true);
    setError(null);
    try {
      if (image) await api.admin.updateImage(image.id, form);
      else await api.admin.createImage(form);
      onDone();
      onClose();
    } catch (err) {
      setError(errorMessage(err));
      setBusy(false);
    }
  }

  return (
    <Modal title={image ? 'Edit image' : 'Add a system image'} onClose={onClose}>
      <form onSubmit={(e) => void submit(e)} noValidate>
        <div className="modal-body">
          <Field label="Name">
            <input className="input" value={form.name} onChange={(e) => set('name', e.target.value)} />
          </Field>
          <Field label="Image tag" hint="The container image the orchestrator starts, for example pytorch:2.4-cuda12.">
            <input className="input" value={form.tag} onChange={(e) => set('tag', e.target.value)} />
          </Field>
          <Field label="Description">
            <textarea className="textarea" rows={2} value={form.description} onChange={(e) => set('description', e.target.value)} />
          </Field>
          <Field label="Runs on">
            <select className="select" value={form.targetType ?? ''} onChange={(e) => set('targetType', (e.target.value || null) as EquipmentType | null)}>
              <option value="">Any computing resource</option>
              {COMPUTING.map((t) => (
                <option key={t} value={t}>
                  {TYPE_LABEL[t]}
                </option>
              ))}
            </select>
          </Field>
          <div className="check">
            <Toggle label="Available to students" checked={form.enabled} onChange={(v) => set('enabled', v)} />
            <span>Available to students</span>
          </div>
          {error && (
            <p className="form-error" role="alert">
              {error}
            </p>
          )}
        </div>
        <div className="modal-footer">
          <button type="button" className="btn btn-secondary" onClick={onClose}>
            Cancel
          </button>
          <button type="submit" className="btn btn-primary" disabled={busy}>
            {image ? 'Save' : 'Add image'}
          </button>
        </div>
      </form>
    </Modal>
  );
}

interface EquipmentForm {
  name: string;
  type: EquipmentType;
  tier: string;
  location: string;
  lockerId: string;
  cpu: string;
  cores: string;
  ramGb: string;
  gpu: string;
  gpuMemGb: string;
  storage: string;
  description: string;
}

function EquipmentModal({ item, onClose, onDone }: { item: Equipment | null; onClose: () => void; onDone: () => void }) {
  const [form, setForm] = useState<EquipmentForm>({
    name: item?.name ?? '',
    type: item?.type ?? 'GPU_NODE',
    tier: String(item?.tier ?? 2),
    location: item?.location ?? '',
    lockerId: item?.lockerId?.toString() ?? '',
    cpu: item?.cpu ?? '',
    cores: item?.cores?.toString() ?? '',
    ramGb: item?.ramGb?.toString() ?? '',
    gpu: item?.gpu ?? '',
    gpuMemGb: item?.gpuMemGb?.toString() ?? '',
    storage: item?.storage ?? '',
    description: item?.description ?? '',
  });
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const set = <K extends keyof EquipmentForm>(key: K, value: EquipmentForm[K]) => setForm((f) => ({ ...f, [key]: value }));
  const computing = COMPUTING.includes(form.type);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!form.name.trim()) return setError('Give the equipment a name.');
    if (!computing && toNumberOrNull(form.lockerId) === null) return setError('Physical equipment needs a locker number.');
    const input: EquipmentInput = {
      name: form.name,
      type: form.type,
      tier: Number(form.tier),
      location: form.location,
      lockerId: computing ? null : toNumberOrNull(form.lockerId),
      cpu: form.cpu,
      cores: toNumberOrNull(form.cores),
      ramGb: toNumberOrNull(form.ramGb),
      gpu: form.gpu,
      gpuMemGb: toNumberOrNull(form.gpuMemGb),
      storage: form.storage,
      description: form.description,
    };
    setBusy(true);
    setError(null);
    try {
      if (item) await api.admin.updateEquipment(item.id, input);
      else await api.admin.createEquipment(input);
      onDone();
      onClose();
    } catch (err) {
      setError(errorMessage(err));
      setBusy(false);
    }
  }

  return (
    <Modal title={item ? `Edit ${item.name}` : 'Add equipment'} onClose={onClose}>
      <form onSubmit={(e) => void submit(e)} noValidate>
        <div className="modal-body">
          <div className="form-row">
            <Field label="Name">
              <input className="input" value={form.name} onChange={(e) => set('name', e.target.value)} />
            </Field>
            <Field label="Type">
              <select className="select" value={form.type} onChange={(e) => set('type', e.target.value as EquipmentType)}>
                {TYPES.map((t) => (
                  <option key={t} value={t}>
                    {TYPE_LABEL[t]}
                  </option>
                ))}
              </select>
            </Field>
          </div>
          <div className="form-row">
            <Field label="Power level">
              <select className="select" value={form.tier} onChange={(e) => set('tier', e.target.value)}>
                {([1, 2, 3, 4] as PowerTier[]).map((t) => (
                  <option key={t} value={t}>
                    {TIER_LABEL[t]}
                  </option>
                ))}
              </select>
            </Field>
            <Field label="Location">
              <input className="input" value={form.location} onChange={(e) => set('location', e.target.value)} />
            </Field>
          </div>

          {computing ? (
            <>
              <Field label="Processor">
                <input className="input" value={form.cpu} onChange={(e) => set('cpu', e.target.value)} />
              </Field>
              <div className="form-row">
                <Field label="Cores">
                  <input className="input" type="number" min={0} value={form.cores} onChange={(e) => set('cores', e.target.value)} />
                </Field>
                <Field label="Memory (GB)">
                  <input className="input" type="number" min={0} value={form.ramGb} onChange={(e) => set('ramGb', e.target.value)} />
                </Field>
              </div>
              <div className="form-row">
                <Field label="Graphics">
                  <input className="input" value={form.gpu} onChange={(e) => set('gpu', e.target.value)} />
                </Field>
                <Field label="GPU memory (GB)">
                  <input className="input" type="number" min={0} value={form.gpuMemGb} onChange={(e) => set('gpuMemGb', e.target.value)} />
                </Field>
              </div>
              <Field label="Storage">
                <input className="input" value={form.storage} onChange={(e) => set('storage', e.target.value)} />
              </Field>
            </>
          ) : (
            <Field label="Smart locker number">
              <input className="input" type="number" min={1} value={form.lockerId} onChange={(e) => set('lockerId', e.target.value)} />
            </Field>
          )}

          <Field label="Description">
            <textarea className="textarea" rows={2} value={form.description} onChange={(e) => set('description', e.target.value)} />
          </Field>
          {error && (
            <p className="form-error" role="alert">
              {error}
            </p>
          )}
        </div>
        <div className="modal-footer">
          <button type="button" className="btn btn-secondary" onClick={onClose}>
            Cancel
          </button>
          <button type="submit" className="btn btn-primary" disabled={busy}>
            {item ? 'Save' : 'Add equipment'}
          </button>
        </div>
      </form>
    </Modal>
  );
}

type Tab = 'images' | 'equipment';

export default function Catalog() {
  usePageTitle('Catalog');
  const images = useApi(api.admin.images);
  const equipment = useApi(api.equipment.list);
  const [tab, setTab] = useState<Tab>('images');
  const [imageDialog, setImageDialog] = useState<{ image: SoftwareImage | null } | null>(null);
  const [equipmentDialog, setEquipmentDialog] = useState<{ item: Equipment | null } | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);

  async function toggleImage(image: SoftwareImage, enabled: boolean) {
    setActionError(null);
    try {
      await api.admin.updateImage(image.id, {
        name: image.name,
        tag: image.tag,
        description: image.description ?? '',
        targetType: image.targetType,
        enabled,
      });
      images.reload();
    } catch (err) {
      setActionError(errorMessage(err));
    }
  }

  async function removeImage(image: SoftwareImage) {
    setActionError(null);
    try {
      await api.admin.deleteImage(image.id);
      images.reload();
    } catch (err) {
      setActionError(errorMessage(err));
    }
  }

  const list = tab === 'images' ? images : equipment;

  return (
    <>
      <header className="page-head">
        <div>
          <h1>Catalog</h1>
          <p>The software images students can pick and the equipment they can reserve.</p>
        </div>
        <button
          type="button"
          className="btn btn-primary"
          onClick={() => (tab === 'images' ? setImageDialog({ image: null }) : setEquipmentDialog({ item: null }))}
        >
          {tab === 'images' ? 'Add image' : 'Add equipment'}
        </button>
      </header>

      {list.error && <ErrorNote message={list.error} onRetry={list.reload} />}
      {actionError && <ErrorNote message={actionError} />}

      <div className="card">
        <div className="tabs" role="tablist">
          <button type="button" role="tab" aria-selected={tab === 'images'} className={`tab${tab === 'images' ? ' is-active' : ''}`} onClick={() => setTab('images')}>
            Software images
            <span className="tab-count">{images.data?.length ?? 0}</span>
          </button>
          <button type="button" role="tab" aria-selected={tab === 'equipment'} className={`tab${tab === 'equipment' ? ' is-active' : ''}`} onClick={() => setTab('equipment')}>
            Equipment
            <span className="tab-count">{equipment.data?.length ?? 0}</span>
          </button>
        </div>

        {list.loading && !list.data ? (
          <Loading />
        ) : tab === 'images' ? (
          <div className="table-wrap">
            <table className="table">
              <thead>
                <tr>
                  <th>Image</th>
                  <th>Runs on</th>
                  <th>Available</th>
                  <th />
                </tr>
              </thead>
              <tbody>
                {(images.data ?? []).map((i) => (
                  <tr key={i.id}>
                    <td>
                      <div className="cell-main">{i.name}</div>
                      <div className="cell-sub">{i.tag}</div>
                    </td>
                    <td>{i.targetType ? TYPE_LABEL[i.targetType] : 'Any computing resource'}</td>
                    <td>
                      <Toggle label={`${i.name} available`} checked={i.enabled} onChange={(v) => void toggleImage(i, v)} />
                    </td>
                    <td>
                      <div className="row-actions">
                        <button type="button" className="btn btn-secondary btn-sm" onClick={() => setImageDialog({ image: i })}>
                          Edit
                        </button>
                        <button type="button" className="btn btn-danger-ghost btn-sm" onClick={() => void removeImage(i)}>
                          Delete
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <div className="table-wrap">
            <table className="table">
              <thead>
                <tr>
                  <th>Equipment</th>
                  <th>Power</th>
                  <th>Location</th>
                  <th>Status</th>
                  <th />
                </tr>
              </thead>
              <tbody>
                {(equipment.data ?? []).map((e) => (
                  <tr key={e.id}>
                    <td>
                      <div className="cell-main">{e.name}</div>
                      <div className="cell-sub">{TYPE_LABEL[e.type]}</div>
                    </td>
                    <td>{TIER_LABEL[e.tier]}</td>
                    <td>
                      {e.location ?? '-'}
                      {e.lockerId !== null && <div className="cell-sub">Locker {e.lockerId}</div>}
                    </td>
                    <td>
                      <StatusBadge status={e.status} />
                    </td>
                    <td>
                      <div className="row-actions">
                        <button type="button" className="btn btn-secondary btn-sm" onClick={() => setEquipmentDialog({ item: e })}>
                          Edit
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {imageDialog && <ImageModal image={imageDialog.image} onClose={() => setImageDialog(null)} onDone={images.reload} />}
      {equipmentDialog && <EquipmentModal item={equipmentDialog.item} onClose={() => setEquipmentDialog(null)} onDone={equipment.reload} />}
    </>
  );
}
