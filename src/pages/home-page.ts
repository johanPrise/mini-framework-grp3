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
        const patterns = ['Builder', 'Factory', 'Singleton', 'Strategy', 'Observer', 'Router'];

        const tagList = new TagBuilder('ul').withClass('pattern-tags');
        for (const pattern of patterns) {
            tagList.withChild(new TagBuilder('li').withText(pattern).build());
        }

        return new TagBuilder('section')
            .withClass('page')
            .withChild(new TagBuilder('p').withClass('eyebrow').withText('Mini-framework — projet pédagogique').build())
            .withChild(new TagBuilder('h1').withText('Gestionnaire de tâches').build())
            .withChild(new TagBuilder('hr').withClass('rule').build())
            .withChild(
                new TagBuilder('p')
                    .withClass('lede')
                    .withText('Une démo CRUD construite à la main, sans framework, pour faire tourner chaque design pattern du cours en conditions réelles.')
                    .build(),
            )
            .withChild(tagList.build())
            .withChild(navLink(this.props.router, '/todos', 'Ouvrir le dossier de tâches →', 'btn-stamp'))
            .build();
    }
}