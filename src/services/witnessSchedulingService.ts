import { db } from './firebase';
import { getCurrentInstitutionId } from './storage';
import { collection, getDocs, doc, setDoc, deleteDoc, query, where } from 'firebase/firestore';

export type WitnessType = 'eyewitness' | 'expert' | 'character' | 'police' | 'victim' | 'defense_witness' | 'other';
export type WitnessStatus = 'scheduled' | 'subpoenaed' | 'confirmed' | 'excused' | 'completed' | 'no_show';

export interface WitnessSlot {
  id: string;
  institutionId?: string;
  caseNumber: string;
  caseTitle: string;
  witnessName: string;
  witnessPhone: string;
  witnessEmail: string;
  witnessType: WitnessType;
  availabilityDate: string; // YYYY-MM-DD
  timeSlot: string; // e.g. "09:30 AM - 10:30 AM"
  courtroom: string;
  benchJudge?: string;
  status: WitnessStatus;
  notes?: string;
  reminderSent: boolean;
  lastReminderAt?: string;
  reminderChannel?: 'sms' | 'email' | 'both';
  createdAt: string;
  updatedAt: string;
}

const LOCAL_STORAGE_KEY = 'seera_witness_schedules_cache';

const LEGACY_MOCK_SLOT_IDS = new Set(['wit-101', 'wit-102', 'wit-103']);

export function getWitnessSlotsFromCache(): WitnessSlot[] {
  try {
    const raw = localStorage.getItem(LOCAL_STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed)) {
        return parsed.filter(
          (slot: WitnessSlot) => slot && typeof slot.id === 'string' && !LEGACY_MOCK_SLOT_IDS.has(slot.id)
        );
      }
    }
  } catch (e) {
    console.warn('[witnessSchedulingService] Local read cache failed:', e);
  }
  return [];
}

export function saveWitnessSlotsToCache(slots: WitnessSlot[]) {
  try {
    localStorage.setItem(LOCAL_STORAGE_KEY, JSON.stringify(slots));
    window.dispatchEvent(new CustomEvent('seera_witness_slots_updated'));
  } catch (e) {
    console.warn('[witnessSchedulingService] Local write cache failed:', e);
  }
}

export async function fetchWitnessSlots(caseNumber?: string): Promise<WitnessSlot[]> {
  const cached = getWitnessSlotsFromCache();
  const institutionId = getCurrentInstitutionId();
  
  if (db && institutionId) {
    try {
      const colRef = collection(db, 'witness_schedules');
      const q = caseNumber
        ? query(colRef, where('institutionId', '==', institutionId), where('caseNumber', '==', caseNumber))
        : query(colRef, where('institutionId', '==', institutionId));
      const snap = await getDocs(q);
      if (!snap.empty) {
        const firestoreSlots: WitnessSlot[] = snap.docs.map(doc => doc.data() as WitnessSlot);
        saveWitnessSlotsToCache(firestoreSlots);
        return caseNumber ? firestoreSlots.filter(s => s.caseNumber === caseNumber) : firestoreSlots;
      }
    } catch (e) {
      console.info('[witnessSchedulingService] Firestore offline fallback to cache');
    }
  }

  if (caseNumber) {
    return cached.filter(s => s.caseNumber.toLowerCase().includes(caseNumber.toLowerCase()));
  }
  return cached;
}

export async function createOrUpdateWitnessSlot(slot: Omit<WitnessSlot, 'id' | 'createdAt' | 'updatedAt'> & { id?: string }): Promise<WitnessSlot> {
  const allSlots = getWitnessSlotsFromCache();
  const nowStr = new Date().toISOString().replace('T', ' ').substring(0, 16);
  const institutionId = slot.institutionId || getCurrentInstitutionId() || 'inst_gurbicha_woreda_first';
  
  const slotId = slot.id || `wit-${Date.now()}`;
  const existingIdx = allSlots.findIndex(s => s.id === slotId);

  const fullSlot: WitnessSlot = {
    ...slot,
    institutionId,
    id: slotId,
    reminderSent: slot.reminderSent ?? false,
    createdAt: existingIdx >= 0 ? allSlots[existingIdx].createdAt : nowStr,
    updatedAt: nowStr,
  };

  if (existingIdx >= 0) {
    allSlots[existingIdx] = fullSlot;
  } else {
    allSlots.unshift(fullSlot);
  }

  saveWitnessSlotsToCache(allSlots);

  if (db) {
    try {
      await setDoc(doc(db, 'witness_schedules', slotId), fullSlot, { merge: true });
    } catch (e) {
      console.warn('[witnessSchedulingService] Firestore sync failed, cached locally');
    }
  }

  return fullSlot;
}

export async function deleteWitnessSlot(slotId: string): Promise<boolean> {
  const allSlots = getWitnessSlotsFromCache().filter(s => s.id !== slotId);
  saveWitnessSlotsToCache(allSlots);

  if (db) {
    try {
      await deleteDoc(doc(db, 'witness_schedules', slotId));
    } catch (e) {
      console.warn('[witnessSchedulingService] Firestore delete failed:', e);
    }
  }
  return true;
}

export async function updateWitnessSlotStatus(slotId: string, status: WitnessStatus): Promise<WitnessSlot | null> {
  const allSlots = getWitnessSlotsFromCache();
  const idx = allSlots.findIndex(s => s.id === slotId);
  if (idx === -1) return null;

  allSlots[idx].status = status;
  allSlots[idx].updatedAt = new Date().toISOString().replace('T', ' ').substring(0, 16);
  saveWitnessSlotsToCache(allSlots);

  if (db) {
    try {
      await setDoc(doc(db, 'witness_schedules', slotId), { status, updatedAt: allSlots[idx].updatedAt }, { merge: true });
    } catch (e) {
      console.warn('[witnessSchedulingService] Firestore update status failed');
    }
  }

  return allSlots[idx];
}

export interface WitnessReminderResult {
  success: boolean;
  message: string;
  timestamp: string;
  smsHref?: string;
  mailtoHref?: string;
  noticeText?: string;
}

export async function sendWitnessAutomatedReminder(
  slotId: string,
  channel: 'sms' | 'email' | 'both' = 'both'
): Promise<WitnessReminderResult> {
  const allSlots = getWitnessSlotsFromCache();
  const idx = allSlots.findIndex(s => s.id === slotId);
  if (idx === -1) {
    return { success: false, message: 'Witness slot not found', timestamp: '' };
  }

  const slot = allSlots[idx];
  const nowStr = new Date().toISOString().replace('T', ' ').substring(0, 16);

  slot.reminderSent = true;
  slot.lastReminderAt = nowStr;
  slot.reminderChannel = channel;
  allSlots[idx] = slot;
  saveWitnessSlotsToCache(allSlots);

  if (db) {
    try {
      await setDoc(doc(db, 'witness_schedules', slotId), {
        reminderSent: true,
        lastReminderAt: nowStr,
        reminderChannel: channel,
      }, { merge: true });
    } catch (e) {
      console.warn('[witnessSchedulingService] Firestore reminder update failed');
    }
  }

  const noticeText = `Waamicha Ragaa (Witness Summons): ${slot.witnessName}, Galmee ${slot.caseNumber}${slot.caseTitle ? ` (${slot.caseTitle})` : ''} irratti Guyyaa ${slot.availabilityDate} Sa'aatii ${slot.timeSlot} Mana Murtii ${slot.courtroom} tti akka dhiyaattan ni beeksifama.`;
  const cleanPhone = (slot.witnessPhone || '').trim();
  const cleanEmail = (slot.witnessEmail || '').trim();
  const smsHref = cleanPhone
    ? `sms:${encodeURIComponent(cleanPhone)}?body=${encodeURIComponent(noticeText)}`
    : undefined;
  const mailtoHref = cleanEmail
    ? `mailto:${encodeURIComponent(cleanEmail)}?subject=${encodeURIComponent(`Waamicha Ragaa - Galmee ${slot.caseNumber}`)}&body=${encodeURIComponent(noticeText)}`
    : undefined;

  const targetSummary = [cleanPhone, cleanEmail].filter(Boolean).join(' / ') || 'contact not set';
  const dispatchNote = (smsHref || mailtoHref)
    ? `Summons notice logged for ${slot.witnessName} (${targetSummary}). Use SMS/Email links to send via your device.`
    : `Summons notice logged for ${slot.witnessName}. Add a phone number or email to launch SMS/Email.`;

  return {
    success: true,
    message: dispatchNote,
    timestamp: nowStr,
    smsHref,
    mailtoHref,
    noticeText,
  };
}

export async function batchImportWitnessesFromCsv(records: Array<Partial<WitnessSlot>>): Promise<number> {
  const currentSlots = getWitnessSlotsFromCache();
  const nowStr = new Date().toISOString().replace('T', ' ').substring(0, 16);
  const importedSlots: WitnessSlot[] = [];

  for (let i = 0; i < records.length; i++) {
    const r = records[i];
    if (!r.witnessName || !r.witnessName.trim()) continue;

    const uidPart = typeof crypto !== 'undefined' && crypto.randomUUID
      ? crypto.randomUUID().slice(0, 6)
      : `${Date.now().toString(36)}-${i}`;

    const newSlot: WitnessSlot = {
      id: `wit-csv-${Date.now()}-${i}-${uidPart}`,
      caseNumber: r.caseNumber?.trim() || 'UNASSIGNED',
      caseTitle: r.caseTitle?.trim() || 'CSV Imported Witness Record',
      witnessName: r.witnessName.trim(),
      witnessPhone: r.witnessPhone?.trim() || '',
      witnessEmail: r.witnessEmail?.trim() || '',
      witnessType: (r.witnessType as WitnessType) || 'eyewitness',
      availabilityDate: r.availabilityDate?.trim() || new Date().toISOString().slice(0, 10),
      timeSlot: r.timeSlot?.trim() || '09:00 AM - 10:30 AM',
      courtroom: r.courtroom?.trim() || 'Dhaddacha 1',
      status: (r.status as WitnessStatus) || 'scheduled',
      notes: r.notes?.trim() || 'Imported from CSV',
      reminderSent: false,
      createdAt: nowStr,
      updatedAt: nowStr,
    };

    importedSlots.push(newSlot);
    if (db) {
      try {
        await setDoc(doc(db, 'witness_schedules', newSlot.id), newSlot, { merge: true });
      } catch (e) {
        console.warn('[witnessSchedulingService] Firestore CSV batch sync failed for', newSlot.id);
      }
    }
  }

  if (importedSlots.length > 0) {
    const updated = [...importedSlots, ...currentSlots];
    saveWitnessSlotsToCache(updated);
  }

  return importedSlots.length;
}
