import { createContext, useCallback, useContext, useMemo, useState } from 'react';
import type { ReactNode } from 'react';
import type { EquipmentNode, Reservation } from '../types';
import { INITIAL_CREDITS, MOCK_RESERVATIONS, NODES } from '../data/mock';
import { getReservationStatus } from '../lib/format';

const HOUR_MS = 3_600_000;

export interface ReserveInput {
  nodeId: string;
  start: Date;
  hours: number;
  purpose: string;
}

export type ReserveResult = { ok: true; reservation: Reservation } | { ok: false; error: string };

interface ReservationsContextValue {
  nodes: EquipmentNode[];
  reservations: Reservation[];
  credits: number;
  getNode: (id: string) => EquipmentNode | undefined;
  reserve: (input: ReserveInput) => ReserveResult;
  cancel: (id: string) => void;
}

const ReservationsContext = createContext<ReservationsContextValue | null>(null);

/**
 * MOCK DATA LAYER: nodes, reservations and the credit balance live in React state.
 * When the backend is ready, swap each function for an API call (GET /nodes, POST /reservations,
 * DELETE /reservations/:id, GET /me/credits). The conflict and credit checks in reserve()
 * should move to the server, which is the only place they can be trusted.
 */
export function ReservationsProvider({ children }: { children: ReactNode }) {
  const [reservations, setReservations] = useState<Reservation[]>(MOCK_RESERVATIONS);
  const [credits, setCredits] = useState<number>(INITIAL_CREDITS);

  const getNode = useCallback((id: string) => NODES.find((n) => n.id === id), []);

  const reserve = useCallback(
    (input: ReserveInput): ReserveResult => {
      const node = NODES.find((n) => n.id === input.nodeId);
      if (!node) return { ok: false, error: 'This node no longer exists.' };
      if (node.status === 'maintenance') {
        return { ok: false, error: `${node.name} is under maintenance and can’t be reserved.` };
      }

      const cost = node.creditsPerHour * input.hours;
      if (cost > credits) {
        return { ok: false, error: 'You don’t have enough credits for this reservation.' };
      }

      const startMs = input.start.getTime();
      const endMs = startMs + input.hours * HOUR_MS;
      const clash = reservations.some((r) => {
        if (r.nodeId !== node.id || r.cancelledAt) return false;
        const s = Date.parse(r.start);
        const e = s + r.hours * HOUR_MS;
        return startMs < e && endMs > s;
      });
      if (clash) {
        return { ok: false, error: `${node.name} is already booked during that time. Try another slot.` };
      }

      const reservation: Reservation = {
        id: `r-${Date.now()}`,
        nodeId: node.id,
        start: input.start.toISOString(),
        hours: input.hours,
        cost,
        purpose: input.purpose.trim(),
      };
      setReservations((prev) => [reservation, ...prev]);
      setCredits((c) => c - cost);
      return { ok: true, reservation };
    },
    [credits, reservations],
  );

  const cancel = useCallback(
    (id: string) => {
      const target = reservations.find((r) => r.id === id);
      if (!target || getReservationStatus(target) !== 'upcoming') return;
      setReservations((prev) =>
        prev.map((r) => (r.id === id ? { ...r, cancelledAt: new Date().toISOString() } : r)),
      );
      setCredits((c) => c + target.cost); // upcoming bookings are refunded in full
    },
    [reservations],
  );

  const value = useMemo<ReservationsContextValue>(
    () => ({ nodes: NODES, reservations, credits, getNode, reserve, cancel }),
    [reservations, credits, getNode, reserve, cancel],
  );

  return <ReservationsContext.Provider value={value}>{children}</ReservationsContext.Provider>;
}

// eslint-disable-next-line react-refresh/only-export-components
export function useReservations(): ReservationsContextValue {
  const ctx = useContext(ReservationsContext);
  if (!ctx) throw new Error('useReservations must be used inside <ReservationsProvider>');
  return ctx;
}
