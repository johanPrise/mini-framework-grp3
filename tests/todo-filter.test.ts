import { afterEach, describe, expect, it } from 'vitest';
import { AppStore } from '../src/store/app-store';
import {
    DEFAULT_FILTER,
    FILTER_KEY,
    applyFilter,
    currentFilter,
    setFilter,
    type TodoFilter,
} from '../src/store/todo-filter';
import { VolatileStorage } from '../src/core/strategy';

const items = [
    { id: '1', done: false },
    { id: '2', done: true },
    { id: '3', done: false },
];

describe('applyFilter', () => {
    it('« all » conserve tous les éléments', () => {
        expect(applyFilter(items, 'all')).toHaveLength(3);
    });

    it('« active » ne garde que les éléments non terminés', () => {
        expect(applyFilter(items, 'active').map((item) => item.id)).toEqual(['1', '3']);
    });

    it('« done » ne garde que les éléments terminés', () => {
        expect(applyFilter(items, 'done').map((item) => item.id)).toEqual(['2']);
    });

    it('ne modifie pas la collection d\'origine', () => {
        applyFilter(items, 'done');

        expect(items).toHaveLength(3);
    });

    it('gère une collection vide', () => {
        expect(applyFilter([], 'active')).toEqual([]);
    });
});

describe('filtre dans le store', () => {
    afterEach(() => {
        AppStore.resetForTests();
    });

    it('currentFilter() retourne le filtre par défaut tant que rien n\'est choisi', () => {
        expect(currentFilter(AppStore.getInstance())).toBe(DEFAULT_FILTER);
    });

    it('setFilter() puis currentFilter() retourne le filtre sélectionné', () => {
        const store = AppStore.getInstance();

        setFilter(store, 'done');

        expect(currentFilter(store)).toBe('done');
    });

    it('setFilter() notifie les abonnés au filtre (Observer)', () => {
        const store = AppStore.getInstance();
        const received: TodoFilter[] = [];

        store.subscribe<TodoFilter>(FILTER_KEY, (filter) => received.push(filter));
        setFilter(store, 'active');
        setFilter(store, 'done');

        expect(received.slice(1)).toEqual(['active', 'done']);
    });

    it('setFilter() persiste le choix via la stratégie de stockage active', async () => {
        const storage = new VolatileStorage();
        const store = AppStore.getInstance(storage);

        setFilter(store, 'active');

        expect(await storage.get<TodoFilter>(FILTER_KEY)).toBe('active');
    });

    it('le filtre persisté est retrouvé au démarrage suivant via hydrate()', async () => {
        const storage = new VolatileStorage();
        await storage.set<TodoFilter>(FILTER_KEY, 'done');
        const store = AppStore.getInstance(storage);

        await store.hydrate<TodoFilter>(FILTER_KEY);

        expect(currentFilter(store)).toBe('done');
    });
});
