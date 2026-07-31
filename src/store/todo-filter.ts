import { AppStore } from './app-store';

/** Filtres d'affichage disponibles pour la liste de tâches. */
export type TodoFilter = 'all' | 'active' | 'done';

/** Clé sous laquelle le filtre actif est conservé dans l'{@link AppStore}. */
export const FILTER_KEY = 'todo-filter';

/** Filtre appliqué tant que l'utilisateur n'a rien choisi. */
export const DEFAULT_FILTER: TodoFilter = 'all';

/** Libellé affiché pour chaque filtre. */
export const FILTER_LABELS: Record<TodoFilter, string> = {
    all: 'Toutes',
    active: 'En cours',
    done: 'Terminées',
};

/**
 * Action de sélection du filtre : les composants passent par cette fonction plutôt que
 * d'écrire dans l'état directement, ce qui garde les transitions d'état prévisibles.
 *
 * L'écriture est propagée aux abonnés (Observer) puis persistée par la stratégie de
 * stockage active (Strategy) — le filtre est donc retrouvé au prochain chargement.
 */
export function setFilter(store: AppStore, filter: TodoFilter): void {
    store.setState<TodoFilter>(FILTER_KEY, filter);
}

/** Retourne le filtre actif, ou {@link DEFAULT_FILTER} si aucun n'a été choisi. */
export function currentFilter(store: AppStore): TodoFilter {
    return store.getState<TodoFilter>(FILTER_KEY) ?? DEFAULT_FILTER;
}

/**
 * Applique un filtre à une collection d'éléments porteurs d'un statut `done`.
 *
 * Volontairement générique : la fonction ne dépend pas du type `Todo`, ce qui évite de
 * coupler le store au module HTTP.
 *
 * @template T Type des éléments filtrés.
 */
export function applyFilter<T extends { done: boolean }>(
    items: readonly T[],
    filter: TodoFilter,
): T[] {
    if (filter === 'active') {
        return items.filter((item) => !item.done);
    }
    if (filter === 'done') {
        return items.filter((item) => item.done);
    }
    return [...items];
}
