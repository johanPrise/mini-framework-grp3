import { beforeEach, describe, expect, it, vi } from 'vitest';
import { Router, type RouteMatch } from '../src/router/router';

describe('Router', () => {
    beforeEach(() => {
        window.history.replaceState({}, '', '/');
    });

    it('register() est chaînable', () => {
        const router = new Router();

        expect(router.register('/a', vi.fn())).toBe(router);
        expect(router.onNotFound(vi.fn())).toBe(router);
    });

    it('start() résout la route correspondant à l\'URL courante', () => {
        window.history.replaceState({}, '', '/todos');
        const handler = vi.fn();

        new Router().register('/todos', handler).start();

        expect(handler).toHaveBeenCalledTimes(1);
    });

    it('navigate() change l\'URL sans recharger et invoque le handler', () => {
        const handler = vi.fn();
        const router = new Router().register('/todos', handler);

        router.navigate('/todos');

        expect(window.location.pathname).toBe('/todos');
        expect(handler).toHaveBeenCalledTimes(1);
    });

    it('extrait les paramètres nommés d\'une route dynamique', () => {
        let received: RouteMatch | null = null;
        const router = new Router().register('/todos/:id', (match) => {
            received = match;
        });

        router.navigate('/todos/42');

        expect(received).not.toBeNull();
        expect(received!.params).toEqual({ id: '42' });
        expect(received!.path).toBe('/todos/42');
    });

    it('extrait plusieurs paramètres d\'une même route', () => {
        let received: RouteMatch | null = null;
        const router = new Router().register('/users/:userId/posts/:postId', (match) => {
            received = match;
        });

        router.navigate('/users/7/posts/13');

        expect(received!.params).toEqual({ userId: '7', postId: '13' });
    });

    it('expose les paramètres de query string', () => {
        let received: RouteMatch | null = null;
        const router = new Router().register('/todos', (match) => {
            received = match;
        });

        router.navigate('/todos?filter=done');

        expect(received!.query.get('filter')).toBe('done');
    });

    it('une route dynamique ne déborde pas sur un segment supplémentaire', () => {
        const handler = vi.fn();
        const notFound = vi.fn();
        const router = new Router().register('/todos/:id', handler).onNotFound(notFound);

        router.navigate('/todos/42/edit');

        expect(handler).not.toHaveBeenCalled();
        expect(notFound).toHaveBeenCalledTimes(1);
    });

    it('appelle onNotFound quand aucune route ne correspond', () => {
        const notFound = vi.fn();
        const router = new Router().register('/todos', vi.fn()).onNotFound(notFound);

        router.navigate('/inconnu');

        expect(notFound).toHaveBeenCalledTimes(1);
    });

    it('retient la première route déclarée en cas de correspondance multiple', () => {
        const first = vi.fn();
        const second = vi.fn();
        const router = new Router().register('/todos', first).register('/todos', second);

        router.navigate('/todos');

        expect(first).toHaveBeenCalledTimes(1);
        expect(second).not.toHaveBeenCalled();
    });

    it('currentRoute notifie ses abonnés à chaque changement de route (Observer)', () => {
        const router = new Router().register('/todos', vi.fn());
        const paths: Array<string | null> = [];

        router.currentRoute.subscribe((match) => paths.push(match?.path ?? null));
        router.navigate('/todos');

        expect(paths).toEqual([null, '/todos']);
    });

    it('currentRoute est également notifié pour une route inconnue', () => {
        const router = new Router().register('/todos', vi.fn());
        const paths: Array<string | null> = [];

        router.currentRoute.subscribe((match) => paths.push(match?.path ?? null));
        router.navigate('/inconnu');

        expect(paths).toEqual([null, '/inconnu']);
    });

    it('résout la route à nouveau lors d\'un événement popstate (navigation arrière)', () => {
        const handler = vi.fn();
        new Router().register('/todos', handler);

        window.history.replaceState({}, '', '/todos');
        window.dispatchEvent(new PopStateEvent('popstate'));

        expect(handler).toHaveBeenCalledTimes(1);
    });
});
