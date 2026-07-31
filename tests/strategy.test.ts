import 'fake-indexeddb/auto';
import { beforeEach, describe, expect, it } from 'vitest';
import { IndexedDBStorage, LocalStorageAdapter, VolatileStorage } from '../src/core/strategy';

describe('VolatileStorage', () => {
    it('stocke, lit et supprime une valeur', async () => {
        const storage = new VolatileStorage();

        await storage.set('theme', 'dark');
        expect(await storage.get('theme')).toBe('dark');

        await storage.remove('theme');
        expect(await storage.get('theme')).toBeUndefined();
    });

    it('clear() vide tout le stockage', async () => {
        const storage = new VolatileStorage();
        await storage.set('a', 1);
        await storage.set('b', 2);

        await storage.clear();

        expect(await storage.get('a')).toBeUndefined();
        expect(await storage.get('b')).toBeUndefined();
    });

    it('ne partage pas son état entre deux instances (pas de Singleton implicite)', async () => {
        const storageA = new VolatileStorage();
        const storageB = new VolatileStorage();

        await storageA.set('key', 'valeur-A');

        expect(await storageB.get('key')).toBeUndefined();
    });
});

describe('LocalStorageAdapter', () => {
    beforeEach(() => {
        localStorage.clear();
    });

    it('stocke et relit une valeur sérialisée en JSON', async () => {
        const storage = new LocalStorageAdapter('test-ns');

        await storage.set('user', { name: 'Fayad' });
        const result = await storage.get<{ name: string }>('user');

        expect(result).toEqual({ name: 'Fayad' });
    });

    it('namespace ses clés pour ne pas entrer en collision avec d\'autres usages de localStorage', async () => {
        const storage = new LocalStorageAdapter('test-ns');
        await storage.set('theme', 'dark');

        expect(localStorage.getItem('test-ns:theme')).toBe('"dark"');
    });

    it('remove() supprime uniquement la clé ciblée', async () => {
        const storage = new LocalStorageAdapter('test-ns');
        await storage.set('a', 1);
        await storage.set('b', 2);

        await storage.remove('a');

        expect(await storage.get('a')).toBeUndefined();
        expect(await storage.get('b')).toBe(2);
    });

    it('clear() ne supprime que les clés de son propre namespace', async () => {
        const storage = new LocalStorageAdapter('test-ns');
        await storage.set('a', 1);
        localStorage.setItem('autre-app:b', '"intact"');

        await storage.clear();

        expect(await storage.get('a')).toBeUndefined();
        expect(localStorage.getItem('autre-app:b')).toBe('"intact"');
    });
    it('get() traite une valeur JSON corrompue comme absente', async () => {
        const storage = new LocalStorageAdapter('app');
        localStorage.setItem('app:casse', '{ pas du json');

        expect(await storage.get('casse')).toBeUndefined();
    });

});

describe('IndexedDBStorage', () => {
    let dbCounter = 0;

    /** Chaque test utilise sa propre base pour éviter tout conflit de connexion entre tests. */
    function freshStorage(): IndexedDBStorage {
        dbCounter += 1;
        return new IndexedDBStorage(`test-db-${dbCounter}`, 'kv');
    }

    it('stocke, lit et supprime une valeur', async () => {
        const storage = freshStorage();

        await storage.set('theme', 'dark');
        expect(await storage.get('theme')).toBe('dark');

        await storage.remove('theme');
        expect(await storage.get('theme')).toBeUndefined();
    });

    it('clear() vide tout le store', async () => {
        const storage = freshStorage();
        await storage.set('a', 1);
        await storage.set('b', 2);

        await storage.clear();

        expect(await storage.get('a')).toBeUndefined();
        expect(await storage.get('b')).toBeUndefined();
    });

    it('persiste des objets complexes, pas seulement des primitives', async () => {
        const storage = freshStorage();
        const todo = { id: '1', title: 'Réviser IndexedDB', done: false };

        await storage.set('todo:1', todo);

        expect(await storage.get('todo:1')).toEqual(todo);
    });
});