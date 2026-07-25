/** Construit un élément HTML par chaînage de méthodes (fluent interface). */
export class TagBuilder {
    private readonly element: HTMLElement;
    private readonly handlers = new Map<string, EventListener>();

    constructor(tag: string) {
        this.element = document.createElement(tag);
    }

    /** Définit le texte de l'élément. */
    withText(text: string): this {
        this.element.textContent = text;
        return this;
    }

    /** Ajoute une classe CSS. */
    withClass(className: string): this {
        this.element.classList.add(className);
        return this;
    }

    /** Définit une propriété de style inline. */
    withStyle(property: string, value: string): this {
        this.element.style.setProperty(property, value);
        return this;
    }

    /** Définit un attribut HTML (id, src, href...). */
    withAttr(name: string, value: string): this {
        this.element.setAttribute(name, value);
        return this;
    }

    /** Attache un gestionnaire d'événement. */
    withEvent(event: string, handler: EventListener): this {
        this.handlers.set(event, handler);
        this.element.addEventListener(event, handler);
        return this;
    }

    /** Ajoute un élément enfant. */
    withChild(child: HTMLElement): this {
        this.element.appendChild(child);
        return this;
    }

    /** Retire une classe CSS. */
    withoutClass(className: string): this {
        this.element.classList.remove(className);
        return this;
    }

    /** Détache le gestionnaire précédemment attaché pour cet événement. */
    withoutEvent(event: string): this {
        const handler = this.handlers.get(event);
        if (handler) {
            this.element.removeEventListener(event, handler);
            this.handlers.delete(event);
        }
        return this;
    }

    /** Construit et retourne l'élément HTML final. */
    build(): HTMLElement {
        return this.element;
    }
}
