import { initializeApp as initAdminApp, getApps as getAdminApps } from 'firebase-admin/app';
import { getAuth as getAdminAuth } from 'firebase-admin/auth';
import { getFirestore as getAdminFirestore } from 'firebase-admin/firestore';
import path from 'path';
import fs from 'fs';

function isGenericDefaultDatabase(value: string | undefined | null): boolean {
  if (!value) return true;
  const lower = value.trim().toLowerCase();
  return lower === 'default' || lower === '(default)' || lower === '' || lower === 'undefined' || lower === 'null';
}

export const getFirestoreDatabaseId = (): string => {
  const envVite = (process.env.VITE_FIREBASE_DATABASE_ID || '').trim();
  if (envVite && !isGenericDefaultDatabase(envVite)) {
    return envVite;
  }
  const envServer = (process.env.FIREBASE_DATABASE_ID || '').trim();
  if (envServer && !isGenericDefaultDatabase(envServer)) {
    return envServer;
  }
  try {
    const configPath = path.resolve(process.cwd(), 'firebase-applet-config.json');
    if (fs.existsSync(configPath)) {
      const cfg = JSON.parse(fs.readFileSync(configPath, 'utf8'));
      if (cfg.firestoreDatabaseId && !isGenericDefaultDatabase(cfg.firestoreDatabaseId)) {
        return cfg.firestoreDatabaseId;
      }
    }
  } catch {
    // Ignore error
  }
  const projectId = (process.env.FIREBASE_PROJECT_ID || process.env.GCP_PROJECT || '').trim();
  if (projectId === 'leafy-rush-xvd6f') {
    return 'ai-studio-seeraaitrilingua-18431532-f42a-4a5a-b5b1-c3c0e6b05478';
  }
  return 'ai-studio-seeraaipro-188f006f-0ae2-4038-9a25-d3fa2f67bbfc';
};

const ADMIN_APP_NAME = 'SEERAAI_ADMIN';

export const initializeFirebaseAdmin = () => {
  const apps = getAdminApps();
  const existingApp = apps.find(a => a.name === ADMIN_APP_NAME);
  
  if (!existingApp) {
    try {
      let projectId = process.env.FIREBASE_PROJECT_ID || process.env.GCP_PROJECT;
      if (!projectId) {
        try {
          const configPath = path.resolve(process.cwd(), 'firebase-applet-config.json');
          if (fs.existsSync(configPath)) {
            const cfg = JSON.parse(fs.readFileSync(configPath, 'utf8'));
            projectId = cfg.projectId;
          }
        } catch (e) {
          // Fallback
        }
      }
      initAdminApp(projectId ? { projectId } : {}, ADMIN_APP_NAME);
    } catch (err) {
      console.warn('[Firebase Admin] Initialization warning:', err);
    }
  }
};

export const getSafeAdminAuth = () => {
  initializeFirebaseAdmin();
  const apps = getAdminApps();
  const app = apps.find(a => a.name === ADMIN_APP_NAME) || (apps.length > 0 ? apps[0] : null);
  return app ? getAdminAuth(app) : getAdminAuth();
};

export const getSafeAdminFirestore = () => {
  initializeFirebaseAdmin();
  const apps = getAdminApps();
  const app = apps.find(a => a.name === ADMIN_APP_NAME) || (apps.length > 0 ? apps[0] : null);
  
  if (!app) return null;
  
  const dbId = getFirestoreDatabaseId();
  try {
    if (dbId && !isGenericDefaultDatabase(dbId)) {
      try {
        return getAdminFirestore(app, dbId);
      } catch (namedErr: any) {
        console.warn(`[Firebase Admin] Named database ID '${dbId}' failed, falling back to default database.`);
        return getAdminFirestore(app);
      }
    }
    return getAdminFirestore(app);
  } catch (err: any) {
    console.warn(`[Firebase Admin] Firestore initialization fallback warning:`, err?.message || err);
    return null;
  }
};

export { getAdminAuth, getAdminApps };
