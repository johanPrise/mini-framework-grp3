import { Component, type SlotContent } from '../core/component';
import { TagBuilder } from '../core/builder';

/** Props de {@link Modal}. */
export interface ModalProps {
    /** Titre affiché en en-tête de la boîte de dialogue. */
    title: string;
    /** Slot principal : contenu libre du corps de la modale. */
    children: readonly SlotContent[];
    /** Libellé du bouton de confirmation. */
    confirmLabel?: string;
    /** Libellé du bouton d'annulation. */
    cancelLabel?: string;
    /** Événement remontant : l'utilisateur a confirmé. */
    onConfirm?: () => void;
    /** Événement remontant : l'utilisateur a annulé (bouton, croix ou clic sur l'arrière-plan). */
    onCancel?: () => void;
    [key: string]: unknown;
}

/**
 * Boîte de dialogue modale réutilisable.
 *
 * Illustre la communication parent-enfant dans les deux sens : le parent passe des props
 * descendantes (`title`, `children`) et reçoit les événements remontants via les callbacks
 * `onConfirm` / `onCancel`. La modale ne décide jamais elle-même de sa fermeture : elle se
 * contente de signaler l'intention, c'est le parent qui garde le contrôle.
 *
 * @example
 * const modal = new Modal({
 *   title: 'Supprimer la tâche ?',
 *   children: [new TagBuilder('p').withText('Cette action est irréversible.').build()],
 *   onConfirm: () => { void remove(); modal.destroy(); },
 *   onCancel: () => modal.destroy(),
 * });
 * modal.mount(document.body);
 */
export class Modal extends Component<ModalProps> {
    constructor(props: ModalProps) {
        super(props);
    }

    render(): HTMLElement {
        const dialog = new TagBuilder('div')
            .withClass('modal__dialog')
            .withAttr('role', 'dialog')
            .withAttr('aria-modal', 'true')
            .withAttr('aria-label', this.props.title)
            .build();

        dialog.appendChild(
            new TagBuilder('h2').withClass('modal__title').withText(this.props.title).build(),
        );

        const body = new TagBuilder('div').withClass('modal__body').build();
        this.mountSlot(body, this.props.children);
        dialog.appendChild(body);

        dialog.appendChild(
            new TagBuilder('div')
                .withClass('modal__actions')
                .withChild(
                    new TagBuilder('button')
                        .withClass('btn-ghost')
                        .withText(this.props.cancelLabel ?? 'Annuler')
                        .withEvent('click', () => this.props.onCancel?.())
                        .build(),
                )
                .withChild(
                    new TagBuilder('button')
                        .withClass('btn-stamp')
                        .withText(this.props.confirmLabel ?? 'Confirmer')
                        .withEvent('click', () => this.props.onConfirm?.())
                        .build(),
                )
                .build(),
        );

        return new TagBuilder('div')
            .withClass('modal')
            .withEvent('click', (event) => {
                if (event.target === event.currentTarget) {
                    this.props.onCancel?.();
                }
            })
            .withChild(dialog)
            .build();
    }
}
