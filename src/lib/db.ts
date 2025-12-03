import { openDB, type DBSchema } from 'idb';

interface CalculatorDB extends DBSchema {
  media: {
    key: string;
    value: Blob;
  };
}

const DB_NAME = 'calc-system-cache'; // Disguised name
const STORE_NAME = 'media';

const dbPromise = openDB<CalculatorDB>(DB_NAME, 1, {
  upgrade(db) {
    if (!db.objectStoreNames.contains(STORE_NAME)) {
        db.createObjectStore(STORE_NAME);
    }
  },
});

export const saveMedia = async (blob: Blob): Promise<string> => {
  const id = crypto.randomUUID();
  const db = await dbPromise;
  await db.put(STORE_NAME, blob, id);
  return id;
};

export const getMedia = async (id: string): Promise<Blob | undefined> => {
  const db = await dbPromise;
  return db.get(STORE_NAME, id);
};

export const getAllMediaKeys = async (): Promise<string[]> => {
    const db = await dbPromise;
    return db.getAllKeys(STORE_NAME);
}
