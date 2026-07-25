import { TagBuilder } from './builder';

/** Types d'éléments HTML que la Factory sait produire. */
export type ElementType = 'button' | 'div' | 'img' | 'hr' | 'input' | 'h1' | 'span' | 'p';

/** Configuration déclarative d'un élément HTML. */
export interface TagConfig {
    text?: string;
    className?: string;
    src?: string;
    children?: HTMLElement[];
    attributes?: Record<string, string>;
    events?: Record<string, EventListener>;
}

/** Contrat commun à tout élément produit par la Factory. */
export interface Tag {
    /** Construit et retourne l'élément DOM correspondant. */
    toHtml(): HTMLElement;
}

/** Applique une TagConfig à un élément HTML en délégant la construction au TagBuilder. */
abstract class BaseTag implements Tag {
    protected constructor(
        private readonly tagName: string,
        protected readonly config: TagConfig,
    ) {}

    toHtml(): HTMLElement {
        const builder = new TagBuilder(this.tagName);

        if (this.config.text) builder.withText(this.config.text);
        if (this.config.className) builder.withClass(this.config.className);
        if (this.config.src) builder.withAttr('src', this.config.src);

        if (this.config.attributes) {
            for (const [name, value] of Object.entries(this.config.attributes)) {
                builder.withAttr(name, value);
            }
        }
        if (this.config.events) {
            for (const [event, handler] of Object.entries(this.config.events)) {
                builder.withEvent(event, handler);
            }
        }
        if (this.config.children) {
            for (const child of this.config.children) {
                builder.withChild(child);
            }
        }

        return builder.build();
    }
}

/** Bouton `<button>`. */
export class ButtonTag extends BaseTag {
    constructor(config: TagConfig) {
        super('button', config);
    }
}

/** Conteneur `<div>`. */
export class DivTag extends BaseTag {
    constructor(config: TagConfig) {
        super('div', config);
    }
}

/** Image `<img>` (utiliser `config.src` pour la source). */
export class ImageTag extends BaseTag {
    constructor(config: TagConfig) {
        super('img', config);
    }
}

/** Séparateur `<hr>`. */
export class HorizontalRuleTag extends BaseTag {
    constructor(config: TagConfig) {
        super('hr', config);
    }
}

/** Champ de saisie `<input>` (type, placeholder... via `config.attributes`). */
export class InputTag extends BaseTag {
    constructor(config: TagConfig) {
        super('input', config);
    }
}

/** Titre `<h1>`. */
export class HeadingTag extends BaseTag {
    constructor(config: TagConfig) {
        super('h1', config);
    }
}

/** Élément en ligne `<span>`. */
export class SpanTag extends BaseTag {
    constructor(config: TagConfig) {
        super('span', config);
    }
}

/** Paragraphe `<p>`. */
export class ParagraphTag extends BaseTag {
    constructor(config: TagConfig) {
        super('p', config);
    }
}

/** Crée rapidement un élément HTML courant à partir de son type et d'une config. */
export class TagFactory {
    private static readonly creators: Record<ElementType, (config: TagConfig) => Tag> = {
        button: (config) => new ButtonTag(config),
        div: (config) => new DivTag(config),
        img: (config) => new ImageTag(config),
        hr: (config) => new HorizontalRuleTag(config),
        input: (config) => new InputTag(config),
        h1: (config) => new HeadingTag(config),
        span: (config) => new SpanTag(config),
        p: (config) => new ParagraphTag(config),
    };

    /** Crée l'élément HTML correspondant au type demandé. */
    static create(type: ElementType, config: TagConfig = {}): HTMLElement {
        return this.creators[type](config).toHtml();
    }
}
