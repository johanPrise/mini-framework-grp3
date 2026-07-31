// @vitest-environment jsdom
/**
 * Tests unitaires de {@link Component}.
 *
 * Couvre le cycle de vie complet (`render` -> `mount` -> `update` -> `destroy`) ainsi que
 * les accesseurs d'état (`getElement`, `isMounted`) et la destruction en cascade des enfants.
 */
import { describe, expect, it } from 'vitest';
import { Component, type ComponentProps } from './component';

/** Props du composant de test : un simple label affiché dans un `<div>`. */
interface TestProps extends ComponentProps {
    label: string;
}

/**
 * Implémentation minimale de {@link Component} utilisée pour observer les hooks de cycle
 * de vie (`onMount`, `onUpdate`, `onDestroy`) via des compteurs/traces.
 */
class TestComponent extends Component<TestProps> {
    mountCalls = 0;
    updateCalls: TestProps[] = [];
    destroyCalls = 0;

    constructor(props: TestProps) {
        super(props);
    }

    render(): HTMLElement {
        const el = document.createElement('div');
        el.textContent = this.props.label;
        return el;
    }

    protected onMount(): void {
        this.mountCalls += 1;
    }

    protected onUpdate(previousProps: TestProps): void {
        this.updateCalls.push(previousProps);
    }

    protected onDestroy(): void {
        this.destroyCalls += 1;
    }

    /** Expose `addChild` (protégée) pour tester la destruction en cascade des enfants. */
    exposeAddChild(child: Component): void {
        this.addChild(child);
    }
}

describe('Component', () => {
    it('render() produit un élément DOM reflétant les props', () => {
        const component = new TestComponent({ label: 'Bonjour' });
        expect(component.render().textContent).toBe('Bonjour');
    });

    it('mount() insère le rendu dans le conteneur, marque comme monté et appelle onMount', () => {
        const container = document.createElement('div');
        const component = new TestComponent({ label: 'A' });

        const element = component.mount(container);

        expect(container.contains(element)).toBe(true);
        expect(component.isMounted()).toBe(true);
        expect(component.mountCalls).toBe(1);
    });

    it('update() fusionne les props, re-render dans le DOM et appelle onUpdate avec les anciennes props', () => {
        const container = document.createElement('div');
        const component = new TestComponent({ label: 'A' });
        component.mount(container);

        component.update({ label: 'B' });

        expect(component.getElement()?.textContent).toBe('B');
        expect(container.textContent).toBe('B');
        expect(component.updateCalls).toEqual([{ label: 'A' }]);
    });

    it('update() ne fait rien si le composant n\'est pas monté', () => {
        const component = new TestComponent({ label: 'A' });
        component.update({ label: 'B' });
        expect(component.updateCalls).toHaveLength(0);
    });

    it('destroy() retire l\'élément du DOM, appelle onDestroy et détruit les enfants', () => {
        const container = document.createElement('div');
        const component = new TestComponent({ label: 'A' });
        const child = new TestComponent({ label: 'child' });
        component.mount(container);
        component.exposeAddChild(child);
        child.mount(container);

        component.destroy();

        expect(container.children).toHaveLength(0);
        expect(component.destroyCalls).toBe(1);
        expect(component.isMounted()).toBe(false);
        expect(child.destroyCalls).toBe(1);
    });

    it('destroy() ne fait rien si le composant n\'est pas monté', () => {
        const component = new TestComponent({ label: 'A' });
        component.destroy();
        expect(component.destroyCalls).toBe(0);
    });

    it('getElement() retourne null avant montage puis l\'élément monté', () => {
        const container = document.createElement('div');
        const component = new TestComponent({ label: 'A' });

        expect(component.getElement()).toBeNull();

        component.mount(container);
        expect(component.getElement()).not.toBeNull();
    });

    it('isMounted() reflète l\'état du cycle de vie', () => {
        const container = document.createElement('div');
        const component = new TestComponent({ label: 'A' });

        expect(component.isMounted()).toBe(false);
        component.mount(container);
        expect(component.isMounted()).toBe(true);
        component.destroy();
        expect(component.isMounted()).toBe(false);
    });
});
