import { beforeEach, describe, expect, it, vi } from 'vitest';
import { Card } from '../src/components/card';
import { List } from '../src/components/list';
import { Modal } from '../src/components/modal';
import { TagBuilder } from '../src/core/builder';

/** Raccourci : crée un élément simple à injecter dans un slot. */
function element(tag: string, text: string): HTMLElement {
    return new TagBuilder(tag).withText(text).build();
}

describe('Card', () => {
    let container: HTMLElement;

    beforeEach(() => {
        container = document.createElement('div');
        document.body.replaceChildren(container);
    });

    it('rend le titre quand il est fourni', () => {
        const card = new Card({ title: 'Produit', children: [] });

        const rendered = card.mount(container);

        expect(rendered.querySelector('.card__title')?.textContent).toBe('Produit');
    });

    it('omet l\'en-tête quand aucun titre n\'est fourni', () => {
        const card = new Card({ children: [] });

        const rendered = card.mount(container);

        expect(rendered.querySelector('.card__title')).toBeNull();
    });

    it('place le contenu du slot principal dans le corps', () => {
        const content = element('p', 'Description');
        const card = new Card({ children: [content] });

        const rendered = card.mount(container);

        expect(rendered.querySelector('.card__body')?.contains(content)).toBe(true);
    });

    it('omet le pied de carte quand le slot footer est vide', () => {
        const card = new Card({ children: [], footer: [] });

        const rendered = card.mount(container);

        expect(rendered.querySelector('.card__footer')).toBeNull();
    });

    it('rend le slot footer quand il contient des éléments', () => {
        const action = element('button', 'Acheter');
        const card = new Card({ children: [], footer: [action] });

        const rendered = card.mount(container);

        expect(rendered.querySelector('.card__footer')?.contains(action)).toBe(true);
    });

    it('accepte un composant enfant en slot et le détruit en cascade', () => {
        const inner = new Card({ title: 'Interne', children: [] });
        const outer = new Card({ title: 'Externe', children: [inner] });
        outer.mount(container);

        expect(inner.isMounted()).toBe(true);

        outer.destroy();

        expect(inner.isMounted()).toBe(false);
    });
});

describe('List', () => {
    let container: HTMLElement;

    beforeEach(() => {
        container = document.createElement('div');
        document.body.replaceChildren(container);
    });

    it('affiche le message par défaut quand la liste est vide', () => {
        const list = new List<string>({ items: [], renderItem: (item) => element('span', item) });

        const rendered = list.mount(container);

        expect(rendered.classList.contains('empty-state')).toBe(true);
        expect(rendered.textContent).toBe('Aucun élément.');
    });

    it('affiche le message vide personnalisé', () => {
        const list = new List<string>({
            items: [],
            emptyMessage: 'Aucune tâche pour le moment.',
            renderItem: (item) => element('span', item),
        });

        expect(list.mount(container).textContent).toBe('Aucune tâche pour le moment.');
    });

    it('rend une ligne par élément, dans l\'ordre', () => {
        const list = new List<string>({
            items: ['un', 'deux', 'trois'],
            renderItem: (item) => element('span', item),
        });

        const rendered = list.mount(container);

        expect(rendered.tagName).toBe('UL');
        expect(rendered.children).toHaveLength(3);
        expect(rendered.textContent).toBe('undeuxtrois');
    });

    it('transmet l\'index à renderItem', () => {
        const renderItem = vi.fn((item: string) => element('span', item));
        const list = new List<string>({ items: ['a', 'b'], renderItem });

        list.mount(container);

        expect(renderItem).toHaveBeenNthCalledWith(1, 'a', 0);
        expect(renderItem).toHaveBeenNthCalledWith(2, 'b', 1);
    });

    it('accepte plusieurs éléments par ligne', () => {
        const list = new List<string>({
            items: ['a'],
            renderItem: (item) => [element('span', item), element('button', 'Retirer')],
        });

        const rendered = list.mount(container);

        expect(rendered.children[0].children).toHaveLength(2);
    });

    it('applique la classe du `<ul>` fournie', () => {
        const list = new List<string>({
            items: ['a'],
            className: 'todo-list',
            renderItem: (item) => element('span', item),
        });

        expect(list.mount(container).classList.contains('todo-list')).toBe(true);
    });

    it('applique une classe de ligne calculée par élément', () => {
        const list = new List<boolean>({
            items: [true, false],
            itemClassName: (done) => (done ? 'todo-item todo-item--done' : 'todo-item'),
            renderItem: () => element('span', 'x'),
        });

        const rendered = list.mount(container);

        expect(rendered.children[0].className).toBe('todo-item todo-item--done');
        expect(rendered.children[1].className).toBe('todo-item');
    });
});

describe('Modal', () => {
    let container: HTMLElement;

    beforeEach(() => {
        container = document.createElement('div');
        document.body.replaceChildren(container);
    });

    it('affiche le titre et le contenu du slot', () => {
        const body = element('p', 'Action irréversible.');
        const modal = new Modal({ title: 'Confirmer ?', children: [body] });

        const rendered = modal.mount(container);

        expect(rendered.querySelector('.modal__title')?.textContent).toBe('Confirmer ?');
        expect(rendered.querySelector('.modal__body')?.contains(body)).toBe(true);
    });

    it('expose le rôle et le libellé d\'accessibilité', () => {
        const modal = new Modal({ title: 'Confirmer ?', children: [] });

        const dialog = modal.mount(container).querySelector('.modal__dialog');

        expect(dialog?.getAttribute('role')).toBe('dialog');
        expect(dialog?.getAttribute('aria-modal')).toBe('true');
        expect(dialog?.getAttribute('aria-label')).toBe('Confirmer ?');
    });

    it('utilise les libellés de boutons par défaut', () => {
        const modal = new Modal({ title: 'Confirmer ?', children: [] });

        const actions = modal.mount(container).querySelectorAll('.modal__actions button');

        expect(actions[0].textContent).toBe('Annuler');
        expect(actions[1].textContent).toBe('Confirmer');
    });

    it('utilise les libellés de boutons personnalisés', () => {
        const modal = new Modal({
            title: 'Supprimer ?',
            children: [],
            cancelLabel: 'Revenir',
            confirmLabel: 'Supprimer',
        });

        const actions = modal.mount(container).querySelectorAll('.modal__actions button');

        expect(actions[0].textContent).toBe('Revenir');
        expect(actions[1].textContent).toBe('Supprimer');
    });

    it('remonte l\'événement de confirmation au parent', () => {
        const onConfirm = vi.fn();
        const modal = new Modal({ title: 'Confirmer ?', children: [], onConfirm });

        const confirmButton = modal.mount(container).querySelectorAll('.modal__actions button')[1];
        confirmButton.dispatchEvent(new Event('click'));

        expect(onConfirm).toHaveBeenCalledTimes(1);
    });

    it('remonte l\'événement d\'annulation au parent', () => {
        const onCancel = vi.fn();
        const modal = new Modal({ title: 'Confirmer ?', children: [], onCancel });

        const cancelButton = modal.mount(container).querySelectorAll('.modal__actions button')[0];
        cancelButton.dispatchEvent(new Event('click'));

        expect(onCancel).toHaveBeenCalledTimes(1);
    });

    it('annule lors d\'un clic sur l\'arrière-plan', () => {
        const onCancel = vi.fn();
        const modal = new Modal({ title: 'Confirmer ?', children: [], onCancel });

        const overlay = modal.mount(container);
        overlay.dispatchEvent(new Event('click'));

        expect(onCancel).toHaveBeenCalledTimes(1);
    });

    it('n\'annule pas lors d\'un clic à l\'intérieur de la boîte de dialogue', () => {
        const onCancel = vi.fn();
        const modal = new Modal({ title: 'Confirmer ?', children: [], onCancel });

        const dialog = modal.mount(container).querySelector('.modal__dialog');
        dialog?.dispatchEvent(new Event('click', { bubbles: true }));

        expect(onCancel).not.toHaveBeenCalled();
    });

    it('ne se ferme pas d\'elle-même : c\'est le parent qui la détruit', () => {
        const modal = new Modal({ title: 'Confirmer ?', children: [], onConfirm: vi.fn() });
        const rendered = modal.mount(container);

        rendered.querySelectorAll('.modal__actions button')[1].dispatchEvent(new Event('click'));

        expect(modal.isMounted()).toBe(true);

        modal.destroy();

        expect(container.contains(rendered)).toBe(false);
    });
});
