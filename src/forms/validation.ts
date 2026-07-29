/** Résultat de la validation d'une valeur : `null` si valide, sinon message d'erreur. */
export type ValidationResult = string | null;

/** Stratégie de validation d'un champ de formulaire (Strategy pattern). */
export interface ValidationStrategy {
    /** Valide `value` et retourne un message d'erreur, ou `null` si la valeur est valide. */
    validate(value: string): ValidationResult;
}

/** Valide qu'une valeur n'est pas vide (espaces exclus). */
export class RequiredRule implements ValidationStrategy {
    constructor(private readonly message: string = 'Ce champ est requis.') {}

    validate(value: string): ValidationResult {
        return value.trim().length > 0 ? null : this.message;
    }
}

/** Valide qu'une valeur respecte un format d'email basique. */
export class EmailRule implements ValidationStrategy {
    private static readonly PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

    constructor(private readonly message: string = 'Adresse email invalide.') {}

    validate(value: string): ValidationResult {
        if (value.length === 0) return null; // délègue le cas vide à RequiredRule
        return EmailRule.PATTERN.test(value) ? null : this.message;
    }
}

/** Valide qu'une valeur atteint une longueur minimale. */
export class MinLengthRule implements ValidationStrategy {
    constructor(
        private readonly min: number,
        private readonly message: string = `${min} caractères minimum requis.`,
    ) {}

    validate(value: string): ValidationResult {
        if (value.length === 0) return null;
        return value.length >= this.min ? null : this.message;
    }
}

/** Valide qu'une valeur respecte une expression régulière donnée. */
export class PatternRule implements ValidationStrategy {
    constructor(
        private readonly pattern: RegExp,
        private readonly message: string = 'Format invalide.',
    ) {}

    validate(value: string): ValidationResult {
        if (value.length === 0) return null;
        return this.pattern.test(value) ? null : this.message;
    }
}

/** Ensemble de stratégies de validation, associées à un nom de champ. */
export type FieldRules = Record<string, ValidationStrategy[]>;

/** Erreurs de validation regroupées par nom de champ. */
export type ValidationErrors = Record<string, string[]>;

/**
 * Validateur de formulaire générique : applique des {@link ValidationStrategy} à des champs
 * nommés et permet d'afficher les erreurs correspondantes directement dans le DOM.
 */
export class FormValidator {
    constructor(private readonly rules: FieldRules) {}

    /** Valide un objet de valeurs de champs et retourne les erreurs regroupées par champ. */
    validate(values: Record<string, string>): ValidationErrors {
        const errors: ValidationErrors = {};

        for (const [field, strategies] of Object.entries(this.rules)) {
            const value = values[field] ?? '';
            const fieldErrors = strategies
                .map((strategy) => strategy.validate(value))
                .filter((result): result is string => result !== null);

            if (fieldErrors.length > 0) {
                errors[field] = fieldErrors;
            }
        }

        return errors;
    }

    /** Indique si un objet d'erreurs ne contient aucune erreur. */
    static isValid(errors: ValidationErrors): boolean {
        return Object.keys(errors).length === 0;
    }

    /**
     * Lit les valeurs d'un `<form>` du DOM (via l'attribut `name` des champs), les valide,
     * affiche les erreurs correspondantes et retourne le résultat.
     */
    validateForm(form: HTMLFormElement): ValidationErrors {
        const formData = new FormData(form);
        const values: Record<string, string> = {};

        for (const field of Object.keys(this.rules)) {
            values[field] = String(formData.get(field) ?? '');
        }

        const errors = this.validate(values);
        this.displayErrors(form, errors);
        return errors;
    }

    /**
     * Affiche les messages d'erreur dans les éléments `[data-error-for="<field>"]` du
     * formulaire, et les efface pour les champs redevenus valides.
     */
    displayErrors(form: HTMLFormElement, errors: ValidationErrors): void {
        for (const field of Object.keys(this.rules)) {
            const target = form.querySelector<HTMLElement>(`[data-error-for="${field}"]`);
            if (!target) continue;

            const fieldErrors = errors[field];
            target.textContent = fieldErrors && fieldErrors.length > 0 ? fieldErrors[0] : '';
            target.classList.toggle('field-error--visible', Boolean(fieldErrors?.length));
        }
    }
}