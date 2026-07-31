/**
 * Stratégie de stockage commune (Strategy pattern). Toutes les opérations sont asynchrones
 * et renvoient des Promesses, pour uniformiser un backend synchrone (Map, localStorage) et
 * un backend nativement asynchrone (IndexedDB) derrière une seule interface.
 */
export interface StorageStrategy {
    /** Récupère une valeur par sa clé, ou `undefined` si elle n'existe pas. */
    get<T>(key: string): Promise<T | undefined>;
    /** Enregistre une valeur sous une clé. */
    set<T>(key: string, value: T): Promise<void>;
    /** Supprime une clé. */
    remove(key: string): Promise<void>;
    /** Vide entièrement le stockage. */
    clear(): Promise<void>;
}

/** Stockage en mémoire volatile (Map) : perdu au rechargement de la page. Utile en dev/tests. */
export class VolatileStorage implements StorageStrategy {
    private readonly store = new Map<string, unknown>();

    async get<T>(key: string): Promise<T | undefined> {
        return this.store.get(key) as T | undefined;
    }

    async set<T>(key: string, value: T): Promise<void> {
        this.store.set(key, value);
    }

    async remove(key: string): Promise<void> {
        this.store.delete(key);
    }

    async clear(): Promise<void> {
        this.store.clear();
    }
}

/** Stockage persistant via l'API `localStorage` du navigateur (sérialisation JSON). */
export class LocalStorageAdapter implements StorageStrategy {
    constructor(private readonly namespace: string = 'app') {}

    private namespacedKey(key: string): string {
        return `${this.namespace}:${key}`;
    }

    async get<T>(key: string): Promise<T | undefined> {
        const raw = localStorage.getItem(this.namespacedKey(key));
        if (raw === null) {
            return undefined;
        }

        try {
            return JSON.parse(raw) as T;
        } catch {
            // Valeur corrompue (écriture externe, format d'une version précédente) : on la
            // traite comme absente plutôt que de faire échouer tout le démarrage.
            return undefined;
        }
    }

    async set<T>(key: string, value: T): Promise<void> {
        localStorage.setItem(this.namespacedKey(key), JSON.stringify(value));
    }

    async remove(key: string): Promise<void> {
        localStorage.removeItem(this.namespacedKey(key));
    }

    async clear(): Promise<void> {
        const prefix = `${this.namespace}:`;
        for (const storageKey of Object.keys(localStorage)) {
            if (storageKey.startsWith(prefix)) {
                localStorage.removeItem(storageKey);
            }
        }
    }
}

/** Stockage persistant via IndexedDB, adapté aux gros volumes de données. */
export class IndexedDBStorage implements StorageStrategy {
    private dbPromise: Promise<IDBDatabase> | null = null;

    constructor(
        private readonly dbName: string = 'app-db',
        private readonly storeName: string = 'kv',
    ) {}

    private openDb(): Promise<IDBDatabase> {
        if (!this.dbPromise) {
            this.dbPromise = new Promise((resolve, reject) => {
                const request = indexedDB.open(this.dbName, 1);
                request.onupgradeneeded = () => {
                    request.result.createObjectStore(this.storeName);
                };
                request.onsuccess = () => resolve(request.result);
                request.onerror = () => reject(request.error);
            });
        }
        return this.dbPromise;
    }

    private async withStore<T>(
        mode: IDBTransactionMode,
        run: (store: IDBObjectStore) => IDBRequest,
    ): Promise<T> {
        const db = await this.openDb();
        return new Promise<T>((resolve, reject) => {
            const tx = db.transaction(this.storeName, mode);
            const store = tx.objectStore(this.storeName);
            const request = run(store);
            request.onsuccess = () => resolve(request.result as T);
            request.onerror = () => reject(request.error);
        });
    }

    async get<T>(key: string): Promise<T | undefined> {
        return this.withStore<T | undefined>('readonly', (store) => store.get(key));
    }

    async set<T>(key: string, value: T): Promise<void> {
        await this.withStore<void>('readwrite', (store) => store.put(value, key));
    }

    async remove(key: string): Promise<void> {
        await this.withStore<void>('readwrite', (store) => store.delete(key));
    }

    async clear(): Promise<void> {
        await this.withStore<void>('readwrite', (store) => store.clear());
    }
}