import { Component } from '../core/component';
import { TagBuilder } from '../core/builder';
import { TagFactory } from '../core/factory';
import { Router } from '../core/router';
import { TodosApi, type Todo } from '../http/todos-api';
import { FormValidator, MinLengthRule, RequiredRule } from '../forms/validation';
import { navLink } from './nav-link';

interface TodoListPageProps {
    router: Router;
    api: TodosApi;
    todos?: Todo[];
    loading?: boolean;
    error?: string | null;
    [key: string]: unknown;
}

/**
 * Page listant les tâches : chargement via {@link TodosApi}, ajout via un formulaire validé
 * par {@link FormValidator}, suppression et bascule "terminé" par tâche.
 */
export class TodoListPage extends Component<TodoListPageProps> {
    private readonly validator = new FormValidator({
        title: [new RequiredRule('Le titre est requis.'), new MinLengthRule(3)],
    });

    constructor(props: TodoListPageProps) {
        super({ todos: [], loading: true, error: null, ...props });
    }

    protected onMount(): void {
        void this.loadTodos();
    }

    /** Recharge la liste des tâches depuis l'API et re-render la page. */
    private async loadTodos(): Promise<void> {
        this.update({ loading: true, error: null });
        try {
            const todos = await this.props.api.list();
            this.update({ todos, loading: false });
        } catch {
            this.update({ loading: false, error: 'Impossible de charger les tâches (API mock lancée ?).' });
        }
    }

    render(): HTMLElement {
        const container = new TagBuilder('section').withClass('page');

        container.withChild(new TagBuilder('p').withClass('eyebrow').withText('Dossier de tâches').build());
        container.withChild(new TagBuilder('h1').withText('Mes tâches').build());
        container.withChild(new TagBuilder('hr').withClass('rule').build());

        if (this.props.error) {
            container.withChild(new TagBuilder('p').withClass('alert-error').withText(this.props.error).build());
        }

        container.withChild(this.renderForm());

        if (this.props.loading) {
            container.withChild(new TagBuilder('p').withClass('empty-state').withText('Chargement…').build());
        } else {
            container.withChild(this.renderList(this.props.todos ?? []));
        }

        return container.build();
    }

    /** Construit le formulaire d'ajout de tâche, validé par FormValidator. */
    private renderForm(): HTMLElement {
        const errorSpan = new TagBuilder('span')
            .withAttr('data-error-for', 'title')
            .withClass('field-error')
            .build();

        const input = TagFactory.create('input', {
            attributes: { name: 'title', placeholder: 'Nouvelle tâche…' },
        });

        const form = new TagBuilder('form')
            .withClass('todo-form')
            .withChild(input)
            .withChild(errorSpan)
            .withChild(new TagBuilder('button').withClass('btn-stamp').withAttr('type', 'submit').withText('Ajouter').build())
            .withEvent('submit', (event) => {
                event.preventDefault();
                const formElement = event.currentTarget as HTMLFormElement;
                const errors = this.validator.validateForm(formElement);
                if (!FormValidator.isValid(errors)) return;

                const title = new FormData(formElement).get('title');
                void this.handleCreate(String(title ?? ''), formElement);
            })
            .build();

        return form;
    }

    /** Crée une tâche via l'API puis recharge la liste et vide le formulaire. */
    private async handleCreate(title: string, form: HTMLFormElement): Promise<void> {
        try {
            await this.props.api.create({ title });
            form.reset();
            await this.loadTodos();
        } catch {
            this.update({ error: "Échec de l'ajout de la tâche." });
        }
    }

    /** Construit la liste des tâches, avec case à cocher, lien détail et suppression. */
    private renderList(todos: Todo[]): HTMLElement {
        const list = new TagBuilder('ul').withClass('todo-list');

        if (todos.length === 0) {
            return new TagBuilder('p').withClass('empty-state').withText('Aucune tâche pour le moment.').build();
        }

        todos.forEach((todo, index) => {
            const checkboxInput = TagFactory.create('input', {
                attributes: { type: 'checkbox' },
                events: {
                    change: () => void this.handleToggle(todo),
                },
            }) as HTMLInputElement;
            checkboxInput.checked = todo.done;

            const checkMark = new TagBuilder('span')
                .withClass('todo-check__mark')
                .withAttr('aria-hidden', 'true')
                .build();

            const checkLabel = new TagBuilder('label')
                .withClass('todo-check')
                .withChild(checkboxInput)
                .withChild(checkMark)
                .build();

            const idBadge = new TagBuilder('span')
                .withClass('todo-id')
                .withText(`N°${String(index + 1).padStart(2, '0')}`)
                .build();

            const itemBuilder = new TagBuilder('li').withClass('todo-item');
            if (todo.done) {
                itemBuilder.withClass('todo-item--done');
            }

            const item = itemBuilder
                .withChild(idBadge)
                .withChild(checkLabel)
                .withChild(navLink(this.props.router, `/todos/${todo.id}`, todo.title, 'todo-title'))
                .withChild(
                    new TagBuilder('button')
                        .withClass('btn-ghost')
                        .withText('Retirer')
                        .withEvent('click', () => void this.handleDelete(todo.id))
                        .build(),
                )
                .build();

            list.withChild(item);
        });

        return list.build();

    }

    /** Bascule le statut "terminé" d'une tâche. */
    private async handleToggle(todo: Todo): Promise<void> {
        await this.props.api.update(todo.id, { done: !todo.done });
        await this.loadTodos();
    }

    /** Supprime une tâche puis recharge la liste. */
    private async handleDelete(id: string): Promise<void> {
        await this.props.api.remove(id);
        await this.loadTodos();
    }
}