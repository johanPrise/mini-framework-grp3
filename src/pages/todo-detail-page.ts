import { Component } from '../core/component';
import { TagBuilder } from '../core/builder';
import { Router } from '../router/router';
import { TodosApi, type Todo } from '../http/todos-api';
import { Modal } from '../components/modal';
import { navLink } from './nav-link';

interface TodoDetailPageProps {
    router: Router;
    api: TodosApi;
    id: string;
    todo?: Todo | null;
    loading?: boolean;
    error?: string | null;
    [key: string]: unknown;
}

/** Page affichant le détail d'une tâche : bascule "terminé", suppression, retour à la liste. */
export class TodoDetailPage extends Component<TodoDetailPageProps> {
    constructor(props: TodoDetailPageProps) {
        super({ todo: null, loading: true, error: null, ...props });
    }

    protected onMount(): void {
        void this.load();
    }

    /** Charge la tâche depuis l'API et rafraîchit la page selon le résultat. */
    private async load(): Promise<void> {
        this.update({ loading: true, error: null });
        try {
            const todo = await this.props.api.getById(this.props.id);
            this.update({ todo, loading: false });
        } catch {
            this.update({ loading: false, error: 'Tâche introuvable.' });
        }
    }

    render(): HTMLElement {
        const container = new TagBuilder('section').withClass('page');

        container.withChild(navLink(this.props.router, '/todos', '← Retour au dossier', 'back-link'));

        if (this.props.loading) {
            container.withChild(new TagBuilder('p').withClass('empty-state').withText('Chargement…').build());
            return container.build();
        }

        if (this.props.error || !this.props.todo) {
            container.withChild(
                new TagBuilder('p').withClass('alert-error').withText(this.props.error ?? 'Tâche introuvable.').build(),
            );
            return container.build();
        }

        const todo = this.props.todo;

        const card = new TagBuilder('article').withClass('detail-card');

        card.withChild(new TagBuilder('span').withClass('todo-id').withText(`Réf. ${todo.id}`).build());
        card.withChild(new TagBuilder('h1').withText(todo.title).build());

        const statusStamp = new TagBuilder('span').withClass('status-stamp');
        if (todo.done) {
            statusStamp.withClass('status-stamp--done');
        }
        card.withChild(statusStamp.withText(todo.done ? 'Terminée' : 'En cours').build());

        card.withChild(
            new TagBuilder('div')
                .withClass('detail-actions')
                .withChild(
                    new TagBuilder('button')
                        .withClass('btn-stamp')
                        .withText(todo.done ? 'Marquer à faire' : 'Marquer terminée')
                        .withEvent('click', () => void this.handleToggle(todo))
                        .build(),
                )
                .withChild(
                    new TagBuilder('button')
                        .withClass('btn-ghost')
                        .withText('Supprimer')
                        .withEvent('click', () => this.confirmDelete())
                        .build(),
                )
                .build(),
        );

        container.withChild(card.build());

        return container.build();
    }

   /** Bascule le statut "terminé" de la tâche puis recharge son détail. */
    private async handleToggle(todo: Todo): Promise<void> {
        try {
            await this.props.api.update(todo.id, { done: !todo.done });
            await this.load();
        } catch {
            this.update({ error: 'Impossible de mettre à jour la tâche.' });
        }
    }
    /**
     * Ouvre une {@link Modal} de confirmation. La modale ne se ferme pas d'elle-même : elle
     * remonte l'intention de l'utilisateur, et c'est la page qui décide de la détruire et de
     * lancer (ou non) la suppression.
     */
    private confirmDelete(): void {
        const modal = new Modal({
            title: 'Supprimer cette tâche ?',
            confirmLabel: 'Supprimer',
            children: [
                new TagBuilder('p')
                    .withText('Cette action est définitive : la tâche sera retirée du dossier.')
                    .build(),
            ],
            onCancel: () => modal.destroy(),
            onConfirm: () => {
                modal.destroy();
                void this.handleDelete();
            },
        });

        modal.mount(document.body);
    }

    /** Supprime la tâche puis revient à la liste. */
    private async handleDelete(): Promise<void> {
        try {
            await this.props.api.remove(this.props.id);
            this.props.router.navigate('/todos');
        } catch {
            this.update({ error: 'Impossible de supprimer la tâche.' });
        }
    }
}