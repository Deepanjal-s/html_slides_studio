const KEY = 'kiddieSlides_presentations_v1';
let database;
function openDatabase() {
  database ||= new Promise((resolve, reject) => {
    const request = indexedDB.open('slide-studio', 1);
    request.onupgradeneeded = () => request.result.createObjectStore('presentations');
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
  return database;
}
export async function loadPresentations() {
  const db = await openDatabase();
  const value = await new Promise((resolve, reject) => {
    const request = db.transaction('presentations').objectStore('presentations').get(KEY);
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
  if (value) return value;
  const legacy = JSON.parse(localStorage.getItem(KEY) || '[]');
  if (legacy.length) {
    await storePresentations(legacy);
    localStorage.removeItem(KEY);
  }
  return legacy;
}
export async function storePresentations(presentations) {
  const db = await openDatabase();
  await new Promise((resolve, reject) => {
    const transaction = db.transaction('presentations', 'readwrite');
    transaction.objectStore('presentations').put(presentations, KEY);
    transaction.oncomplete = resolve;
    transaction.onerror = () => reject(transaction.error);
    transaction.onabort = () => reject(transaction.error);
  });
}
