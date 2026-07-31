import { Component, type SlotContent } from '../core/component';
import { TagBuilder } from '../core/builder';

/** Props de {@link Card}. */
export interface CardProps {
    /** Titre affiché en en-tête. Omis, l'en-tête n'est pas rendu. */
    title?: string;
    /** Slot principal : contenu du corps de la carte. */
    children: readonly SlotContent[];
    /** Slot secondaire : contenu du pied de carte (actions, méta-données...). */
    footer?: readonly SlotContent[];
    [key: string]: unknown;
}

/**
 * Carte réutilisable composée de trois zones : un en-tête optionnel, un slot principal
 * (`children`) et un slot de pied optionnel (`footer`).
 *
 * Le composant ne connaît pas la nature de son contenu : il reçoit des éléments DOM ou des
 * composants enfants et se contente de les placer, ce qui le rend réutilisable dans
 * n'importe quel contexte.
 *
 * @example
 * new Card({
 *   title: 'Produit',
 *   children: [new TagBuilder('p').withText('Description').build()],
 *   footer: [new Button({ label: 'Acheter', onClick: buy })],
 * });
 */
export class Card extends Component<CardProps> {
    constructor(props: CardProps) {
        super(props);
    }

    render(): HTMLElement {
        const card = new TagBuilder('article').withClass('card').build();

        if (this.props.title) {
            card.appendChild(
                new TagBuilder('h2').withClass('card__title').withText(this.props.title).build(),
            );
        }

        const body = new TagBuilder('div').withClass('card__body').build();
        this.mountSlot(body, this.props.children);
        card.appendChild(body);

        if (this.props.footer && this.props.footer.length > 0) {
            const footer = new TagBuilder('div').withClass('card__footer').build();
            this.mountSlot(footer, this.props.footer);
            card.appendChild(footer);
        }

        return card;
    }
}
