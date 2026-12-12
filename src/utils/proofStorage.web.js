// Payment proofs in the browser, kept in IndexedDB because localStorage is too small.

const STORE = 'proofs';

function openDatabase() {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open('massage_proofs', 1);
    request.onupgradeneeded = () => request.result.createObjectStore(STORE);
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
}

async function run(mode, action) {
  const db = await openDatabase();
  try {
    return await new Promise((resolve, reject) => {
      const transaction = db.transaction(STORE, mode);
      const request = action(transaction.objectStore(STORE));
      transaction.oncomplete = () => resolve(request.result);
      transaction.onerror = () => reject(transaction.error);
      transaction.onabort = () => reject(transaction.error);
    });
  } finally {
    db.close();
  }
}

export async function saveProof(key, asset) {
  const source = asset.file ?? (await (await fetch(asset.uri)).blob());
  // Use the type we validated, not whatever the file claims.
  const blob = new Blob([source], { type: asset.mimeType });
  await run('readwrite', (store) => store.put(blob, key));
}

export async function getProofUri(key) {
  const blob = await run('readonly', (store) => store.get(key));
  return blob ? URL.createObjectURL(blob) : null;
}

export function releaseProofUri(uri) {
  URL.revokeObjectURL(uri);
}

export async function deleteProof(key) {
  await run('readwrite', (store) => store.delete(key));
}

export async function openProof(uri) {
  window.open(uri, '_blank', 'noopener');
}
