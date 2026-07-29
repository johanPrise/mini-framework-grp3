// @vitest-environment jsdom
import { describe, expect, it } from 'vitest';
import {
    EmailRule,
    FormValidator,
    MinLengthRule,
    PatternRule,
    RequiredRule,
} from './validation';

describe('RequiredRule', () => {
    it('rejette une valeur vide ou faite uniquement d\'espaces', () => {
        const rule = new RequiredRule();
        expect(rule.validate('')).toBe('Ce champ est requis.');
        expect(rule.validate('   ')).toBe('Ce champ est requis.');
    });

    it('accepte une valeur non vide', () => {
        const rule = new RequiredRule();
        expect(rule.validate('Fayad')).toBeNull();
    });
});

describe('EmailRule', () => {
    it('rejette un format invalide', () => {
        const rule = new EmailRule();
        expect(rule.validate('pas-un-email')).toBe('Adresse email invalide.');
    });

    it('accepte un email valide', () => {
        const rule = new EmailRule();
        expect(rule.validate('test@example.com')).toBeNull();
    });

    it('laisse RequiredRule gérer le champ vide', () => {
        const rule = new EmailRule();
        expect(rule.validate('')).toBeNull();
    });
});

describe('MinLengthRule', () => {
    it('rejette une valeur trop courte', () => {
        const rule = new MinLengthRule(5);
        expect(rule.validate('abc')).toBe('5 caractères minimum requis.');
    });

    it('accepte une valeur de longueur suffisante', () => {
        const rule = new MinLengthRule(5);
        expect(rule.validate('abcdef')).toBeNull();
    });
});

describe('PatternRule', () => {
    it('rejette une valeur qui ne respecte pas le pattern', () => {
        const rule = new PatternRule(/^\d+$/, 'Chiffres uniquement.');
        expect(rule.validate('abc')).toBe('Chiffres uniquement.');
    });

    it('accepte une valeur conforme au pattern', () => {
        const rule = new PatternRule(/^\d+$/, 'Chiffres uniquement.');
        expect(rule.validate('12345')).toBeNull();
    });
});

describe('FormValidator', () => {
    const validator = new FormValidator({
        email: [new RequiredRule(), new EmailRule()],
        password: [new RequiredRule(), new MinLengthRule(8)],
    });

    it('valide un objet de valeurs et regroupe les erreurs par champ', () => {
        const errors = validator.validate({ email: 'invalide', password: 'abc' });
        expect(errors.email).toEqual(['Adresse email invalide.']);
        expect(errors.password).toEqual(['8 caractères minimum requis.']);
    });

    it('ne retourne aucune erreur pour des valeurs valides', () => {
        const errors = validator.validate({ email: 'a@b.com', password: 'motdepasse123' });
        expect(Object.keys(errors)).toHaveLength(0);
    });

    it('isValid retourne true si l\'objet d\'erreurs est vide', () => {
        expect(FormValidator.isValid({})).toBe(true);
        expect(FormValidator.isValid({ email: ['erreur'] })).toBe(false);
    });

    it('validateForm lit les valeurs du DOM, valide et affiche les erreurs', () => {
        document.body.innerHTML = `
            <form>
                <input name="email" value="invalide" />
                <span data-error-for="email"></span>
                <input name="password" value="abc" />
                <span data-error-for="password"></span>
            </form>
        `;
        const form = document.querySelector('form') as HTMLFormElement;

        const errors = validator.validateForm(form);

        expect(errors.email).toBeDefined();
        expect(form.querySelector('[data-error-for="email"]')?.textContent).toBe(
            'Adresse email invalide.',
        );
        expect(form.querySelector('[data-error-for="password"]')?.classList.contains('field-error--visible')).toBe(
            true,
        );
    });

    it('displayErrors efface les messages pour les champs redevenus valides', () => {
        document.body.innerHTML = `
            <form>
                <span data-error-for="email">Ancienne erreur</span>
            </form>
        `;
        const form = document.querySelector('form') as HTMLFormElement;

        validator.displayErrors(form, {});

        const target = form.querySelector('[data-error-for="email"]');
        expect(target?.textContent).toBe('');
        expect(target?.classList.contains('field-error--visible')).toBe(false);
    });
});