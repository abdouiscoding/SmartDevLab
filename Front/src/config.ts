import type { EquipmentType, PowerTier, Role } from './types';

/** Change the product name here: it is used in the sidebar, the login pages and the tab title. */
export const APP_NAME = 'SmartDevLab';

export const TYPE_LABEL: Record<EquipmentType, string> = {
  GPU_NODE: 'GPU node',
  IOT_CLUSTER: 'IoT cluster',
  VR_HEADSET: 'VR headset',
  IOT_KIT: 'IoT kit',
};

export const TIER_LABEL: Record<PowerTier, string> = {
  1: 'Basic',
  2: 'Standard',
  3: 'High',
  4: 'Ultra',
};

export const ROLE_LABEL: Record<Role, string> = {
  STUDENT: 'Student',
  IT_AGENT: 'IT agent',
  TECH_ADMIN: 'Administrator',
};

/** The backend enforces these limits (application.yml), they are repeated here only to build the form. */
export const MAX_HOURS = { computing: 24, loan: 72 };
export const DURATIONS = {
  computing: [1, 2, 3, 4, 6, 8, 12, 24],
  loan: [4, 8, 24, 48, 72],
};
