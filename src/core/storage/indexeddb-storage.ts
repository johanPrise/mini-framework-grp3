import type { StorageStrategy } from './storage-strategy';

const DB_VERSION = 1;

/** Stockage persistant basé sur IndexedDB. */
export class IndexedDBStorage implements StorageStrategy {
    private dbPromise: Promise<IDBDatabase> | null = null;

    constructor(
        private readonly dbName = 'mini-framework',
        private readonly storeName = 'app-store',
    ) {}

    /** Ouvre (ou crée) la base et son object store, en réutilisant la connexion déjà établie. */
    private openDb(): Promise<IDBDatabase> {
        this.dbPromise ??= new Promise((resolve, reject) => {
            const request = indexedDB.open(this.dbName, DB_VERSION);

            request.onupgradeneeded = () => {
                if (!request.result.objectStoreNames.contains(this.storeName)) {
                    request.result.createObjectStore(this.storeName);
                }
            };
            request.onsuccess = () => resolve(request.result);
            request.onerror = () =>
                reject(request.error ?? new Error(`IndexedDB: ouverture de "${this.dbName}" échouée`));
        });
        return this.dbPromise;
    }

    /** Exécute une opération sur l'object store et attend son résultat. */
    private run<T>(mode: IDBTransactionMode, action: (store: IDBObjectStore) => IDBRequest): Promise<T> {
        return this.openDb().then(
            (db) =>
                new Promise<T>((resolve, reject) => {
                    const store = db.transaction(this.storeName, mode).objectStore(this.storeName);
                    const request = action(store);
                    request.onsuccess = () => resolve(request.result as T);
                    request.onerror = () =>
                        reject(request.error ?? new Error(`IndexedDB: opération sur "${this.storeName}" échouée`));
                }),
        );
    }

    /** Retourne la valeur associée à `key`, ou `undefined` si absente. */
    get<T>(key: string): Promise<T | undefined> {
        return this.run<T | undefined>('readonly', (store) => store.get(key));
    }

    /** Enregistre `value` sous `key`. */
    async set<T>(key: string, value: T): Promise<void> {
        await this.run('readwrite', (store) => store.put(value, key));
    }

    /** Supprime la valeur associée à `key`. */
    async remove(key: string): Promise<void> {
        await this.run('readwrite', (store) => store.delete(key));
    }

    /** Supprime toutes les valeurs stockées. */
    async clear(): Promise<void> {
        await this.run('readwrite', (store) => store.clear());
    }
}
