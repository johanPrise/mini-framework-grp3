/** Contrat commun à toute stratégie de stockage clé/valeur (Strategy pattern). */
export interface StorageStrategy {
    /** Retourne la valeur associée à `key`, ou `undefined` si absente. */
    get<T>(key: string): Promise<T | undefined>;

    /** Enregistre `value` sous `key`. */
    set<T>(key: string, value: T): Promise<void>;

    /** Supprime la valeur associée à `key`. */
    remove(key: string): Promise<void>;

    /** Supprime toutes les valeurs stockées. */
    clear(): Promise<void>;
}
