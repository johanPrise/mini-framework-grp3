import { Observable } from '../core/observer';

/** Paramètres extraits d'une route dynamique (ex: '/users/:id' -> { id: '42' }). */
export type RouteParams = Record<string, string>;

/** Informations complètes sur la route résolue. */
export interface RouteMatch {
    /** Chemin courant (pathname). */
    path: string;
    /** Paramètres nommés extraits du chemin. */
    params: RouteParams;
    /** Paramètres de la query string (?a=b). */
    query: URLSearchParams;
}

/** Fonction appelée lorsqu'une route est résolue. */
export type RouteHandler = (match: RouteMatch) => void;

/** Définition interne d'une route enregistrée. */
interface RouteDefinition {
    pattern: RegExp;
    keys: string[];
    handler: RouteHandler;
}

/**
 * Routeur SPA basé sur l'History API (`pushState` / `popstate`).
 *
 * Expose `currentRoute`, un `Observable<RouteMatch | null>` : tout code (composant, store...)
 * peut s'y abonner pour réagir aux changements de route sans coupler le routeur à la vue.
 *
 * @example
 * const router = new Router();
 * router.register('/users/:id', (match) => showUserPage(match.params.id));
 * router.onNotFound(() => showNotFoundPage());
 * router.currentRoute.subscribe((match) => console.log('route changée', match));
 * router.start();
 */
export class Router {
    private readonly routes: RouteDefinition[] = [];
    private notFoundHandler: RouteHandler | null = null;

    /** Route courante, observable par tout abonné (pattern Observer). */
    readonly currentRoute: Observable<RouteMatch | null> = new Observable<RouteMatch | null>(null);

    constructor() {
        window.addEventListener('popstate', () => this.resolve());
    }

    /**
     * Enregistre une route. Le chemin peut contenir des segments dynamiques `:nom`.
     * @param path Motif de chemin, ex: '/users/:id'.
     * @param handler Fonction appelée quand la route correspond.
     * @returns `this`, pour permettre le chaînage.
     */
    register(path: string, handler: RouteHandler): this {
        const keys: string[] = [];
        const patternSource = path
            .split('/')
            .map((segment) => {
                if (segment.startsWith(':')) {
                    keys.push(segment.slice(1));
                    return '([^/]+)';
                }
                return segment.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
            })
            .join('/');

        this.routes.push({
            pattern: new RegExp(`^${patternSource}$`),
            keys,
            handler,
        });
        return this;
    }

    /**
     * Définit le gestionnaire appelé quand aucune route enregistrée ne correspond.
     * @returns `this`, pour permettre le chaînage.
     */
    onNotFound(handler: RouteHandler): this {
        this.notFoundHandler = handler;
        return this;
    }

    /**
     * Navigue vers une nouvelle URL sans recharger la page (pushState), puis résout la route.
     * @param path Chemin cible, ex: '/users/42'.
     */
    navigate(path: string): void {
        window.history.pushState({}, '', path);
        this.resolve();
    }

    /** Démarre le routeur : résout immédiatement la route correspondant à l'URL courante. */
    start(): void {
        this.resolve();
    }

    /** Résout l'URL courante et invoque le handler (ou notFoundHandler) correspondant. */
    private resolve(): void {
        const { pathname, search } = window.location;
        const query = new URLSearchParams(search);

        for (const route of this.routes) {
            const result = route.pattern.exec(pathname);
            if (result) {
                const params: RouteParams = {};
                route.keys.forEach((key, index) => {
                    params[key] = result[index + 1] ?? '';
                });

                const match: RouteMatch = { path: pathname, params, query };
                this.currentRoute.next(match);
                route.handler(match);
                return;
            }
        }

        const match: RouteMatch = { path: pathname, params: {}, query };
        this.currentRoute.next(match);
        this.notFoundHandler?.(match);
    }
}