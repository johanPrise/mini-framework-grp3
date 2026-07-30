import { Component } from '../core/component';
import { TagBuilder } from '../core/builder';
import { Router } from '../core/router';
import { navLink } from './nav-link';

interface HomePageProps {
    router: Router;
    [key: string]: unknown;
}

/** Page d'accueil : présentation rapide et lien vers la liste des tâches. */
export class HomePage extends Component<HomePageProps> {
    constructor(props: HomePageProps) {
        super(props);
    }

    render(): HTMLElement {
        return new TagBuilder('section')
            .withClass('page')
            .withChild(new TagBuilder('h1').withText('Mini-Framework — Gestionnaire de tâches').build())
            .withChild(
                new TagBuilder('p')
                    .withText('Démo CRUD construite avec le mini-framework maison : Builder, Factory, Singleton, Strategy, Observer, composants, router et client HTTP.')
                    .build(),
            )
            .withChild(navLink(this.props.router, '/todos', 'Voir mes tâches →', 'btn-primary'))
            .build();
    }
}