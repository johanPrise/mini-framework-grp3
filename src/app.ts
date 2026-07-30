import { Component } from './core/component';
import { Router } from './core/router';
import { TagBuilder } from './core/builder';
import { TodosApi } from './http/todos-api';
import { HomePage } from './pages/home-page';
import { TodoListPage } from './pages/todo-list-page';
import { TodoDetailPage } from './pages/todo-detail-page';
import { navLink } from './pages/nav-link';

/** Construit et affiche la barre de navigation, avec liens SPA vers les pages principales. */
function renderNav(router: Router): HTMLElement {
    return new TagBuilder('nav')
        .withClass('nav')
        .withChild(navLink(router, '/', 'Accueil'))
        .withChild(navLink(router, '/todos', 'Mes tâches'))
        .build();
}

/**
 * Point d'entrée de l'application : instancie le routeur et l'API, enregistre les routes,
 * puis monte la page correspondant à l'URL courante dans `root`.
 */
export function createApp(root: HTMLElement): void {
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