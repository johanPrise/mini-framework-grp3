import type { StorageStrategy } from './storage-strategy';

/** Stockage persistant basé sur `window.localStorage`, sérialisé en JSON. */
export class LocalStorageAdapter implements StorageStrategy {
    /** Retourne la valeur associée à `key`, ou `undefined` si absente ou invalide. */
    async get<T>(key: string): Promise<T | undefined> {
        const raw = localStorage.getItem(key);
        if (raw === null) return undefined;

        try {
            return JSON.parse(raw) as T;
        } catch {
            return undefined;
        }
    }

    /** Enregistre `value` sous `key` (sérialisée en JSON). */
    async set<T>(key: string, value: T): Promise<void> {
        localStorage.setItem(key, JSON.stringify(value));
    }

    /** Supprime la valeur associée à `key`. */
    async remove(key: string): Promise<void> {
        localStorage.removeItem(key);
    }

    /** Supprime toutes les valeurs stockées. */
    async clear(): Promise<void> {
        localStorage.clear();
    }
}
