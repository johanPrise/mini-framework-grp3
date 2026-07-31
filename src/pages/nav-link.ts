import { Router } from '../router/router';
import { TagBuilder } from '../core/builder';

/**
 * Crée un lien `<a>` qui navigue via le {@link Router} (pushState) au lieu de recharger la page.
 * @param router Routeur utilisé pour la navigation.
 * @param path Chemin cible, ex: '/todos'.
 * @param label Texte affiché du lien.
 * @param className Classe(s) CSS optionnelle(s) à appliquer.
 */
export function navLink(router: Router, path: string, label: string, className?: string): HTMLElement {
    const builder = new TagBuilder('a')
        .withAttr('href', path)
        .withText(label)
        .withEvent('click', (event) => {
            event.preventDefault();
            router.navigate(path);
        });

    if (className) {
        builder.withClass(className);
    }

    return builder.build();
}