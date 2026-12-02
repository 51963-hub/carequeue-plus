import { createContext, useCallback, useContext, useEffect, useMemo } from 'react';
import { mockDoctor, mockPatient } from '../schemas/mockEntities';
import { usePersistentState } from '../lib/usePersistentState';
import { KEYS } from '../lib/storage';
import { buildSlots, pad, toISODate, toMinutes, uid } from '../lib/utils';

const CareStoreContext = createContext(null);

const todayISO = () => toISODate(new Date());
const addDays = (iso, n) => {
  const d = new Date(`${iso}T00:00:00`);
  d.setDate(d.getDate() + n);
  return toISODate(d);
};

/** Doctor record shape shared by the seed doctor and admin-added staff. */
const seedStaff = () => [{ ...mockDoctor, seed: true }];

const seedPatients = () => ({ [mockPatient.id]: mockPatient });

function seedAppointments() {
  const today = todayISO();
  return [
    {
      id: 'apt-seed-past',
      patientId: mockPatient.id,
      doctorId: mockDoctor.id,
      date: addDays(today, -21),
      time: '09:30',
      queueNo: 'A03',
      chiefComplaint: 'ติดตามความดันโลหิต / BP follow-up',
      duration: '-',
      status: 'completed',
      costs: { consult: 400, med: 320, lab: 280 },
      createdAt: Date.now(),
    },
    {
      id: 'apt-seed-today',
      patientId: mockPatient.id,
      doctorId: mockDoctor.id,
      date: today,
      time: '10:00',
      queueNo: 'A05',
      chiefComplaint: 'ปวดศีรษะ เวียนหัว ความดันสูงกว่าปกติ',
      duration: '4–7 วัน',
      status: 'booked',
      createdAt: Date.now(),
    },
  ];
}

/** Today's queue: anonymous placeholders + the single prototype patient. */
function seedQueue() {
  const date = todayISO();
  const mk = (no, time, status, extra = {}) => ({
    id: `q-${date}-${no}`,
    no,
    time,
    status,
    delay: 0,
    doctorId: mockDoctor.id,
    patientId: null,
    appointmentId: null,
    ...extra,
  });
  return {
    date,
    entries: [
      mk('A01', '09:00', 'done'),
      mk('A02', '09:15', 'waiting_pharmacy'),
      mk('A03', '09:30', 'in_exam'),
      mk('A04', '09:45', 'waiting'),
      mk('A05', '10:00', 'waiting', { patientId: mockPatient.id, appointmentId: 'apt-seed-today' }),
      mk('A06', '10:15', 'waiting'),
      mk('A07', '10:30', 'waiting'),
    ],
  };
}

const seedNotifications = () => {
  const now = Date.now();
  const n = (key, vars, mins, kind) => ({ id: uid('n'), key, vars, kind, time: now - mins * 60000, read: false });
  return {
    patient: [
      n('notif.seed.queueSoon', null, 2, 'queue'),
      n('notif.seed.confirmed', null, 40, 'appointment'),
      n('notif.seed.aiPending', null, 90, 'ai'),
    ],
    doctor: [n('notif.seed.doctorQueue', { n: 7 }, 5, 'queue'), n('notif.seed.aiPending', null, 60, 'ai')],
    admin: [n('notif.seed.adminWelcome', null, 15, 'appointment'), n('notif.seed.aiPending', null, 60, 'ai')],
  };
};

const ACTIVE = (a) => a.status === 'booked';

export function CareStoreProvider({ children }) {
  const [patients, setPatients] = usePersistentState(KEYS.patients, seedPatients);
  const [appointments, setAppointments] = usePersistentState(KEYS.appointments, seedAppointments);
  const [queue, setQueue] = usePersistentState(KEYS.queue, seedQueue);
  const [schedules, setSchedules] = usePersistentState(KEYS.schedule, {});
  const [staff, setStaff] = usePersistentState(KEYS.staff, seedStaff);
  const [notifications, setNotifications] = usePersistentState(KEYS.notifications, seedNotifications);
  const [notes, setNotes] = usePersistentState(KEYS.notes, {});
  const [queuePrefs, setQueuePrefs] = usePersistentState(KEYS.queuePrefs, { sms: true, line: true, email: false });

  // New day → fresh queue (and move today's seed appointment so the live queue demo stays meaningful)
  useEffect(() => {
    if (queue?.date !== todayISO()) {
      setQueue(seedQueue());
      setAppointments((list) => {
        const rest = list.filter((a) => !a.id.startsWith('apt-seed'));
        return [...seedAppointments(), ...rest];
      });
    }
  }, [queue?.date, setQueue, setAppointments]);

  /* ------------------------------ notifications ------------------------------ */
  const notify = useCallback(
    (role, key, vars, kind = 'info') => {
      setNotifications((all) => ({
        ...all,
        [role]: [{ id: uid('n'), key, vars, kind, time: Date.now(), read: false }, ...(all[role] || [])].slice(0, 30),
      }));
    },
    [setNotifications],
  );
  const markAllRead = useCallback(
    (role) => setNotifications((all) => ({ ...all, [role]: (all[role] || []).map((x) => ({ ...x, read: true })) })),
    [setNotifications],
  );
  const dismissNotification = useCallback(
    (role, id) => setNotifications((all) => ({ ...all, [role]: (all[role] || []).filter((x) => x.id !== id) })),
    [setNotifications],
  );

  /* -------------------------------- patients -------------------------------- */
  const registerPatient = useCallback(
    (data) => {
      const idKey = data.idNumber.replace(/[\s-]/g, '').toUpperCase();
      const existing = Object.values(patients).find((p) => p.idKey === idKey);
      if (existing) return { patient: existing, existing: true };
      const count = Object.keys(patients).length;
      const hn = `HN-69${pad(count + 1).padStart(3, '0')}`;
      const patient = {
        id: uid('pt'),
        role: 'patient',
        hn,
        idKey,
        title: { th: 'คุณ', en: '' },
        firstName: { th: data.firstName, en: data.firstName },
        lastName: { th: data.lastName, en: data.lastName },
        birthDate: data.birthDate,
        age: data.age,
        gender: data.gender,
        phone: data.phone || '',
        email: data.email || '',
        lineLinked: !!data.lineLinked,
        drugAllergies: [],
        foodAllergies: [],
        chronicDiseases: [],
        regularMedications: '',
        bloodType: '',
        emergencyContact: { name: '', phone: '', relation: '' },
        coverage: 'self_pay',
        healthProfileCompleted: false,
        pdpa_accepted: true,
      };
      setPatients((all) => ({ ...all, [patient.id]: patient }));
      return { patient, existing: false };
    },
    [patients, setPatients],
  );

  const updatePatient = useCallback(
    (id, patch) => setPatients((all) => ({ ...all, [id]: { ...all[id], ...patch } })),
    [setPatients],
  );

  const findPatientByPhone = useCallback(
    (phone) => Object.values(patients).find((p) => p.phone && p.phone === phone.replace(/[\s-]/g, '')),
    [patients],
  );

  /* -------------------------------- schedule -------------------------------- */
  const getDoctor = useCallback((id) => staff.find((s) => s.id === id) || (id === mockDoctor.id ? mockDoctor : null), [staff]);

  const scheduleFor = useCallback(
    (doctor) => {
      const s = schedules[doctor.id] || {};
      return {
        maxPerHour: s.maxPerHour ?? doctor.schedule.maxPerHour ?? 4,
        minutesPerPatient: doctor.schedule.minutesPerPatient || 15,
        overrides: s.overrides || {},
        leave: s.leave || {},
      };
    },
    [schedules],
  );

  const updateSchedule = useCallback(
    (doctorId, fn) => setSchedules((all) => ({ ...all, [doctorId]: fn(all[doctorId] || { overrides: {}, leave: {} }) })),
    [setSchedules],
  );

  /** Is a given hour (e.g. 9 → 09:00–10:00) open for a doctor on a date? */
  const isHourOpen = useCallback(
    (doctor, iso, hour) => {
      const sc = scheduleFor(doctor);
      const leave = sc.leave[iso];
      if (leave !== undefined && !leave) return false; // on leave without substitute
      const override = sc.overrides[iso]?.[hour];
      if (override !== undefined) return override;
      const day = new Date(`${iso}T00:00:00`).getDay();
      if (!doctor.schedule.days.includes(day)) return false;
      const h = hour * 60;
      return h >= toMinutes(doctor.schedule.start) && h < toMinutes(doctor.schedule.end);
    },
    [scheduleFor],
  );

  const takenTimes = useCallback(
    (doctorId, iso, excludeAppointmentId) => {
      const set = new Set(
        appointments.filter((a) => a.doctorId === doctorId && a.date === iso && ACTIVE(a) && a.id !== excludeAppointmentId).map((a) => a.time),
      );
      if (iso === queue.date) {
        queue.entries.filter((e) => e.doctorId === doctorId && !e.patientId).forEach((e) => set.add(e.time));
      }
      return set;
    },
    [appointments, queue],
  );

  /** Slots for a doctor on a date: [{ time, status: 'open' | 'full' }] (closed hours omitted). */
  const getDaySlots = useCallback(
    (doctor, iso, excludeAppointmentId) => {
      if (!doctor) return [];
      const today = todayISO();
      if (iso < today) return [];
      const sc = scheduleFor(doctor);
      const taken = takenTimes(doctor.id, iso, excludeAppointmentId);
      const nowMin = new Date().getHours() * 60 + new Date().getMinutes();
      const out = [];
      for (let hour = 7; hour < 20; hour += 1) {
        if (!isHourOpen(doctor, iso, hour)) continue;
        const hourSlots = buildSlots(`${pad(hour)}:00`, `${pad(hour + 1)}:00`, sc.minutesPerPatient).slice(0, sc.maxPerHour);
        hourSlots.forEach((time) => {
          if (iso === today && toMinutes(time) <= nowMin) return;
          out.push({ time, status: taken.has(time) ? 'full' : 'open' });
        });
      }
      return out;
    },
    [scheduleFor, takenTimes, isHourOpen],
  );

  const dayAvailability = useCallback(
    (doctor, iso, excludeAppointmentId) => {
      const slots = getDaySlots(doctor, iso, excludeAppointmentId);
      if (!slots.length) return 'closed';
      return slots.some((s) => s.status === 'open') ? 'available' : 'full';
    },
    [getDaySlots],
  );

  /* ------------------------------ appointments ------------------------------ */
  const queuePrefix = useCallback(
    (doctorId) => {
      const idx = Math.max(0, staff.findIndex((s) => s.id === doctorId));
      return String.fromCharCode(65 + (idx % 26));
    },
    [staff],
  );

  const queueNoFor = useCallback(
    (doctor, time) => {
      const sc = scheduleFor(doctor);
      const start = Math.min(toMinutes(doctor.schedule.start), toMinutes(time));
      const idx = Math.floor((toMinutes(time) - start) / sc.minutesPerPatient) + 1;
      return `${queuePrefix(doctor.id)}${pad(idx)}`;
    },
    [scheduleFor, queuePrefix],
  );

  const syncQueueForAppointment = useCallback(
    (apt) => {
      setQueue((q) => {
        if (q.date !== todayISO()) return q;
        const entries = q.entries.filter((e) => e.appointmentId !== apt.id);
        if (apt.status === 'booked' && apt.date === q.date) {
          entries.push({
            id: `q-${apt.id}`,
            no: apt.queueNo,
            time: apt.time,
            status: 'waiting',
            delay: 0,
            doctorId: apt.doctorId,
            patientId: apt.patientId,
            appointmentId: apt.id,
          });
        }
        entries.sort((a, b) => a.time.localeCompare(b.time));
        return { ...q, entries };
      });
    },
    [setQueue],
  );

  const bookAppointment = useCallback(
    ({ patientId, doctor, date, time, chiefComplaint, duration }) => {
      const apt = {
        id: uid('apt'),
        patientId,
        doctorId: doctor.id,
        date,
        time,
        queueNo: queueNoFor(doctor, time),
        chiefComplaint,
        duration,
        status: 'booked',
        createdAt: Date.now(),
      };
      setAppointments((list) => [...list, apt]);
      syncQueueForAppointment(apt);
      notify('patient', 'notif.booked', { date, time }, 'appointment');
      notify('doctor', 'notif.newBooking', { date, time }, 'appointment');
      return apt;
    },
    [queueNoFor, setAppointments, syncQueueForAppointment, notify],
  );

  const rescheduleAppointment = useCallback(
    (id, date, time) => {
      const a = appointments.find((x) => x.id === id);
      if (!a) return null;
      const doctor = getDoctor(a.doctorId);
      const updated = { ...a, date, time, queueNo: doctor ? queueNoFor(doctor, time) : a.queueNo };
      setAppointments((list) => list.map((x) => (x.id === id ? updated : x)));
      syncQueueForAppointment(updated);
      notify('patient', 'notif.rescheduled', { date, time }, 'appointment');
      return updated;
    },
    [appointments, getDoctor, queueNoFor, setAppointments, syncQueueForAppointment, notify],
  );

  const cancelAppointment = useCallback(
    (id) => {
      const a = appointments.find((x) => x.id === id);
      setAppointments((list) => list.map((x) => (x.id === id ? { ...x, status: 'cancelled' } : x)));
      if (a) {
        syncQueueForAppointment({ ...a, status: 'cancelled' });
        notify('patient', 'notif.cancelled', { date: a.date, time: a.time }, 'appointment');
      }
    },
    [appointments, setAppointments, syncQueueForAppointment, notify],
  );

  const setAppointmentAi = useCallback(
    (id, aiSummary) => setAppointments((list) => list.map((a) => (a.id === id ? { ...a, aiSummary } : a))),
    [setAppointments],
  );

  /* ---------------------------------- queue --------------------------------- */
  const notifyQueuePatient = useCallback(
    (entry, key, vars) => {
      if (entry.patientId) notify('patient', key, vars, 'queue');
    },
    [notify],
  );

  const setQueueStatus = useCallback(
    (entryId, status) => {
      const entry = queue.entries.find((e) => e.id === entryId);
      setQueue((q) => ({ ...q, entries: q.entries.map((e) => (e.id === entryId ? { ...e, status } : e)) }));
      if (entry) {
        if (status === 'in_exam') notifyQueuePatient(entry, 'notif.called', { no: entry.no });
        else notifyQueuePatient(entry, 'notif.statusChanged', { no: entry.no, status: `queueStatus.${status}` });
        if (entry.appointmentId && (status === 'done' || status === 'no_show')) {
          setAppointments((list) =>
            list.map((a) => (a.id === entry.appointmentId ? { ...a, status: status === 'done' ? 'completed' : 'cancelled', noShow: status === 'no_show' } : a)),
          );
        }
      }
    },
    [queue, setQueue, notifyQueuePatient, setAppointments],
  );

  /** Move current in_exam → waiting_pharmacy, then call the next waiting entry. Returns called entry or null. */
  const callNext = useCallback(
    (doctorId) => {
      const mine = queue.entries.filter((e) => e.doctorId === doctorId);
      const next = mine.find((e) => e.status === 'waiting');
      if (!next) return null;
      const current = mine.filter((e) => e.status === 'in_exam');
      setQueue((q) => ({
        ...q,
        entries: q.entries.map((e) => {
          if (current.some((c) => c.id === e.id)) return { ...e, status: 'waiting_pharmacy' };
          if (e.id === next.id) return { ...e, status: 'in_exam' };
          return e;
        }),
      }));
      notifyQueuePatient(next, 'notif.called', { no: next.no });
      current.forEach((c) => notifyQueuePatient(c, 'notif.statusChanged', { no: c.no, status: 'queueStatus.waiting_pharmacy' }));
      return next;
    },
    [queue, setQueue, notifyQueuePatient],
  );

  const delayAll = useCallback(
    (doctorId, minutes) => {
      const waiting = queue.entries.filter((e) => e.doctorId === doctorId && e.status === 'waiting');
      setQueue((q) => ({
        ...q,
        entries: q.entries.map((e) => (e.doctorId === doctorId && e.status === 'waiting' ? { ...e, delay: (e.delay || 0) + minutes } : e)),
      }));
      waiting.forEach((e) => notifyQueuePatient(e, 'notif.delayed', { n: minutes }));
      return waiting.length;
    },
    [queue, setQueue, notifyQueuePatient],
  );

  /* ---------------------------------- staff --------------------------------- */
  const addStaff = useCallback((record) => setStaff((list) => [...list, record]), [setStaff]);
  const removeStaff = useCallback((id) => setStaff((list) => list.filter((s) => s.id !== id || s.seed)), [setStaff]);

  const setNote = useCallback((key, text) => setNotes((all) => ({ ...all, [key]: text })), [setNotes]);

  const value = useMemo(
    () => ({
      today: todayISO(),
      patients,
      appointments,
      queue,
      staff,
      notifications,
      notes,
      queuePrefs,
      setQueuePrefs,
      notify,
      markAllRead,
      dismissNotification,
      registerPatient,
      updatePatient,
      findPatientByPhone,
      getDoctor,
      scheduleFor,
      updateSchedule,
      isHourOpen,
      getDaySlots,
      dayAvailability,
      takenTimes,
      bookAppointment,
      rescheduleAppointment,
      cancelAppointment,
      setAppointmentAi,
      setQueueStatus,
      callNext,
      delayAll,
      addStaff,
      removeStaff,
      setNote,
    }),
    [
      patients, appointments, queue, staff, notifications, notes, queuePrefs, setQueuePrefs, notify, markAllRead,
      dismissNotification, registerPatient, updatePatient, findPatientByPhone, getDoctor, scheduleFor, updateSchedule,
      isHourOpen, getDaySlots, dayAvailability, takenTimes, bookAppointment, rescheduleAppointment, cancelAppointment,
      setAppointmentAi, setQueueStatus, callNext, delayAll, addStaff, removeStaff, setNote,
    ],
  );

  return <CareStoreContext.Provider value={value}>{children}</CareStoreContext.Provider>;
}

export const useCare = () => useContext(CareStoreContext);
