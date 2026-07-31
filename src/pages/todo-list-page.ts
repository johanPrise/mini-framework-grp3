import { Component } from '../core/component';
import { TagBuilder } from '../core/builder';
import { TagFactory } from '../core/factory';
import { Router } from '../router/router';
import { TodosApi, type Todo } from '../http/todos-api';
import { FormValidator, MinLengthRule, RequiredRule } from '../forms/validation';
import { List } from '../components/list';
import { AppStore } from '../store/app-store';
import { bindInput } from '../store/bind-input';
import {
    FILTER_KEY,
    FILTER_LABELS,
    applyFilter,
    currentFilter,
    setFilter,
    type TodoFilter,
} from '../store/todo-filter';
import { navLink } from './nav-link';

/** Clé du store conservant le brouillon de nouvelle tâche saisi par l'utilisateur. */
const DRAFT_KEY = 'todo-draft';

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

    private readonly store = AppStore.getInstance();
    private unbindDraft: (() => void) | null = null;
    private unsubscribeFilter: (() => void) | null = null;

    constructor(props: TodoListPageProps) {
        super({ todos: [], loading: true, error: null, ...props });
    }

    protected onMount(): void {
        void this.loadTodos();

        // Le filtre vit dans le store : la page se contente de réagir à ses changements,
        // qu'ils viennent d'un clic ou du rechargement de la valeur persistée au démarrage.
        let initialEmission = true;
        this.unsubscribeFilter = this.store.subscribe<TodoFilter>(FILTER_KEY, () => {
            if (initialEmission) {
                initialEmission = false;
                return;
            }
            this.update({});
        });
    }

    /** Libère les abonnements au store pour ne rien laisser derrière soi. */
    protected onDestroy(): void {
        this.unbindDraft?.();
        this.unbindDraft = null;
        this.unsubscribeFilter?.();
        this.unsubscribeFilter = null;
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
        const page = new TagBuilder('section')
            .withClass('page')
            .withChild(new TagBuilder('p').withClass('eyebrow').withText('Dossier de tâches').build())
            .withChild(new TagBuilder('h1').withText('Mes tâches').build())
            .withChild(new TagBuilder('hr').withClass('rule').build())
            .build();

        if (this.props.error) {
            page.appendChild(new TagBuilder('p').withClass('alert-error').withText(this.props.error).build());
        }

        page.appendChild(this.renderForm());

        if (this.props.loading) {
            page.appendChild(new TagBuilder('p').withClass('empty-state').withText('Chargement…').build());
        } else {
            const filter = currentFilter(this.store);
            page.appendChild(this.renderFilters(filter));
            this.mountSlot(page, [this.renderList(applyFilter(this.props.todos ?? [], filter))]);
        }

        return page;
    }

    /** Barre de filtres : un bouton par filtre, celui qui est actif étant mis en évidence. */
    private renderFilters(active: TodoFilter): HTMLElement {
        const bar = new TagBuilder('div').withClass('todo-filters').build();

        for (const [filter, label] of Object.entries(FILTER_LABELS) as Array<[TodoFilter, string]>) {
            const button = new TagBuilder('button')
                .withClass('todo-filter')
                .withAttr('type', 'button')
                .withText(label)
                .withEvent('click', () => setFilter(this.store, filter))
                .build();

            if (filter === active) {
                button.classList.add('todo-filter--active');
                button.setAttribute('aria-current', 'true');
            }

            bar.appendChild(button);
        }

        return bar;
    }

    /** Construit le formulaire d'ajout de tâche, validé par FormValidator. */
    private renderForm(): HTMLElement {
        const errorSpan = new TagBuilder('span')
            .withAttr('data-error-for', 'title')
            .withClass('field-error')
            .build();

        const input = TagFactory.create('input', {
            attributes: { name: 'title', placeholder: 'Nouvelle tâche…' },
        }) as HTMLInputElement;

        // Binding bidirectionnel : la saisie alimente le store, et le brouillon conservé dans
        // le store réapparaît dans le champ après un re-rendu de la page.
        this.unbindDraft?.();
        this.unbindDraft = bindInput(this.store, DRAFT_KEY, input);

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
                void this.handleCreate(typeof title === 'string' ? title : '');
            })
            .build();

        return form;
    }

    /**
     * Crée une tâche via l'API puis recharge la liste. Le champ est vidé en remettant le
     * brouillon à zéro dans le store : le binding propage la valeur jusqu'à l'input, ce qui
     * illustre le sens « état → vue ».
     */
    private async handleCreate(title: string): Promise<void> {
        try {
            await this.props.api.create({ title });
            this.store.setState(DRAFT_KEY, '');
            await this.loadTodos();
        } catch {
            this.update({ error: "Échec de l'ajout de la tâche." });
        }
    }

    /**
     * Construit la liste des tâches en réutilisant le composant générique {@link List} :
     * la page ne décrit que le contenu d'une ligne, la structure et le cas vide sont gérés
     * par le composant.
     */
    private renderList(todos: Todo[]): List<Todo> {
        return new List<Todo>({
            items: todos,
            className: 'todo-list',
            emptyMessage: 'Aucune tâche à afficher.',
            itemClassName: (todo) => (todo.done ? 'todo-item todo-item--done' : 'todo-item'),
            renderItem: (todo, index) => this.renderTodoRow(todo, index),
        });
    }

    /** Contenu d'une ligne de tâche : numéro, case à cocher, lien vers le détail et suppression. */
    private renderTodoRow(todo: Todo, index: number): HTMLElement[] {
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

        const removeButton = new TagBuilder('button')
            .withClass('btn-ghost')
            .withText('Retirer')
            .withEvent('click', () => void this.handleDelete(todo.id))
            .build();

        return [
            idBadge,
            checkLabel,
            navLink(this.props.router, `/todos/${todo.id}`, todo.title, 'todo-title'),
            removeButton,
        ];
    }
/** Bascule le statut "terminé" d'une tâche. */
    private async handleToggle(todo: Todo): Promise<void> {
        try {
            await this.props.api.update(todo.id, { done: !todo.done });
            await this.loadTodos();
        } catch {
            this.update({ error: 'Impossible de mettre à jour la tâche.' });
        }
    }

    /** Supprime une tâche puis recharge la liste. */
    private async handleDelete(id: string): Promise<void> {
        try {
            await this.props.api.remove(id);
            await this.loadTodos();
        } catch {
            this.update({ error: 'Impossible de supprimer la tâche.' });
        }
    }
}