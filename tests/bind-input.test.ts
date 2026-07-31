import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { AppStore } from '../src/store/app-store';
import { bindInput } from '../src/store/bind-input';

describe('bindInput', () => {
    let store: AppStore;
    let input: HTMLInputElement;

    beforeEach(() => {
        store = AppStore.getInstance();
        input = document.createElement('input');
        document.body.replaceChildren(input);
    });

    afterEach(() => {
        AppStore.resetForTests();
    });

    /** Simule une saisie utilisateur dans le champ. */
    function type(value: string): void {
        input.value = value;
        input.dispatchEvent(new Event('input'));
    }

    it('la saisie de l\'utilisateur met à jour le store (vue → état)', () => {
        bindInput(store, 'draft', input);

        type('Acheter du pain');

        expect(store.getState<string>('draft')).toBe('Acheter du pain');
    });

    it('une mise à jour du store se répercute dans le champ (état → vue)', () => {
        bindInput(store, 'draft', input);

        store.setState('draft', 'Depuis le store');

        expect(input.value).toBe('Depuis le store');
    });

    it('applique la valeur déjà présente dans le store au moment du binding', () => {
        store.setState('draft', 'Valeur initiale');

        bindInput(store, 'draft', input);

        expect(input.value).toBe('Valeur initiale');
    });

    it('vider la clé du store vide le champ', () => {
        bindInput(store, 'draft', input);
        type('Brouillon');

        store.setState('draft', '');

        expect(input.value).toBe('');
    });

    it('deux champs liés à la même clé restent synchronisés', () => {
        const other = document.createElement('input');
        document.body.appendChild(other);
        bindInput(store, 'draft', input);
        bindInput(store, 'draft', other);

        type('Partagé');

        expect(other.value).toBe('Partagé');
    });

    it('le désabonnement coupe les deux sens du binding', () => {
        const unbind = bindInput(store, 'draft', input);

        unbind();
        type('Ignoré');

        expect(store.getState<string>('draft')).toBeUndefined();

        store.setState('draft', 'Ignoré aussi');

        expect(input.value).toBe('Ignoré');
    });
});
