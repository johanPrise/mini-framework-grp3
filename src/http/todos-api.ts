import { HttpClient } from './client';

/** Représente une tâche du gestionnaire de tâches. */
export interface Todo {
    id: string;
    title: string;
    done: boolean;
}

/** Données nécessaires à la création d'une tâche (l'id est généré côté API). */
export type NewTodo = Pick<Todo, 'title'>;

/**
 * Client API dédié aux todos : encapsule les appels REST derrière des méthodes métier,
 * pour que le reste de l'app ne manipule jamais directement les chemins ou `HttpClient`.
 */
export class TodosApi {
    constructor(private readonly http: HttpClient = new HttpClient(TodosApi.defaultBaseUrl())) {}

    /** URL de base par défaut de l'API mock (json-server, cf. `npm run mock-api`). */
    private static defaultBaseUrl(): string {
        return 'http://localhost:3001';
    }

    /** Récupère la liste complète des tâches. */
    list(): Promise<Todo[]> {
        return this.http.get<Todo[]>('/todos');
    }

    /** Récupère une tâche par son identifiant. */
    getById(id: string): Promise<Todo> {
        return this.http.get<Todo>(`/todos/${id}`);
    }

    /** Crée une nouvelle tâche (non terminée par défaut). */
    create(data: NewTodo): Promise<Todo> {
        return this.http.post<Todo>('/todos', { body: { ...data, done: false } });
    }

    /** Met à jour partiellement une tâche existante (titre et/ou statut). */
    update(id: string, changes: Partial<Omit<Todo, 'id'>>): Promise<Todo> {
        return this.http.patch<Todo>(`/todos/${id}`, { body: changes });
    }

    /** Supprime une tâche. */
    remove(id: string): Promise<void> {
        return this.http.delete<void>(`/todos/${id}`);
    }
}