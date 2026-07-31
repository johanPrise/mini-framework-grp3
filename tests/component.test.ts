import { beforeEach, describe, expect, it } from 'vitest';
import { Component, type SlotContent } from '../src/core/component';
import { TagBuilder } from '../src/core/builder';

interface ProbeProps {
    label: string;
    slot?: readonly SlotContent[];
    [key: string]: unknown;
}

/** Composant de test qui journalise les étapes de son cycle de vie. */
class ProbeComponent extends Component<ProbeProps> {
    /** Hooks appelés, dans l'ordre. */
    readonly lifecycle: string[] = [];

    constructor(props: ProbeProps) {
        super(props);
    }

    render(): HTMLElement {
        const element = new TagBuilder('div').withClass('probe').build();
        element.appendChild(new TagBuilder('span').withText(this.props.label).build());

        if (this.props.slot) {
            this.mountSlot(element, this.props.slot);
        }

        return element;
    }

    protected onMount(): void {
        this.lifecycle.push('mount');
    }

    protected onUpdate(previousProps: ProbeProps): void {
        this.lifecycle.push(`update:${previousProps.label}`);
    }

    protected onDestroy(): void {
        this.lifecycle.push('destroy');
    }
}

describe('Component', () => {
    let container: HTMLElement;

    beforeEach(() => {
        container = document.createElement('div');
        document.body.replaceChildren(container);
    });

    it('mount() insère le rendu dans le conteneur et déclenche onMount', () => {
        const component = new ProbeComponent({ label: 'A' });

        const element = component.mount(container);

        expect(container.contains(element)).toBe(true);
        expect(element.textContent).toBe('A');
        expect(component.lifecycle).toEqual(['mount']);
    });

    it('isMounted() et getElement() reflètent l\'état du composant', () => {
        const component = new ProbeComponent({ label: 'A' });

        expect(component.isMounted()).toBe(false);
        expect(component.getElement()).toBeNull();

        const element = component.mount(container);

        expect(component.isMounted()).toBe(true);
        expect(component.getElement()).toBe(element);
    });

    it('update() fusionne les props, re-rend et déclenche onUpdate', () => {
        const component = new ProbeComponent({ label: 'A' });
        component.mount(container);

        component.update({ label: 'B' });

        expect(component.getElement()?.textContent).toBe('B');
        expect(component.lifecycle).toEqual(['mount', 'update:A']);
    });

    it('update() remplace l\'élément monté dans le DOM', () => {
        const component = new ProbeComponent({ label: 'A' });
        const first = component.mount(container);

        component.update({ label: 'B' });

        expect(container.contains(first)).toBe(false);
        expect(container.contains(component.getElement())).toBe(true);
        expect(container.children).toHaveLength(1);
    });

    it('update() est sans effet si le composant n\'est pas monté', () => {
        const component = new ProbeComponent({ label: 'A' });

        component.update({ label: 'B' });

        expect(component.lifecycle).toEqual([]);
        expect(component.getElement()).toBeNull();
    });

    it('destroy() retire l\'élément du DOM et déclenche onDestroy', () => {
        const component = new ProbeComponent({ label: 'A' });
        const element = component.mount(container);

        component.destroy();

        expect(container.contains(element)).toBe(false);
        expect(component.isMounted()).toBe(false);
        expect(component.getElement()).toBeNull();
        expect(component.lifecycle).toEqual(['mount', 'destroy']);
    });

    it('destroy() est sans effet sur un composant jamais monté', () => {
        const component = new ProbeComponent({ label: 'A' });

        component.destroy();

        expect(component.lifecycle).toEqual([]);
    });

    it('mountSlot() insère les éléments DOM fournis en slot', () => {
        const injected = new TagBuilder('em').withText('injecté').build();
        const component = new ProbeComponent({ label: 'A', slot: [injected] });

        const element = component.mount(container);

        expect(element.contains(injected)).toBe(true);
    });

    it('mountSlot() monte les composants enfants et déclenche leur onMount', () => {
        const child = new ProbeComponent({ label: 'enfant' });
        const parent = new ProbeComponent({ label: 'parent', slot: [child] });

        parent.mount(container);

        expect(child.isMounted()).toBe(true);
        expect(child.lifecycle).toEqual(['mount']);
        expect(parent.getElement()?.textContent).toContain('enfant');
    });

    it('destroy() détruit en cascade les composants enfants montés en slot', () => {
        const child = new ProbeComponent({ label: 'enfant' });
        const parent = new ProbeComponent({ label: 'parent', slot: [child] });
        parent.mount(container);

        parent.destroy();

        expect(child.isMounted()).toBe(false);
        expect(child.lifecycle).toEqual(['mount', 'destroy']);
    });
});
