import { request } from './client';
import type {
  AppNotification,
  AppUser,
  Booking,
  Equipment,
  EquipmentHealth,
  EquipmentType,
  LabSession,
  Overview,
  Reservation,
  ReservationStatus,
  Role,
  SoftwareImage,
} from '../types';

export interface AuthResponse {
  token: string;
  user: AppUser;
}
export interface RegisterInput {
  name: string;
  studentId: string;
  email: string;
  password: string;
  department?: string;
}
export interface ProfileInput {
  name: string;
  email: string;
  department: string;
}
export interface ReservationInput {
  equipmentId: number;
  imageId: number | null;
  startTime: string;
  hours: number;
  purpose: string;
}
export interface MetricsInput {
  cpuLoad: number;
  ramUsedGb: number;
  gpuMemUsedGb: number | null;
  temperatureC: number;
  crashed: boolean;
}
export interface EquipmentInput {
  name: string;
  type: EquipmentType;
  tier: number;
  location: string;
  lockerId: number | null;
  cpu: string;
  cores: number | null;
  ramGb: number | null;
  gpu: string;
  gpuMemGb: number | null;
  storage: string;
  description: string;
}
export interface ImageInput {
  name: string;
  tag: string;
  description: string;
  targetType: EquipmentType | null;
  enabled: boolean;
}
export interface StaffInput {
  name: string;
  email: string;
  password: string;
  role: Exclude<Role, 'STUDENT'>;
  department: string;
}

/** Every endpoint of the backend, grouped like the controllers. */
export const api = {
  auth: {
    login: (email: string, password: string) =>
      request<AuthResponse>('/auth/login', { method: 'POST', body: { email, password } }),
    register: (input: RegisterInput) => request<AuthResponse>('/auth/register', { method: 'POST', body: input }),
    me: () => request<AppUser>('/auth/me'),
    updateProfile: (input: ProfileInput) => request<AppUser>('/auth/me', { method: 'PUT', body: input }),
    changePassword: (currentPassword: string, newPassword: string) =>
      request<void>('/auth/change-password', { method: 'POST', body: { currentPassword, newPassword } }),
  },

  equipment: {
    list: () => request<Equipment[]>('/equipment'),
    bookings: (id: number) => request<Booking[]>(`/equipment/${id}/bookings`),
    images: (type?: EquipmentType) => request<SoftwareImage[]>(type ? `/images?type=${type}` : '/images'),
  },

  reservations: {
    mine: () => request<Reservation[]>('/reservations/mine'),
    create: (input: ReservationInput) => request<Reservation>('/reservations', { method: 'POST', body: input }),
    cancel: (id: number) => request<Reservation>(`/reservations/${id}/cancel`, { method: 'POST' }),
    scan: (id: number, qrCode: string) =>
      request<Reservation>(`/reservations/${id}/scan`, { method: 'POST', body: { qrCode } }),
    pickup: (id: number) => request<Reservation>(`/reservations/${id}/pickup`, { method: 'POST' }),
    returnItem: (id: number) => request<Reservation>(`/reservations/${id}/return`, { method: 'POST' }),
  },

  sessions: {
    mine: () => request<LabSession[]>('/sessions/mine'),
    all: () => request<LabSession[]>('/sessions'),
    finish: (id: number) => request<LabSession>(`/sessions/${id}/finish`, { method: 'POST' }),
    metrics: (id: number, input: MetricsInput) =>
      request<LabSession>(`/sessions/${id}/metrics`, { method: 'POST', body: input }),
    interrupt: (id: number, reason: string) =>
      request<LabSession>(`/sessions/${id}/interrupt`, { method: 'POST', body: { reason } }),
    log: (id: number) => request<{ log: string }>(`/sessions/${id}/log`),
  },

  notifications: {
    list: () => request<AppNotification[]>('/notifications'),
    read: (id: number) => request<void>(`/notifications/${id}/read`, { method: 'POST' }),
    readAll: () => request<void>('/notifications/read-all', { method: 'POST' }),
  },

  admin: {
    overview: () => request<Overview>('/admin/overview'),
    health: () => request<EquipmentHealth[]>('/admin/health'),
    isolate: (id: number, reason: string) =>
      request<Equipment>(`/admin/equipment/${id}/isolate`, { method: 'POST', body: { reason } }),
    restore: (id: number) => request<Equipment>(`/admin/equipment/${id}/restore`, { method: 'POST' }),
    reservations: (status?: ReservationStatus) =>
      request<Reservation[]>(status ? `/admin/reservations?status=${status}` : '/admin/reservations'),
    students: () => request<AppUser[]>('/admin/students'),
    staff: () => request<AppUser[]>('/admin/staff'),
    createStaff: (input: StaffInput) => request<AppUser>('/admin/staff', { method: 'POST', body: input }),
    grantHours: (id: number, hours: number, reason: string) =>
      request<AppUser>(`/admin/students/${id}/hours`, { method: 'POST', body: { hours, reason } }),
    unblock: (id: number) => request<AppUser>(`/admin/students/${id}/unblock`, { method: 'POST' }),
    images: () => request<SoftwareImage[]>('/admin/images'),
    createImage: (input: ImageInput) => request<SoftwareImage>('/admin/images', { method: 'POST', body: input }),
    updateImage: (id: number, input: ImageInput) =>
      request<SoftwareImage>(`/admin/images/${id}`, { method: 'PUT', body: input }),
    deleteImage: (id: number) => request<void>(`/admin/images/${id}`, { method: 'DELETE' }),
    createEquipment: (input: EquipmentInput) => request<Equipment>('/admin/equipment', { method: 'POST', body: input }),
    updateEquipment: (id: number, input: EquipmentInput) =>
      request<Equipment>(`/admin/equipment/${id}`, { method: 'PUT', body: input }),
  },
};
