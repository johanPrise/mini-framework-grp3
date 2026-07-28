import type { StorageStrategy } from './storage-strategy';
import { VolatileStorage } from './volatile-storage';

/** Point d'accès unique à l'état applicatif, déléguant la persistance à une StorageStrategy (Singleton + Strategy). */
export class AppStore {
    private static instance?: AppStore;
    private strategy: StorageStrategy;

    private constructor(strategy: StorageStrategy) {
        this.strategy = strategy;
    }

    /** Retourne l'instance unique, créée avec un VolatileStorage par défaut si nécessaire. */
    static getInstance(): AppStore {
        AppStore.instance ??= new AppStore(new VolatileStorage());
        return AppStore.instance;
    }

    /** Remplace la stratégie de stockage utilisée (ex: passer de VolatileStorage à IndexedDBStorage). */
    setStrategy(strategy: StorageStrategy): void {
        this.strategy = strategy;
    }

    /** Retourne la valeur associée à `key`, ou `undefined` si absente. */
    get<T>(key: string): Promise<T | undefined> {
        return this.strategy.get<T>(key);
    }

    /** Enregistre `value` sous `key`. */
    set<T>(key: string, value: T): Promise<void> {
        return this.strategy.set(key, value);
    }

    /** Supprime la valeur associée à `key`. */
    remove(key: string): Promise<void> {
        return this.strategy.remove(key);
    }

    /** Supprime toutes les valeurs stockées. */
    clear(): Promise<void> {
        return this.strategy.clear();
    }
}
