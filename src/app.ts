import { Component } from './core/component';
import { Router } from './router/router';
import { TagBuilder } from './core/builder';
import { AppConfig } from './core/singleton';
import { LocalStorageAdapter } from './core/strategy';
import { AppStore } from './store/app-store';
import { FILTER_KEY, type TodoFilter } from './store/todo-filter';
import { TodosApi } from './http/todos-api';
import { HomePage } from './pages/home-page';
import { TodoListPage } from './pages/todo-list-page';
import { TodoDetailPage } from './pages/todo-detail-page';
import { navLink } from './pages/nav-link';

/** Adresse de l'API mock servie par json-server (cf. `npm run mock-api`). */
const API_URL = 'http://localhost:3001';

/** Construit et affiche la barre de navigation, avec liens SPA vers les pages principales. */
function renderNav(router: Router): HTMLElement {
    return new TagBuilder('nav')
        .withClass('nav')
        .withChild(navLink(router, '/', 'Accueil'))
        .withChild(navLink(router, '/todos', 'Mes tâches'))
        .build();
}

/**
 * Point d'entrée de l'application : renseigne la configuration globale, initialise le store
 * (persisté dans le localStorage) en rechargeant le filtre retenu lors de la dernière visite,
 * instancie le routeur et l'API, enregistre les routes, puis monte la page correspondant à
 * l'URL courante dans `root`.
 */
export function createApp(root: HTMLElement): void {
    AppConfig.getInstance().set('apiUrl', API_URL);

    const store = AppStore.getInstance(new LocalStorageAdapter('mini-framework'));
    void store.hydrate<TodoFilter>(FILTER_KEY);

    const router = new Router();
    const api = new TodosApi();

    root.appendChild(renderNav(router));

    const outlet = new TagBuilder('div').withClass('outlet').build();
    root.appendChild(outlet);

    let currentPage: Component | null = null;

    /** Démonte la page courante (si besoin) et monte la nouvelle à sa place. */
    function renderPage(page: Component): void {
        currentPage?.destroy();
        currentPage = page;
        page.mount(outlet);
    }

    router
        .register('/', () => renderPage(new HomePage({ router })))
        .register('/todos', () => renderPage(new TodoListPage({ router, api })))
        .register('/todos/:id', (match) => renderPage(new TodoDetailPage({ router, api, id: match.params.id })))
        .onNotFound(() => renderPage(new HomePage({ router })));

    router.start();
}
