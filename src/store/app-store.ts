import { Observable } from '../core/observer';
import { type StorageStrategy, VolatileStorage } from '../core/strategy';

/**
 * Store global d'état applicatif (Singleton), combiné avec le pattern Observer pour la
 * réactivité : chaque clé de l'état a son propre `Observable`, ce qui permet à un composant
 * de s'abonner uniquement aux clés qui le concernent.
 *
 * La persistance est déléguée à une {@link StorageStrategy} interchangeable à l'exécution
 * via `setStrategy()`, sans que le reste de l'application n'ait à changer.
 *
 * @example
 * const store = AppStore.getInstance();
 * store.setState('theme', 'dark');
 * store.subscribe<string>('theme', (theme) => document.body.className = theme);
 * store.dispatch<number>('counter', (current) => (current ?? 0) + 1);
 */
export class AppStore {
    private static instance: AppStore;

    private readonly state: Record<string, unknown> = {};
    private readonly observables = new Map<string, Observable<unknown>>();
    private strategy: StorageStrategy;

    private constructor(strategy: StorageStrategy) {
        this.strategy = strategy;
    }

    /**
     * Retourne l'instance unique du store, en la créant si besoin.
     * @param strategy Stratégie de stockage à utiliser à la création (ignorée si le store existe déjà).
     */
    static getInstance(strategy: StorageStrategy = new VolatileStorage()): AppStore {
        if (!AppStore.instance) {
            AppStore.instance = new AppStore(strategy);
        }
        return AppStore.instance;
    }

    /** Change le backend de persistance utilisé par le store, à chaud. */
    setStrategy(strategy: StorageStrategy): void {
        this.strategy = strategy;
    }

    /** Retourne la valeur courante d'une clé de l'état, ou `undefined` si elle n'existe pas. */
    getState<T>(key: string): T | undefined {
        return this.state[key] as T | undefined;
    }

    /**
     * Met à jour une clé de l'état : notifie les abonnés puis persiste via la stratégie active.
     */
    setState<T>(key: string, value: T): void {
        this.state[key] = value;
        this.observableFor<T>(key).next(value);
        void this.strategy.set(key, value);
    }

    /**
     * Modifie l'état de façon prévisible via une action pure `(état courant) => nouvel état`,
     * plutôt qu'une mutation directe.
     */
    dispatch<T>(key: string, action: (current: T | undefined) => T): void {
        const next = action(this.getState<T>(key));
        this.setState(key, next);
    }

    /**
     * S'abonne aux changements d'une clé de l'état. Le callback est appelé immédiatement avec
     * la valeur courante, puis à chaque mise à jour.
     * @returns une fonction de désabonnement.
     */
    subscribe<T>(key: string, callback: (value: T) => void): () => void {
        return this.observableFor<T>(key).subscribe(callback);
    }

    /** Recharge une clé de l'état depuis la stratégie de stockage active (ex: au démarrage). */
    async hydrate<T>(key: string): Promise<void> {
        const saved = await this.strategy.get<T>(key);
        if (saved !== undefined) {
            this.setState(key, saved);
        }
    }

    /** Retourne (en le créant si besoin) l'Observable associé à une clé de l'état. */
    private observableFor<T>(key: string): Observable<T> {
        if (!this.observables.has(key)) {
            const observable = new Observable<T>(this.state[key] as T) as unknown as Observable<unknown>;
            this.observables.set(key, observable);
        }
        return this.observables.get(key) as unknown as Observable<T>;
    }

    /** Réinitialise l'instance unique. Réservé aux tests, pour repartir d'un état propre. */
    static resetForTests(): void {
        AppStore.instance = undefined as unknown as AppStore;
    }
}