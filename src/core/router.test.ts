// @vitest-environment jsdom
/**
 * Tests unitaires de {@link Router}.
 *
 * Couvre l'enregistrement de routes (fixes et dynamiques `:id`), le chaînage (`register`/
 * `onNotFound`), la navigation (`navigate`, `start`), la réaction à `popstate`, ainsi que
 * la notification des abonnés de `currentRoute` (pattern Observer).
 */
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { Router, type RouteMatch } from './router';

/** Réinitialise l'URL courante avant chaque test pour partir d'un état connu ('/'). */
beforeEach(() => {
    window.history.pushState({}, '', '/');
});

describe('Router', () => {
    it('register() associe un chemin fixe à un handler et retourne this pour le chaînage', () => {
        const router = new Router();
        const handler = vi.fn();

        const result = router.register('/todos', handler);

        expect(result).toBe(router);

        window.history.pushState({}, '', '/todos');
        router.start();

        expect(handler).toHaveBeenCalledTimes(1);
    });

    it('register() extrait les paramètres nommés et la query string', () => {
        const router = new Router();
        const received: RouteMatch[] = [];
        router.register('/todos/:id', (match) => {
            received.push(match);
        });

        window.history.pushState({}, '', '/todos/42?done=true');
        router.start();

        expect(received[0]).toMatchObject({
            path: '/todos/42',
            params: { id: '42' },
        });
        expect(received[0]?.query.get('done')).toBe('true');
    });

    it('onNotFound() est appelé quand aucune route ne correspond, et retourne this', () => {
        const router = new Router();
        const notFound = vi.fn();

        const result = router.onNotFound(notFound);
        expect(result).toBe(router);

        window.history.pushState({}, '', '/inconnu');
        router.start();

        expect(notFound).toHaveBeenCalledTimes(1);
    });

    it('navigate() met à jour l\'URL via pushState et résout la nouvelle route', () => {
        const router = new Router();
        const handler = vi.fn();
        router.register('/todos', handler);

        router.navigate('/todos');

        expect(window.location.pathname).toBe('/todos');
        expect(handler).toHaveBeenCalledTimes(1);
    });

    it('start() résout immédiatement la route correspondant à l\'URL courante', () => {
        window.history.pushState({}, '', '/todos');
        const router = new Router();
        const handler = vi.fn();
        router.register('/todos', handler);

        router.start();

        expect(handler).toHaveBeenCalledTimes(1);
    });

    it('currentRoute (Observable) est notifié à chaque changement de route', () => {
        const router = new Router();
        router.register('/todos', () => {});

        const seen: Array<RouteMatch | null> = [];
        router.currentRoute.subscribe((match) => seen.push(match));

        router.navigate('/todos');

        expect(seen).toHaveLength(2);
        expect(seen[0]).toBeNull();
        expect(seen[1]?.path).toBe('/todos');
    });

    it('un événement popstate déclenche la résolution de la route courante', () => {
        const router = new Router();
        const handler = vi.fn();
        router.register('/todos', handler);
        router.start();
        handler.mockClear();

        window.history.pushState({}, '', '/todos');
        window.dispatchEvent(new PopStateEvent('popstate'));

        expect(handler).toHaveBeenCalledTimes(1);
    });
});
