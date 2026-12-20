// SeeraAI custom Service Worker handlers loaded by Workbox (generateSW importScripts).
// Preserves deadline reminders, IndexedDB sign-out coordination, and offline notifications
// without conflicting with Workbox precaching or routing.

const swOpenIDBConnections = new Set();
let swSignOutPaused = false;

function registerSwIDBConnection(db) {
  swOpenIDBConnections.add(db);
  db.onversionchange = () => {
    try { db.close(); } catch {}
    swOpenIDBConnections.delete(db);
  };
  db.onclose = () => {
    swOpenIDBConnections.delete(db);
  };
  return db;
}

function closeAllSwIDBConnections() {
  let closed = 0;
  for (const db of Array.from(swOpenIDBConnections)) {
    try {
      db.close();
      closed++;
    } catch {}
    swOpenIDBConnections.delete(db);
  }
  return closed;
}

self.addEventListener('activate', (event) => {
  event.waitUntil(
    self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then((clients) => {
      for (const client of clients) {
        try {
          client.postMessage({ type: 'SEERA_SW_ACTIVATED', version: '4.2.1-PRO' });
        } catch {}
      }
    }).then(() => checkDeadlinesAndNotify())
  );
});

self.addEventListener('sync', (event) => {
  if (swSignOutPaused) return;
  if (event.tag === 'sync-legal-precedents') {
    event.waitUntil(handlePrecedentsSync());
  } else if (event.tag === 'sync-queued-document-edits') {
    event.waitUntil(handleQueuedEditsSync());
  } else if (event.tag === 'sync-hearing-deadlines') {
    event.waitUntil(checkDeadlinesAndNotify());
  }
});

async function checkDeadlinesAndNotify() {
  if (swSignOutPaused) return 0;
  try {
    const deadlines = await getDeadlinesFromIDB();
    const now = Date.now();
    let notificationsShown = 0;

    for (const d of deadlines) {
      if (swSignOutPaused) break;
      const targetTime = new Date(d.deadlineDate).getTime();
      const diffHours = (targetTime - now) / (1000 * 60 * 60);

      if (diffHours > 23 && diffHours <= 25 && !d.notified24h) {
        await showPrecedentNotification({
          title: 'BEELLAMA ARIITII (24 Hours Left)!',
          body: `Galmee: ${d.caseTitle}\nMana Murtii: ${d.courtName}\nBeellamni boru ga'a! Sanada qopheessaa.`,
          tag: `deadline-24h-${d.id}`,
        });
        d.notified24h = true;
        notificationsShown++;
        await saveDeadlineUpdateToIDB(d);
      }
    }
    return notificationsShown;
  } catch (err) {
    console.error('Deadline check error in SW:', err);
    return 0;
  }
}

async function getDeadlinesFromIDB() {
  if (swSignOutPaused) return [];
  return new Promise((resolve) => {
    let request;
    try {
      request = indexedDB.open('SeeraAIOfflineDB');
    } catch {
      return resolve([]);
    }
    request.onsuccess = (event) => {
      const db = registerSwIDBConnection(event.target.result);
      if (swSignOutPaused || !db.objectStoreNames.contains('deadlines')) {
        try { db.close(); } catch {}
        swOpenIDBConnections.delete(db);
        return resolve([]);
      }
      const transaction = db.transaction('deadlines', 'readonly');
      const store = transaction.objectStore('deadlines');
      const getAllRequest = store.getAll();
      let result = [];
      getAllRequest.onsuccess = () => { result = getAllRequest.result || []; };
      transaction.oncomplete = () => {
        try { db.close(); } catch {}
        swOpenIDBConnections.delete(db);
        resolve(result);
      };
      transaction.onerror = () => {
        try { db.close(); } catch {}
        swOpenIDBConnections.delete(db);
        resolve([]);
      };
      transaction.onabort = () => {
        try { db.close(); } catch {}
        swOpenIDBConnections.delete(db);
        resolve([]);
      };
    };
    request.onerror = () => resolve([]);
  });
}

async function saveDeadlineUpdateToIDB(deadline) {
  if (swSignOutPaused) return;
  return new Promise((resolve) => {
    let request;
    try {
      request = indexedDB.open('SeeraAIOfflineDB');
    } catch {
      return resolve();
    }
    request.onsuccess = (event) => {
      const db = registerSwIDBConnection(event.target.result);
      if (swSignOutPaused || !db.objectStoreNames.contains('deadlines')) {
        try { db.close(); } catch {}
        swOpenIDBConnections.delete(db);
        return resolve();
      }
      const transaction = db.transaction('deadlines', 'readwrite');
      const store = transaction.objectStore('deadlines');
      store.put(deadline);
      transaction.oncomplete = () => {
        try { db.close(); } catch {}
        swOpenIDBConnections.delete(db);
        resolve();
      };
      transaction.onerror = () => {
        try { db.close(); } catch {}
        swOpenIDBConnections.delete(db);
        resolve();
      };
      transaction.onabort = () => {
        try { db.close(); } catch {}
        swOpenIDBConnections.delete(db);
        resolve();
      };
    };
    request.onerror = () => resolve();
  });
}

async function handleQueuedEditsSync() {
  if (swSignOutPaused) return;
  try {
    const windowClients = await self.clients.matchAll({ type: 'window', includeUncontrolled: true });
    for (const client of windowClients) {
      client.postMessage({ type: 'SEERA_SYNC_QUEUED_DOCUMENT_EDITS' });
    }
  } catch (err) {
    console.error('Document edits sync error in SW:', err);
  }
}

async function handlePrecedentsSync() {
  if (swSignOutPaused) return;
  try {
    await showPrecedentNotification({
      title: 'Murtiiwwan Seeraa Offline Kuufamaniiru',
      body: 'Sanadoon Murtii Ijoo haaraan offline kuufamaniiru. Intarneeta malee dubbisuu dandeessu.',
      tag: 'precedent-sync-complete',
    });
  } catch (err) {
    console.error('Precedent sync error in SW:', err);
  }
}

async function showPrecedentNotification(options) {
  if (!self.Notification || self.Notification.permission !== 'granted') {
    return;
  }

  const appIconUrl = new URL('pwa-192x192.png', self.registration.scope).href;
  const title = options.title || 'Murtii Haaraa Kuufameera!';
  const notificationOptions = {
    body: options.body || 'Sanadoonni murtii ijoo haaraan offline kuufamaniiru.',
    icon: appIconUrl,
    badge: appIconUrl,
    tag: options.tag || 'precedent-downloaded',
    renotify: true,
  };

  return self.registration.showNotification(title, notificationOptions);
}

self.addEventListener('message', (event) => {
  if (!event.data) return;

  if (event.data.type === 'SKIP_WAITING') {
    self.skipWaiting();
    return;
  }

  if (event.data.type === 'SEERA_PAUSE_SYNC') {
    swSignOutPaused = Boolean(event.data.paused);
    if (swSignOutPaused) {
      closeAllSwIDBConnections();
    }
    if (event.source) {
      try {
        event.source.postMessage({
          type: 'SEERA_SW_ACK_PAUSE',
          correlationId: event.data.correlationId || null,
          paused: swSignOutPaused,
        });
      } catch {}
    }
    return;
  }

  if (event.data.type === 'SEERA_CLOSE_IDB_CONNECTIONS' || event.data.type === 'CLOSE_IDB_CONNECTIONS') {
    swSignOutPaused = true;
    const closedCount = closeAllSwIDBConnections();
    const ackPayload = {
      type: 'SEERA_SW_ACK_CLOSE_IDB',
      correlationId: event.data.correlationId || null,
      closedCount,
    };
    if (event.source) {
      try {
        event.source.postMessage(ackPayload);
      } catch {}
    } else {
      event.waitUntil(
        self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then((windowClients) => {
          for (const client of windowClients) {
            try { client.postMessage(ackPayload); } catch {}
          }
        })
      );
    }
    return;
  }

  if (event.data.type === 'CHECK_DEADLINES') {
    event.waitUntil(checkDeadlinesAndNotify());
    return;
  }

  if (event.data.type === 'NOTIFY_PRECEDENTS_DOWNLOADED') {
    const { count, precedentTitles, customTitle, customBody } = event.data;
    const title =
      customTitle ||
      (count > 1 ? `Murtiiwwan Ijoo ${count} Offline Kuufamaniiru!` : 'Murtii Ijoo Haaraa Kuufameera!');
    const body =
      customBody ||
      (count > 1
        ? `Sanadoon Murtii Ijoo ${count} milkaa'inaan offline kuufamaniiru. Intarneeta malee dubbisuu dandeessu.`
        : `Sanadni "${precedentTitles?.[0] || 'Murtii Seeraa'}" offline kuufameera.`);

    event.waitUntil(
      showPrecedentNotification({
        title,
        body,
        tag: 'precedents-offline-cached-' + Date.now(),
      })
    );
  }

  if (event.data.type === 'NOTIFY_EDITS_SYNCED') {
    const { count } = event.data;
    event.waitUntil(
      showPrecedentNotification({
        title: "Gulaalliin Sanadaa Sync Ta'eera!",
        body: `Gulaalliin sanadoota seeraa ${count || ''} offline qindeeffamee ture milkaa'inaan kuusaa keessaniin wal simateera.`,
        tag: 'doc-edits-synced-' + Date.now(),
      })
    );
  }
});

self.addEventListener('notificationclick', (event) => {
  event.notification.close();
  const appScopeUrl = new URL(self.registration.scope);
  let targetUrl = appScopeUrl;
  try {
    const notificationUrl = event.notification.data?.url;
    if (notificationUrl) {
      const candidateUrl = new URL(notificationUrl, appScopeUrl);
      if (candidateUrl.origin === appScopeUrl.origin && candidateUrl.pathname.startsWith(appScopeUrl.pathname)) {
        targetUrl = candidateUrl;
      }
    }
  } catch (err) {
    console.warn('Invalid notification destination; opening the app root.', err);
  }

  event.waitUntil(
    self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then((windowClients) => {
      for (const client of windowClients) {
        if ('focus' in client) {
          try {
            client.postMessage({
              type: 'SEERA_NAVIGATE_TAB',
              tab: targetUrl.searchParams.get('tab') || 'calendar',
            });
          } catch {}
          return client.focus();
        }
      }
      if (self.clients.openWindow) {
        return self.clients.openWindow(targetUrl.href);
      }
    })
  );
});
