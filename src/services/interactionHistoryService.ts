import { collection, deleteDoc, doc, getDocs, limit, orderBy, query, serverTimestamp, setDoc, where } from 'firebase/firestore';
import type { Language } from '../i18n/translations';
import { extractTrilingualSeparatedVersions, normalizeSelectedOutputLanguages } from '../shared/trilingualParser';
import { detectDocumentLanguage } from '../utils/languageDetect';
import { auth, db } from './firebase';
import { isWriteLocked, trackInFlightWrite } from './signOutSafetyService';
import { getCurrentUserEmail, getCurrentUserKey, getUserScopedKey } from './storage';

export type InteractionModule =
  | 'create'
  | 'explain_law'
  | 'translate'
  | 'social_media'
  | 'document_analysis'
  | 'legal_qa';

export interface LegalInteractionHistoryEntry {
  id: string;
  userId: string;
  userEmail?: string;
  module: InteractionModule;
  title: string;
  prompt: string;
  inputLanguage: Language;
  selectedOutputLanguages: Language[];
  outputSelectionMode: 'single' | 'all_3';
  content: string;
  separatedVersions?: {
    om?: string;
    am?: string;
    en?: string;
  };
  tags?: string[];
  modelUsed?: string;
  createdAt: string;
  firestoreSynced?: boolean;
}

export interface RecordInteractionHistoryInput {
  module: InteractionModule;
  title: string;
  prompt: string;
  inputLanguage?: Language;
  selectedOutputLanguages: Language[] | 'all';
  outputSelectionMode?: 'single' | 'all_3';
  content: string;
  separatedVersions?: {
    om?: string;
    am?: string;
    en?: string;
  };
  tags?: string[];
  modelUsed?: string;
}

const HISTORY_STORAGE_BASE_KEY = 'seera_ai_interaction_history';
const MAX_LOCAL_HISTORY_ITEMS = 150;
const INTERACTION_HISTORY_EVENT = 'seera_interaction_history_updated';

function getStorage(): Storage | null {
  try {
    if (typeof localStorage !== 'undefined') return localStorage;
  } catch {
    // Ignore storage access errors
  }
  return null;
}

function notifyInteractionHistoryChange(): void {
  try {
    if (typeof window !== 'undefined' && typeof window.dispatchEvent === 'function') {
      window.dispatchEvent(new CustomEvent(INTERACTION_HISTORY_EVENT));
    }
  } catch {
    // Ignore dispatch errors
  }
}

function getHistoryStorageKey(): string {
  return getUserScopedKey(HISTORY_STORAGE_BASE_KEY);
}

export function getInteractionHistory(): LegalInteractionHistoryEntry[] {
  const store = getStorage();
  if (!store) return [];
  try {
    const raw = store.getItem(getHistoryStorageKey());
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed
      .filter((item): item is LegalInteractionHistoryEntry => Boolean(item && item.id && item.createdAt))
      .sort((a, b) => (b.createdAt || '').localeCompare(a.createdAt || ''));
  } catch {
    return [];
  }
}

function persistLocalHistory(entries: LegalInteractionHistoryEntry[]): void {
  const store = getStorage();
  if (!store) return;
  try {
    store.setItem(getHistoryStorageKey(), JSON.stringify(entries.slice(0, MAX_LOCAL_HISTORY_ITEMS)));
    notifyInteractionHistoryChange();
  } catch (err) {
    // Trim oldest entries if storage quota is tight
    try {
      store.setItem(getHistoryStorageKey(), JSON.stringify(entries.slice(0, 40)));
      notifyInteractionHistoryChange();
    } catch {
      console.warn('[InteractionHistory] Failed to persist local history:', err);
    }
  }
}

function canSyncHistoryToFirestore(): { allowed: boolean; uid: string; email: string } {
  try {
    const user = auth?.currentUser;
    if (!user?.uid || user.isAnonymous || !user.emailVerified) {
      return { allowed: false, uid: '', email: '' };
    }
    if (typeof navigator !== 'undefined' && !navigator.onLine) {
      return { allowed: false, uid: user.uid, email: user.email || '' };
    }
    return { allowed: true, uid: user.uid, email: user.email || '' };
  } catch {
    return { allowed: false, uid: '', email: '' };
  }
}

async function syncEntryToFirestore(entry: LegalInteractionHistoryEntry): Promise<boolean> {
  const syncInfo = canSyncHistoryToFirestore();
  if (!syncInfo.allowed) return false;
  try {
    const docRef = doc(db, 'user_documents', entry.id);
    await setDoc(
      docRef,
      {
        id: entry.id,
        recordKind: 'interaction_history',
        userId: syncInfo.uid,
        userEmail: syncInfo.email || entry.userEmail || '',
        module: entry.module,
        title: entry.title,
        prompt: entry.prompt.slice(0, 8000),
        inputLanguage: entry.inputLanguage,
        selectedOutputLanguages: entry.selectedOutputLanguages,
        outputSelectionMode: entry.outputSelectionMode,
        content: entry.content.slice(0, 45000),
        ...(entry.separatedVersions ? { separatedVersions: entry.separatedVersions } : {}),
        ...(entry.tags ? { tags: entry.tags } : {}),
        ...(entry.modelUsed ? { modelUsed: entry.modelUsed } : {}),
        createdAt: entry.createdAt,
        updatedAt: serverTimestamp(),
      },
      { merge: true }
    );
    return true;
  } catch (err) {
    console.warn('[InteractionHistory] Firestore sync skipped/failed:', err);
    return false;
  }
}

export function recordInteractionHistory(
  input: RecordInteractionHistoryInput
): LegalInteractionHistoryEntry | null {
  if (isWriteLocked()) {
    return null;
  }
  const trimmedContent = (input.content || '').trim();
  if (!trimmedContent) {
    return null;
  }

  const detectedInput =
    input.inputLanguage ||
    detectDocumentLanguage(`${input.title || ''}\n${(input.prompt || '').slice(0, 2000)}`).language;

  const normalizedSelection = normalizeSelectedOutputLanguages(
    input.selectedOutputLanguages,
    detectedInput
  );
  const outputSelectionMode: 'single' | 'all_3' =
    input.outputSelectionMode || normalizedSelection.mode;

  const separatedVersions = extractTrilingualSeparatedVersions(
    trimmedContent,
    input.separatedVersions
  );

  const entry: LegalInteractionHistoryEntry = {
    id: `hist_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`,
    userId: getCurrentUserKey(),
    userEmail: getCurrentUserEmail() || undefined,
    module: input.module,
    title: (input.title || 'Legal Interaction').trim().slice(0, 140),
    prompt: (input.prompt || '').trim(),
    inputLanguage: detectedInput,
    selectedOutputLanguages:
      outputSelectionMode === 'all_3' ? ['om', 'am', 'en'] : normalizedSelection.languages,
    outputSelectionMode,
    content: trimmedContent,
    ...(Object.keys(separatedVersions).length > 0 ? { separatedVersions } : {}),
    tags: Array.from(new Set((input.tags || []).filter(Boolean))),
    ...(input.modelUsed ? { modelUsed: input.modelUsed } : {}),
    createdAt: new Date().toISOString(),
    firestoreSynced: false,
  };

  const current = getInteractionHistory();
  const next = [entry, ...current].slice(0, MAX_LOCAL_HISTORY_ITEMS);
  persistLocalHistory(next);

  const syncPromise = syncEntryToFirestore(entry).then((synced) => {
    if (synced && !isWriteLocked()) {
      const latest = getInteractionHistory().map((item) =>
        item.id === entry.id ? { ...item, firestoreSynced: true } : item
      );
      persistLocalHistory(latest);
    }
  });
  trackInFlightWrite('interactionHistory:sync', syncPromise);

  return entry;
}

export async function loadInteractionHistoryAsync(): Promise<LegalInteractionHistoryEntry[]> {
  const local = getInteractionHistory();
  const syncInfo = canSyncHistoryToFirestore();
  if (!syncInfo.allowed) {
    return local;
  }

  try {
    const q = query(
      collection(db, 'user_documents'),
      where('userId', '==', syncInfo.uid),
      where('recordKind', '==', 'interaction_history'),
      orderBy('createdAt', 'desc'),
      limit(100)
    );
    const snap = await getDocs(q);
    if (snap.empty) {
      return local;
    }

    const byId = new Map<string, LegalInteractionHistoryEntry>();
    for (const item of local) {
      byId.set(item.id, item);
    }
    snap.forEach((docSnap) => {
      const d = docSnap.data() as Record<string, any>;
      if (!d || !d.id || !d.content) return;
      const normalizedSelection = normalizeSelectedOutputLanguages(
        d.selectedOutputLanguages,
        d.inputLanguage || 'om'
      );
      const merged: LegalInteractionHistoryEntry = {
        id: String(d.id),
        userId: String(d.userId || syncInfo.uid),
        userEmail: typeof d.userEmail === 'string' ? d.userEmail : undefined,
        module: (d.module || 'legal_qa') as InteractionModule,
        title: String(d.title || 'Legal Interaction'),
        prompt: String(d.prompt || ''),
        inputLanguage: (d.inputLanguage === 'om' || d.inputLanguage === 'am' || d.inputLanguage === 'en'
          ? d.inputLanguage
          : 'om') as Language,
        selectedOutputLanguages: normalizedSelection.languages,
        outputSelectionMode: d.outputSelectionMode === 'all_3' ? 'all_3' : normalizedSelection.mode,
        content: String(d.content),
        separatedVersions: extractTrilingualSeparatedVersions(String(d.content), d.separatedVersions),
        tags: Array.isArray(d.tags) ? d.tags : undefined,
        modelUsed: typeof d.modelUsed === 'string' ? d.modelUsed : undefined,
        createdAt: String(d.createdAt || new Date().toISOString()),
        firestoreSynced: true,
      };
      byId.set(merged.id, merged);
    });

    const combined = Array.from(byId.values()).sort((a, b) =>
      (b.createdAt || '').localeCompare(a.createdAt || '')
    );
    if (!isWriteLocked()) {
      persistLocalHistory(combined);
    }
    return combined;
  } catch (err) {
    console.warn('[InteractionHistory] Remote history load fallback to local:', err);
    return local;
  }
}

export function deleteInteractionHistoryEntry(id: string): void {
  if (isWriteLocked()) return;
  const current = getInteractionHistory();
  const next = current.filter((item) => item.id !== id);
  persistLocalHistory(next);

  const syncInfo = canSyncHistoryToFirestore();
  if (syncInfo.allowed) {
    trackInFlightWrite(
      'interactionHistory:delete',
      deleteDoc(doc(db, 'user_documents', id)).catch((err) => {
        console.warn('[InteractionHistory] Remote delete skipped:', err);
      })
    );
  }
}

export function clearInteractionHistory(): void {
  if (isWriteLocked()) return;
  persistLocalHistory([]);
}

export function subscribeInteractionHistory(callback: () => void): () => void {
  if (typeof window === 'undefined') return () => {};
  const handler = () => callback();
  window.addEventListener(INTERACTION_HISTORY_EVENT, handler);
  return () => {
    window.removeEventListener(INTERACTION_HISTORY_EVENT, handler);
  };
}
