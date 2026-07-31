import type { StorageStrategy } from './storage-strategy';

/** Stockage en mémoire ; les données sont perdues au rechargement de la page. */
export class VolatileStorage implements StorageStrategy {
    private readonly data = new Map<string, unknown>();

    /** Retourne la valeur associée à `key`, ou `undefined` si absente. */
    async get<T>(key: string): Promise<T | undefined> {
        return this.data.get(key) as T | undefined;
    }

    /** Enregistre `value` sous `key`. */
    async set<T>(key: string, value: T): Promise<void> {
        this.data.set(key, value);
    }

    /** Supprime la valeur associée à `key`. */
    async remove(key: string): Promise<void> {
        this.data.delete(key);
    }

    /** Supprime toutes les valeurs stockées. */
    async clear(): Promise<void> {
        this.data.clear();
    }
}
