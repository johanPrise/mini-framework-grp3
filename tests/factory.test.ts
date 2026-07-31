import { describe, expect, it, vi } from 'vitest';
import {
    ButtonTag,
    DivTag,
    HeadingTag,
    HorizontalRuleTag,
    ImageTag,
    InputTag,
    ParagraphTag,
    SpanTag,
    TagFactory,
    type ElementType,
} from '../src/core/factory';

describe('TagFactory', () => {
    it('create() produit le bon élément pour chaque type supporté', () => {
        const expected: Record<ElementType, string> = {
            button: 'BUTTON',
            div: 'DIV',
            img: 'IMG',
            hr: 'HR',
            input: 'INPUT',
            h1: 'H1',
            span: 'SPAN',
            p: 'P',
        };

        for (const [type, tagName] of Object.entries(expected)) {
            expect(TagFactory.create(type as ElementType).tagName).toBe(tagName);
        }
    });

    it('create() fonctionne sans configuration', () => {
        const element = TagFactory.create('hr');

        expect(element.tagName).toBe('HR');
        expect(element.attributes).toHaveLength(0);
    });

    it('create() applique le texte et la classe de la configuration', () => {
        const element = TagFactory.create('button', { text: 'Acheter', className: 'btn-primary' });

        expect(element.textContent).toBe('Acheter');
        expect(element.classList.contains('btn-primary')).toBe(true);
    });

    it('create() applique `src` aux images', () => {
        const element = TagFactory.create('img', { src: '/photo.png' });

        expect(element.getAttribute('src')).toBe('/photo.png');
    });

    it('create() applique les attributs arbitraires', () => {
        const element = TagFactory.create('input', {
            attributes: { type: 'checkbox', name: 'done' },
        });

        expect(element.getAttribute('type')).toBe('checkbox');
        expect(element.getAttribute('name')).toBe('done');
    });

    it('create() attache les événements de la configuration', () => {
        const handler = vi.fn();
        const element = TagFactory.create('button', { events: { click: handler } });

        element.dispatchEvent(new Event('click'));

        expect(handler).toHaveBeenCalledTimes(1);
    });

    it('create() insère les enfants dans l\'ordre fourni', () => {
        const first = TagFactory.create('span', { text: 'un' });
        const second = TagFactory.create('span', { text: 'deux' });

        const container = TagFactory.create('div', { children: [first, second] });

        expect(container.children).toHaveLength(2);
        expect(container.children[0]).toBe(first);
        expect(container.children[1]).toBe(second);
    });

    it('create() retourne un nouvel élément à chaque appel', () => {
        const first = TagFactory.create('div');
        const second = TagFactory.create('div');

        expect(first).not.toBe(second);
    });
});

describe('Tags concrets', () => {
    it('toHtml() de chaque classe produit sa propre balise', () => {
        expect(new ButtonTag({}).toHtml().tagName).toBe('BUTTON');
        expect(new DivTag({}).toHtml().tagName).toBe('DIV');
        expect(new ImageTag({}).toHtml().tagName).toBe('IMG');
        expect(new HorizontalRuleTag({}).toHtml().tagName).toBe('HR');
        expect(new InputTag({}).toHtml().tagName).toBe('INPUT');
        expect(new HeadingTag({}).toHtml().tagName).toBe('H1');
        expect(new SpanTag({}).toHtml().tagName).toBe('SPAN');
        expect(new ParagraphTag({}).toHtml().tagName).toBe('P');
    });

    it('toHtml() applique la configuration reçue', () => {
        const paragraph = new ParagraphTag({ text: 'Description', className: 'lede' }).toHtml();

        expect(paragraph.textContent).toBe('Description');
        expect(paragraph.classList.contains('lede')).toBe(true);
    });
});
