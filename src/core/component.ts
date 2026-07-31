/** Type générique des props passées à un composant. */
export type ComponentProps = Record<string, unknown>;

/**
 * Contenu injectable dans un slot : soit un élément DOM déjà construit, soit un composant
 * enfant dont le cycle de vie sera pris en charge par le parent.
 */
export type SlotContent = HTMLElement | Component;

/**
 * Classe de base d'un composant à cycle de vie.
 *
 * Cycle de vie :
 * - `render()` : produit l'élément DOM du composant (à implémenter).
 * - `onMount()` : appelé juste après l'insertion dans le DOM.
 * - `onUpdate(previousProps)` : appelé après une mise à jour des props et un nouveau rendu.
 * - `onDestroy()` : appelé juste avant le retrait du DOM (nettoyage des abonnements, timers...).
 *
 * @template P Type des props du composant.
 */
export abstract class Component<P extends ComponentProps = ComponentProps> {
    /** Props courantes du composant. */
    protected props: P;

    private mountedElement: HTMLElement | null = null;
    private readonly children: Component[] = [];
    private mounted = false;

    protected constructor(props: P) {
        this.props = props;
    }

    /** Construit et retourne l'élément DOM représentant l'état courant du composant. */
    abstract render(): HTMLElement;

    /** Hook appelé une fois le composant monté dans le DOM. À surcharger si besoin. */
    protected onMount(): void {
        /* no-op par défaut */
    }

    /** Hook appelé après une mise à jour des props (et le nouveau rendu). À surcharger si besoin. */
    protected onUpdate(_previousProps: P): void {
        /* no-op par défaut */
    }

    /** Hook appelé juste avant la destruction du composant. À surcharger si besoin. */
    protected onDestroy(): void {
        /* no-op par défaut */
    }

    /**
     * Monte le composant dans un conteneur DOM.
     * @param container Élément parent dans lequel insérer le composant.
     * @returns L'élément DOM monté.
     */
    mount(container: HTMLElement): HTMLElement {
        this.mountedElement = this.render();
        container.appendChild(this.mountedElement);
        this.mounted = true;
        this.onMount();
        return this.mountedElement;
    }

    /**
     * Met à jour les props du composant, régénère son rendu et le remplace dans le DOM.
     * Sans effet si le composant n'est pas encore monté.
     */
    update(newProps: Partial<P>): void {
        if (!this.mounted || !this.mountedElement) {
            return;
        }

        const previousProps = this.props;
        this.props = { ...this.props, ...newProps };

        const newElement = this.render();
        this.mountedElement.replaceWith(newElement);
        this.mountedElement = newElement;

        this.onUpdate(previousProps);
    }

    /** Détruit le composant : détruit récursivement ses enfants puis se retire du DOM. */
    destroy(): void {
        if (!this.mounted) {
            return;
        }

        for (const child of this.children) {
            child.destroy();
        }
        this.children.length = 0;

        this.onDestroy();
        this.mountedElement?.remove();
        this.mountedElement = null;
        this.mounted = false;
    }

    /** Enregistre un composant enfant, détruit automatiquement quand le parent l'est. */
    protected addChild(child: Component): void {
        this.children.push(child);
    }

    /**
     * Insère le contenu d'un slot dans `container`. Les composants enfants y sont montés
     * (leur `onMount` est déclenché) et enregistrés, pour que `destroy()` les détruise en
     * cascade — c'est ce qui évite les fuites mémoire lors d'un changement de page.
     *
     * @param container Élément parent recevant le contenu du slot.
     * @param content Éléments DOM et/ou composants à insérer, dans l'ordre.
     */
    protected mountSlot(container: HTMLElement, content: readonly SlotContent[]): void {
        for (const item of content) {
            if (item instanceof Component) {
                item.mount(container);
                this.addChild(item);
            } else {
                container.appendChild(item);
            }
        }
    }

    /** Retourne l'élément DOM actuellement monté, ou `null` si le composant n'est pas monté. */
    getElement(): HTMLElement | null {
        return this.mountedElement;
    }

    /** Indique si le composant est actuellement monté dans le DOM. */
    isMounted(): boolean {
        return this.mounted;
    }
}