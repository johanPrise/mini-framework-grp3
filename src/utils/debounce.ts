/**
 * Retarde l'exécution de `fn` jusqu'à ce que `delayMs` millisecondes se soient écoulées
 * sans nouvel appel. Chaque appel pendant le délai annule le précédent et relance le minuteur.
 *
 * Utile pour éviter d'écrire dans le store (et donc de déclencher un re-render) à chaque
 * frappe clavier, par exemple sur un champ de recherche ou un brouillon de formulaire.
 *
 * @param fn Fonction à exécuter une fois le délai écoulé.
 * @param delayMs Délai d'inactivité requis avant exécution, en millisecondes.
 * @returns Une fonction "debouncée" avec la même signature que `fn`.
 *
 * @example
 * const onSearch = debounce((query: string) => api.search(query), 300);
 * input.addEventListener('input', () => onSearch(input.value));
 */
export function debounce<Args extends unknown[]>(
    fn: (...args: Args) => void,
    delayMs: number,
): (...args: Args) => void {
    let timer: ReturnType<typeof setTimeout> | undefined;

    return (...args: Args): void => {
        if (timer !== undefined) {
            clearTimeout(timer);
        }
        timer = setTimeout(() => fn(...args), delayMs);
    };
}