/** Valeur observable qui notifie ses abonnés à chaque changement. */
export class Observable<T> {
    private subscribers: Array<(value: T) => void> = [];

    constructor(private value: T) {}

    /**
     * S'abonne aux notifications ; le callback est appelé immédiatement avec la valeur courante.
     * @returns une fonction de désabonnement.
     */
    subscribe(callback: (value: T) => void): () => void {
        this.subscribers.push(callback);
        callback(this.value);
        return () => {
            this.subscribers = this.subscribers.filter(cb => cb !== callback);
        };
    }

    /** Émet une nouvelle valeur à tous les abonnés. */
    next(value: T): void {
        this.value = value;
        this.subscribers.forEach(cb => cb(value));
    }

    /** Retourne la valeur courante. */
    getValue(): T {
        return this.value;
    }
}
