export type Role = 'STUDENT' | 'TECH_ADMIN' | 'IT_AGENT';
export type EquipmentType = 'GPU_NODE' | 'IOT_CLUSTER' | 'VR_HEADSET' | 'IOT_KIT';
export type EquipmentStatus = 'AVAILABLE' | 'IN_USE' | 'MAINTENANCE';
/** 1 = Basic, 2 = Standard, 3 = High, 4 = Ultra */
export type PowerTier = 1 | 2 | 3 | 4;

export interface AppUser {
  id: number;
  name: string;
  email: string;
  role: Role;
  studentId: string | null;
  department: string | null;
  /** Hours the student still owns (students only) */
  hourQuota: number;
  /** Part of the quota held by confirmed reservations */
  frozenHours: number;
  availableHours: number;
  blocked: boolean;
}

export interface Equipment {
  id: number;
  name: string;
  type: EquipmentType;
  /** true: GPU node or IoT cluster (container session). false: VR headset or IoT kit (smart locker). */
  computing: boolean;
  status: EquipmentStatus;
  tier: PowerTier;
  cpu: string | null;
  cores: number | null;
  ramGb: number | null;
  gpu: string | null;
  gpuMemGb: number | null;
  storage: string | null;
  location: string | null;
  lockerId: number | null;
  lockerLocked: boolean;
  description: string | null;
  currentLoad: number | null;
  temperatureC: number | null;
}

export interface SoftwareImage {
  id: number;
  name: string;
  tag: string;
  description: string | null;
  targetType: EquipmentType | null;
  enabled: boolean;
}

export interface Booking {
  start: string;
  end: string;
}

export type ReservationStatus =
  | 'CONFIRMED'
  | 'ACTIVE'
  | 'COMPLETED'
  | 'CANCELLED'
  | 'INTERRUPTED'
  | 'OVERDUE'
  | 'EXPIRED';

export interface Reservation {
  id: number;
  equipmentId: number;
  equipmentName: string;
  equipmentType: EquipmentType;
  computing: boolean;
  lockerId: number | null;
  lockerOpen: boolean;
  studentId: number;
  studentName: string;
  imageId: number | null;
  imageName: string | null;
  startTime: string;
  endTime: string;
  hours: number;
  status: ReservationStatus;
  purpose: string;
  /** Only present for the owner while the reservation waits for pick-up */
  qrCode: string | null;
  createdAt: string;
  pickedUpAt: string | null;
  returnedAt: string | null;
}

export type SessionStatus = 'RUNNING' | 'COMPLETED' | 'INTERRUPTED';

export interface LabSession {
  id: number;
  reservationId: number;
  equipmentId: number;
  equipmentName: string;
  studentName: string;
  imageName: string | null;
  status: SessionStatus;
  metrics: string | null;
  errorLog: string | null;
  startedAt: string;
  endedAt: string | null;
  endsAt: string;
  lastMetricsAt: string | null;
  /** Credentials: only sent to the student who owns a running session */
  accessHost: string | null;
  accessUser: string | null;
  accessSecret: string | null;
}

export type NotificationLevel = 'INFO' | 'WARNING' | 'ERROR';

export interface AppNotification {
  id: number;
  level: NotificationLevel;
  title: string;
  message: string;
  read: boolean;
  createdAt: string;
}

export interface Overview {
  students: number;
  runningSessions: number;
  activeLoans: number;
  overdueLoans: number;
  blockedStudents: number;
  upcomingReservations: number;
  equipmentAvailable: number;
  equipmentInUse: number;
  equipmentMaintenance: number;
  reservationsByStatus: Record<string, number>;
}

export interface EquipmentHealth {
  equipment: Equipment;
  activeSessionId: number | null;
  heldBy: string | null;
  upcomingReservations: number;
  overdue: boolean;
}
