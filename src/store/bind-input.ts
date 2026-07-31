import { AppStore } from './app-store';

/**
 * Relie un `<input>` à une clé du store : la saisie met à jour le store, et toute mise à
 * jour du store (venant d'ailleurs) répercute la nouvelle valeur dans l'input — binding
 * bidirectionnel.
 * @returns une fonction de désabonnement qui retire l'écouteur DOM et l'abonnement au store.
 */
export function bindInput(store: AppStore, key: string, input: HTMLInputElement): () => void {
    const onInput = (): void => {
        store.setState(key, input.value);
    };
    input.addEventListener('input', onInput);

    const unsubscribe = store.subscribe<string>(key, (value) => {
        if (input.value !== value) {
            input.value = value ?? '';
        }
    });

    return () => {
        input.removeEventListener('input', onInput);
        unsubscribe();
    };
}