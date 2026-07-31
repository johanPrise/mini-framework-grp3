import { AppStore } from './app-store';
import { debounce } from '../utils/debounce';

/**
 * Relie un `<input>` à une clé du store : la saisie met à jour le store, et toute mise à
 * jour du store (venant d'ailleurs) répercute la nouvelle valeur dans l'input — binding
 * bidirectionnel.
 * @param debounceMs Délai (ms) avant d'écrire dans le store après la dernière frappe.
 * `0` (défaut) écrit à chaque frappe, comme avant.
 * @returns une fonction de désabonnement qui retire l'écouteur DOM et l'abonnement au store.
 */
export function bindInput(
    store: AppStore,
    key: string,
    input: HTMLInputElement,
    debounceMs = 0,
): () => void {
    const writeToStore = (): void => store.setState(key, input.value);
    const onInput = debounceMs > 0 ? debounce(writeToStore, debounceMs) : writeToStore;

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