import { afterEach, describe, expect, it } from 'vitest';
import { AppStore } from '../src/store/app-store';
import { VolatileStorage, type StorageStrategy } from '../src/core/strategy';

describe('AppStore', () => {
    afterEach(() => {
        AppStore.resetForTests();
    });

    it('getInstance() retourne toujours la même instance (Singleton)', () => {
        const a = AppStore.getInstance();
        const b = AppStore.getInstance();

        expect(a).toBe(b);
    });

    it('setState() puis getState() retourne la valeur mise à jour', () => {
        const store = AppStore.getInstance();

        store.setState('theme', 'dark');

        expect(store.getState('theme')).toBe('dark');
    });

    it('getState() retourne undefined pour une clé jamais définie', () => {
        const store = AppStore.getInstance();

        expect(store.getState('inconnue')).toBeUndefined();
    });

    it('subscribe() est notifié immédiatement avec la valeur courante', () => {
        const store = AppStore.getInstance();
        store.setState('counter', 1);

        const received: number[] = [];
        store.subscribe<number>('counter', (value) => received.push(value));

        expect(received).toEqual([1]);
    });

    it('subscribe() est notifié à chaque mise à jour de la clé', () => {
        const store = AppStore.getInstance();
        const received: string[] = [];

        store.subscribe<string>('theme', (value) => received.push(value ?? 'undefined'));
        store.setState('theme', 'dark');
        store.setState('theme', 'light');

        expect(received).toEqual(['undefined', 'dark', 'light']);
    });

    it('le désabonnement arrête bien les notifications', () => {
        const store = AppStore.getInstance();
        const received: unknown[] = [];

        const unsubscribe = store.subscribe('counter', (value) => received.push(value));
        store.setState('counter', 1);
        unsubscribe();
        store.setState('counter', 2);

        expect(received).toEqual([undefined, 1]);
    });

    it('dispatch() applique une action pure sur l\'état courant', () => {
        const store = AppStore.getInstance();
        store.setState('counter', 10);

        store.dispatch<number>('counter', (current) => (current ?? 0) + 1);

        expect(store.getState('counter')).toBe(11);
    });

    it('setStrategy() change le backend de persistance utilisé pour les futures écritures', async () => {
        const store = AppStore.getInstance();
        const calls: Array<{ key: string; value: unknown }> = [];

        const spyStrategy: StorageStrategy = {
            get: async () => undefined,
            set: async (key, value) => {
                calls.push({ key, value });
            },
            remove: async () => {},
            clear: async () => {},
        };

        store.setStrategy(spyStrategy);
        store.setState('theme', 'dark');

        expect(calls).toEqual([{ key: 'theme', value: 'dark' }]);
    });

    it('hydrate() recharge une clé depuis la stratégie de stockage active', async () => {
        const strategy = new VolatileStorage();
        await strategy.set('theme', 'dark');

        const store = AppStore.getInstance(strategy);
        await store.hydrate<string>('theme');

        expect(store.getState('theme')).toBe('dark');
    });
});