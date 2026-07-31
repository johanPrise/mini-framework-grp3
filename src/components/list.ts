import { Component, type SlotContent } from '../core/component';
import { TagBuilder } from '../core/builder';

/** Contenu retourné par `renderItem` : un élément unique ou plusieurs, au choix de l'appelant. */
export type ItemContent = SlotContent | readonly SlotContent[];

/** Props de {@link List}. */
export interface ListProps<T> {
    /** Données à afficher, dans l'ordre de rendu. */
    items: readonly T[];
    /** Rendu d'un élément : c'est l'appelant qui décide de la forme de chaque ligne (slot). */
    renderItem: (item: T, index: number) => ItemContent;
    /** Message affiché lorsque `items` est vide. */
    emptyMessage?: string;
    /** Classe(s) CSS appliquée(s) au `<ul>`. */
    className?: string;
    /** Classe(s) CSS de chaque `<li>`, éventuellement calculée(s) selon l'élément. */
    itemClassName?: string | ((item: T, index: number) => string);
    [key: string]: unknown;
}

/** Indique si le contenu retourné par `renderItem` est une liste d'éléments. */
function isMultiple(content: ItemContent): content is readonly SlotContent[] {
    return Array.isArray(content);
}

/** Applique une chaîne de classes séparées par des espaces à un élément. */
function applyClasses(element: HTMLElement, classNames: string): void {
    for (const className of classNames.split(/\s+/).filter(Boolean)) {
        element.classList.add(className);
    }
}

/**
 * Liste générique et réutilisable : elle gère la structure (`<ul>`/`<li>`), le cas vide et le
 * cycle de vie des lignes, mais délègue entièrement le rendu de chaque élément à la fonction
 * `renderItem` fournie par le parent (slot paramétré).
 *
 * @template T Type des éléments affichés.
 *
 * @example
 * new List<Product>({
 *   items: products,
 *   className: 'product-list',
 *   itemClassName: (product) => (product.sold ? 'product product--sold' : 'product'),
 *   renderItem: (product) => [badge(product), title(product)],
 *   emptyMessage: 'Aucun produit pour le moment.',
 * });
 */
export class List<T> extends Component<ListProps<T>> {
    constructor(props: ListProps<T>) {
        super(props);
    }

    render(): HTMLElement {
        if (this.props.items.length === 0) {
            return new TagBuilder('p')
                .withClass('empty-state')
                .withText(this.props.emptyMessage ?? 'Aucun élément.')
                .build();
        }

        const list = new TagBuilder('ul').build();
        applyClasses(list, this.props.className ?? 'list');

        this.props.items.forEach((item, index) => {
            const row = new TagBuilder('li').build();
            applyClasses(row, this.resolveItemClass(item, index));

            const content = this.props.renderItem(item, index);
            this.mountSlot(row, isMultiple(content) ? content : [content]);

            list.appendChild(row);
        });

        return list;
    }

    /** Résout les classes CSS d'une ligne, que `itemClassName` soit fixe ou calculé. */
    private resolveItemClass(item: T, index: number): string {
        const { itemClassName } = this.props;
        if (typeof itemClassName === 'function') {
            return itemClassName(item, index);
        }
        return itemClassName ?? 'list__item';
    }
}
