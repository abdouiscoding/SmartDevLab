/**
 * Mock data so the UI has something to show.
 * Delete this file once the backend is connected and replace the calls
 * in context/ReservationsContext.tsx and context/AuthContext.tsx with real requests.
 */
import type { EquipmentNode, Reservation, User } from '../types';

export const MOCK_USER: User = {
  id: 'u-1',
  name: 'Alex Morgan',
  email: 'alex.morgan@university.edu',
  studentId: '20240117',
  department: 'Computer Science',
};

export const INITIAL_CREDITS = 96;

export const NODES: EquipmentNode[] = [
  {
    id: 'atlas-01',
    name: 'Atlas-01',
    category: 'cpu',
    tier: 2,
    cpu: 'AMD Ryzen 9 7950X',
    cores: 16,
    ramGb: 64,
    gpu: null,
    storage: '1 TB NVMe',
    creditsPerHour: 2,
    status: 'available',
    load: 18,
    location: 'Lab B, rack 1',
  },
  {
    id: 'atlas-02',
    name: 'Atlas-02',
    category: 'cpu',
    tier: 2,
    cpu: 'AMD Ryzen 9 7950X',
    cores: 16,
    ramGb: 64,
    gpu: null,
    storage: '1 TB NVMe',
    creditsPerHour: 2,
    status: 'available',
    load: 41,
    location: 'Lab B, rack 1',
  },
  {
    id: 'boreal-01',
    name: 'Boreal-01',
    category: 'gpu',
    tier: 3,
    cpu: 'Intel Core i9-13900K',
    cores: 24,
    ramGb: 128,
    gpu: 'RTX 4090, 24 GB',
    storage: '2 TB NVMe',
    creditsPerHour: 7,
    status: 'busy',
    load: 91,
    location: 'Lab B, rack 2',
  },
  {
    id: 'boreal-02',
    name: 'Boreal-02',
    category: 'gpu',
    tier: 3,
    cpu: 'Intel Core i9-13900K',
    cores: 24,
    ramGb: 128,
    gpu: 'RTX 4090, 24 GB',
    storage: '2 TB NVMe',
    creditsPerHour: 7,
    status: 'available',
    load: 12,
    location: 'Lab B, rack 2',
  },
  {
    id: 'cirrus-01',
    name: 'Cirrus-01',
    category: 'gpu',
    tier: 4,
    cpu: 'AMD EPYC 7543',
    cores: 64,
    ramGb: 512,
    gpu: '2x A100, 80 GB each',
    storage: '8 TB NVMe',
    creditsPerHour: 18,
    status: 'available',
    load: 27,
    location: 'Data room',
  },
  {
    id: 'dune-01',
    name: 'Dune-01',
    category: 'memory',
    tier: 3,
    cpu: 'AMD EPYC 7413',
    cores: 32,
    ramGb: 768,
    gpu: null,
    storage: '4 TB NVMe',
    creditsPerHour: 9,
    status: 'maintenance',
    load: 0,
    location: 'Data room',
  },
  {
    id: 'ember-01',
    name: 'Ember-01',
    category: 'workstation',
    tier: 1,
    cpu: 'Intel Core i5-13500',
    cores: 14,
    ramGb: 32,
    gpu: null,
    storage: '512 GB SSD',
    creditsPerHour: 1,
    status: 'available',
    load: 9,
    location: 'Lab A',
  },
  {
    id: 'ember-02',
    name: 'Ember-02',
    category: 'workstation',
    tier: 2,
    cpu: 'AMD Ryzen 7 7700X',
    cores: 8,
    ramGb: 32,
    gpu: 'RTX 4060, 8 GB',
    storage: '1 TB NVMe',
    creditsPerHour: 3,
    status: 'available',
    load: 22,
    location: 'Lab A',
  },
];

const HOUR_MS = 3_600_000;

/** An ISO date-time, rounded down to the hour, offset from now. Keeps the demo data looking current. */
function atHour(offsetHours: number): string {
  const d = new Date(Date.now() + offsetHours * HOUR_MS);
  d.setMinutes(0, 0, 0);
  return d.toISOString();
}

export const MOCK_RESERVATIONS: Reservation[] = [
  {
    id: 'r-1',
    nodeId: 'boreal-01',
    start: atHour(-1),
    hours: 4,
    cost: 28,
    purpose: 'Fine-tuning an image classifier',
  },
  {
    id: 'r-2',
    nodeId: 'atlas-01',
    start: atHour(20),
    hours: 6,
    cost: 12,
    purpose: 'Genome alignment run',
  },
  {
    id: 'r-3',
    nodeId: 'ember-02',
    start: atHour(52),
    hours: 3,
    cost: 9,
    purpose: 'Thesis simulations',
  },
  {
    id: 'r-4',
    nodeId: 'cirrus-01',
    start: atHour(-72),
    hours: 2,
    cost: 36,
    purpose: 'Benchmarks for the lab report',
  },
  {
    id: 'r-5',
    nodeId: 'atlas-02',
    start: atHour(-120),
    hours: 8,
    cost: 16,
    purpose: 'Data preprocessing',
  },
  {
    id: 'r-6',
    nodeId: 'ember-01',
    start: atHour(-200),
    hours: 2,
    cost: 2,
    purpose: 'Prototype rendering',
    cancelledAt: atHour(-210),
  },
];
