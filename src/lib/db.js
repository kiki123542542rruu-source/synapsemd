// IndexedDB persistence layer for SynapseMD — built to handle thousands of
// custom cases, compressed medical images, SM-2 review queues, and highlights
// with zero backend cost. Falls back gracefully to localStorage if IDB is blocked.

const DB_NAME = 'synapsemd_db';
const DB_VERSION = 1;
const STORE_KV = 'kv';
const FALLBACK_KEY = 'synapsemd_fallback_v2';

let dbPromise = null;

function openDB() {
  if (dbPromise) return dbPromise;
  dbPromise = new Promise((resolve) => {
    if (typeof indexedDB === 'undefined') {
      resolve(null);
      return;
    }
    try {
      const req = indexedDB.open(DB_NAME, DB_VERSION);
      req.onupgradeneeded = (e) => {
        const db = e.target.result;
        if (!db.objectStoreNames.contains(STORE_KV)) {
          db.createObjectStore(STORE_KV);
        }
      };
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => resolve(null);
    } catch {
      resolve(null);
    }
  });
  return dbPromise;
}

export async function idbGet(key, fallback = null) {
  const db = await openDB();
  if (!db) {
    try {
      const all = JSON.parse(localStorage.getItem(FALLBACK_KEY) || '{}');
      return key in all ? all[key] : fallback;
    } catch {
      return fallback;
    }
  }
  return new Promise((resolve) => {
    try {
      const tx = db.transaction(STORE_KV, 'readonly');
      const req = tx.objectStore(STORE_KV).get(key);
      req.onsuccess = () => resolve(req.result !== undefined ? req.result : fallback);
      req.onerror = () => resolve(fallback);
    } catch {
      resolve(fallback);
    }
  });
}

export async function idbSet(key, value) {
  const db = await openDB();
  if (!db) {
    try {
      const all = JSON.parse(localStorage.getItem(FALLBACK_KEY) || '{}');
      all[key] = value;
      localStorage.setItem(FALLBACK_KEY, JSON.stringify(all));
    } catch {
      // Ignore quota errors in restricted browsers
    }
    return;
  }
  return new Promise((resolve) => {
    try {
      const tx = db.transaction(STORE_KV, 'readwrite');
      tx.objectStore(STORE_KV).put(value, key);
      tx.oncomplete = () => resolve(true);
      tx.onerror = () => resolve(false);
    } catch {
      resolve(false);
    }
  });
}

export async function idbClearAll() {
  const db = await openDB();
  if (!db) {
    localStorage.removeItem(FALLBACK_KEY);
    return;
  }
  return new Promise((resolve) => {
    try {
      const tx = db.transaction(STORE_KV, 'readwrite');
      tx.objectStore(STORE_KV).clear();
      tx.oncomplete = () => resolve(true);
      tx.onerror = () => resolve(false);
    } catch {
      resolve(false);
    }
  });
}

// Client-side image compression for ECGs, CXRs, smears & histology stored in IndexedDB
export function compressImageFile(file, maxWidth = 1100, quality = 0.8) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const img = new Image();
      img.onload = () => {
        const scale = img.width > maxWidth ? maxWidth / img.width : 1;
        const canvas = document.createElement('canvas');
        canvas.width = Math.round(img.width * scale);
        canvas.height = Math.round(img.height * scale);
        const ctx = canvas.getContext('2d');
        ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
        const out = canvas.toDataURL('image/jpeg', quality);
        resolve(out);
      };
      img.onerror = () => reject(new Error('Could not decode image'));
      img.src = reader.result;
    };
    reader.onerror = () => reject(new Error('Could not read file'));
    reader.readAsDataURL(file);
  });
}

export const defaultAnswer = () => ({
  selected: null,
  submitted: false,
  confidence: null,
  errTag: null,
  note: '',
  struck: [],
  flagged: false,
  highlights: [],
  attempts: 0,
  lastCorrect: null,
  sm2: null,
});

export async function loadAppData() {
  const [answers, customQuestions, prefs] = await Promise.all([
    idbGet('answers', {}),
    idbGet('customQuestions', []),
    idbGet('prefs', {}),
  ]);
  return {
    answers: answers || {},
    customQuestions: Array.isArray(customQuestions) ? customQuestions : [],
    prefs: prefs || {},
  };
}
