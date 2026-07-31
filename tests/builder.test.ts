import { describe, expect, it, vi } from 'vitest';
import { TagBuilder } from '../src/core/builder';

describe('TagBuilder', () => {
    it('build() retourne un élément du tag demandé', () => {
        const element = new TagBuilder('section').build();

        expect(element.tagName).toBe('SECTION');
    });

    it('withText() définit le texte de l\'élément', () => {
        const element = new TagBuilder('p').withText('Bonjour').build();

        expect(element.textContent).toBe('Bonjour');
    });

    it('withClass() ajoute une classe CSS', () => {
        const element = new TagBuilder('div').withClass('card').build();

        expect(element.classList.contains('card')).toBe(true);
    });

    it('withClass() cumule les classes successives', () => {
        const element = new TagBuilder('div').withClass('card').withClass('card--active').build();

        expect(element.classList.contains('card')).toBe(true);
        expect(element.classList.contains('card--active')).toBe(true);
    });

    it('withStyle() définit une propriété de style inline', () => {
        const element = new TagBuilder('div').withStyle('width', '200px').build();

        expect(element.style.width).toBe('200px');
    });

    it('withAttr() définit un attribut HTML', () => {
        const element = new TagBuilder('img').withAttr('src', '/logo.png').build();

        expect(element.getAttribute('src')).toBe('/logo.png');
    });

    it('withEvent() attache un gestionnaire déclenché par l\'événement', () => {
        const handler = vi.fn();
        const element = new TagBuilder('button').withEvent('click', handler).build();

        element.dispatchEvent(new Event('click'));

        expect(handler).toHaveBeenCalledTimes(1);
    });

    it('withChild() ajoute un élément enfant', () => {
        const child = new TagBuilder('span').withText('enfant').build();
        const element = new TagBuilder('div').withChild(child).build();

        expect(element.children).toHaveLength(1);
        expect(element.firstElementChild).toBe(child);
    });

    it('withoutClass() retire une classe précédemment ajoutée', () => {
        const element = new TagBuilder('div').withClass('card').withoutClass('card').build();

        expect(element.classList.contains('card')).toBe(false);
    });

    it('withoutEvent() détache le gestionnaire précédemment attaché', () => {
        const handler = vi.fn();
        const element = new TagBuilder('button')
            .withEvent('click', handler)
            .withoutEvent('click')
            .build();

        element.dispatchEvent(new Event('click'));

        expect(handler).not.toHaveBeenCalled();
    });

    it('withoutEvent() est sans effet si aucun gestionnaire n\'est enregistré', () => {
        const element = new TagBuilder('button').withoutEvent('click').build();

        expect(element.tagName).toBe('BUTTON');
    });

    it('les méthodes with* sont chaînables et retournent le même builder', () => {
        const builder = new TagBuilder('div');

        expect(builder.withText('a')).toBe(builder);
        expect(builder.withClass('b')).toBe(builder);
        expect(builder.withStyle('color', 'red')).toBe(builder);
        expect(builder.withAttr('id', 'c')).toBe(builder);
    });

    it('compose un arbre DOM complet par chaînage', () => {
        const card = new TagBuilder('div')
            .withClass('card')
            .withChild(new TagBuilder('h2').withText('Titre').build())
            .withChild(new TagBuilder('p').withText('Description').build())
            .build();

        expect(card.classList.contains('card')).toBe(true);
        expect(card.children).toHaveLength(2);
        expect(card.querySelector('h2')?.textContent).toBe('Titre');
        expect(card.querySelector('p')?.textContent).toBe('Description');
    });
});
