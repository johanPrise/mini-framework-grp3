# Mini-Framework TypeScript Réactif

Mini-framework Web côté client écrit **en TypeScript pur**, sans aucune bibliothèque externe
(Vite ne sert qu'au bundling, Vitest qu'aux tests). Il implémente les design patterns du cours
— Builder, Factory, Singleton, Strategy, Observer — et s'appuie dessus pour fournir un système
de composants, un routeur, un store global, un client HTTP et un validateur de formulaires.

Une application de démonstration CRUD (gestionnaire de tâches) construite avec ce framework est
incluse.

---

## Démarrage rapide

### Avec Docker (recommandé)

```bash
docker compose up --build
```

- Application : <http://localhost:8080>
- API mock (json-server) : <http://localhost:3001>

### En local

```bash
npm install
npm run mock-api   # dans un premier terminal : API mock sur le port 3001
npm run dev        # dans un second terminal : app sur le port 5173
```

### Scripts disponibles

| Script | Rôle |
| --- | --- |
| `npm run dev` | Serveur de développement Vite |
| `npm run build` | Vérification TypeScript puis build de production |
| `npm run preview` | Prévisualisation du build de production |
| `npm test` | Exécution de la suite de tests Vitest |
| `npm run mock-api` | API REST mock (json-server) sur le port 3001 |

---

## Architecture

```
mini-framework-grp3/
├── src/
│   ├── core/                    # Cœur du framework (les patterns)
│   │   ├── builder.ts           # Builder     — TagBuilder (interface fluide)
│   │   ├── factory.ts           # Factory     — TagFactory + Tags concrets
│   │   ├── singleton.ts         # Singleton   — AppConfig
│   │   ├── strategy.ts          # Strategy    — StorageStrategy + 3 implémentations
│   │   ├── observer.ts          # Observer    — Observable<T>
│   │   └── component.ts         # Composants à cycle de vie + slots
│   ├── components/              # Composants réutilisables (slots)
│   │   ├── card.ts
│   │   ├── list.ts
│   │   └── modal.ts
│   ├── store/                   # État global
│   │   ├── app-store.ts         # Singleton + Observer + Strategy
│   │   ├── todo-filter.ts       # Filtre de la liste, persisté
│   │   └── bind-input.ts        # Binding bidirectionnel input ↔ store
│   ├── router/router.ts         # Routeur SPA (History API)
│   ├── http/                    # Client HTTP et API métier
│   │   ├── client.ts
│   │   └── todos-api.ts
│   ├── forms/validation.ts      # Validation de formulaires (Strategy)
│   ├── pages/                   # Pages de l'application de démo
│   ├── app.ts                   # Point d'entrée de l'application
│   └── main.ts                  # Point d'entrée Vite
├── tests/                       # Suites Vitest (14 fichiers, 145 tests)
├── index.html                   # Point d'entrée HTML
├── Dockerfile                   # Build multi-étapes → Nginx
├── Dockerfile.mock-api          # API mock json-server
├── docker-compose.yml
└── vite.config.ts               # Configuration Vite + Vitest
```

> **Note sur `index.html`** : Vite impose que le point d'entrée HTML soit à la **racine** du
> projet et non dans `public/`. Les fichiers de `public/` sont copiés tels quels, sans être
> transformés : un `index.html` placé là verrait son `<script type="module">` non résolu et le
> build casserait. Son emplacement actuel est donc volontaire.

---

## Les patterns et leur rôle

### Builder — `core/builder.ts`

`TagBuilder` construit des éléments DOM complexes par chaînage, sans constructeur surchargé.
Les méthodes `with*` ajoutent une propriété, les méthodes `without*` la retirent.

```ts
const card = new TagBuilder('div')
    .withClass('card')
    .withChild(new TagBuilder('h2').withText('Titre').build())
    .withEvent('click', () => console.log('clic'))
    .build();
```

### Factory — `core/factory.ts`

Là où le Builder est verbeux pour les cas simples, `TagFactory` crée un élément courant en un
appel. La résolution du type passe par un `Record<ElementType, …>` — **sans `if` ni `switch`**.

```ts
const input = TagFactory.create('input', { attributes: { type: 'checkbox' } });
```

### Singleton — `core/singleton.ts`

`AppConfig` centralise la configuration globale en une instance unique. L'URL de l'API y est
enregistrée au démarrage puis lue par `TodosApi`, pour qu'elle ne soit définie qu'à un endroit.

### Strategy — `core/strategy.ts`

`StorageStrategy` décrit un stockage clé/valeur, décliné en trois implémentations :

| Stratégie | Persistance |
| --- | --- |
| `VolatileStorage` | En mémoire (`Map`) — perdu au rechargement |
| `LocalStorageAdapter` | `localStorage`, avec préfixe de namespace |
| `IndexedDBStorage` | IndexedDB, pour les gros volumes |

**Point clé** : toutes les opérations retournent des `Promise`, ce qui aligne les backends
synchrones (`Map`, `localStorage`) sur la nature asynchrone d'IndexedDB. Le store peut ainsi
changer de stratégie à chaud via `setStrategy()` sans que rien d'autre ne bouge.

### Observer — `core/observer.ts`

`Observable<T>` notifie ses abonnés à chaque nouvelle valeur et retourne une fonction de
désabonnement — indispensable pour éviter les fuites mémoire au démontage d'un composant.

---

## Ce que le framework fournit

### Composants à cycle de vie — `core/component.ts`

Un composant encapsule état, rendu et comportement, avec les hooks `onMount`, `onUpdate` et
`onDestroy`. `destroy()` détruit les enfants **en cascade**, ce qui libère leurs abonnements.

### Composition par slots

`mountSlot()` accepte aussi bien des éléments DOM que des composants enfants, dont il prend en
charge le montage et la destruction. Trois composants réutilisables l'exploitent :

- **`Card`** — en-tête optionnel, slot principal, slot de pied
- **`List<T>`** — structure `<ul>`/`<li>` et cas vide gérés par le composant, rendu de chaque
  ligne délégué au parent via `renderItem`
- **`Modal`** — props descendantes (`title`, `children`) et **événements remontants**
  (`onConfirm`, `onCancel`). La modale ne se ferme jamais d'elle-même : elle signale
  l'intention, le parent décide.

### Store global — `store/app-store.ts`

`AppStore` combine les trois patterns : **Singleton** (instance unique), **Observer** (un
`Observable` par clé, donc un composant ne s'abonne qu'à ce qui le concerne) et **Strategy**
(persistance déléguée). `dispatch(key, action)` modifie l'état par une fonction pure appliquée
à l'état courant, ce qui rend les transitions prévisibles.

```ts
const store = AppStore.getInstance(new LocalStorageAdapter('mini-framework'));
store.subscribe<TodoFilter>('todo-filter', (filter) => renderList(applyFilter(todos, filter)));
setFilter(store, 'active'); // action nommée plutôt qu'une écriture directe dans l'état
```

Le filtre de la liste de tâches en est la démonstration : le choix est persisté dans le
`localStorage`, rechargé au démarrage via `hydrate()`, et la page se met à jour par abonnement
— elle ne sait pas d'où vient le changement (clic ou restauration).

### Routeur — `router/router.ts`

Routeur SPA basé sur l'History API (`pushState` + `popstate`), avec segments dynamiques
(`/todos/:id`) et query string. Il expose `currentRoute`, un `Observable<RouteMatch | null>` :
n'importe quel code peut réagir aux changements de route sans que le routeur connaisse la vue.

### Client HTTP — `http/client.ts`

Client `fetch` typé : GET, POST, PUT, PATCH, DELETE, timeout via `AbortController`, erreurs
remontées en `HttpError` typée, et **interceptors** de requête/réponse.

### Validation de formulaires — `forms/validation.ts`

Le pattern Strategy appliqué à la validation : `RequiredRule`, `EmailRule`, `MinLengthRule`,
`PatternRule`. `FormValidator` lit un `<form>`, valide les champs et injecte les messages
d'erreur dans les éléments `[data-error-for="<champ>"]`.

---

## Application de démonstration

Gestionnaire de tâches CRUD, adossé à une API mock json-server.

| Route | Page |
| --- | --- |
| `/` | Accueil — présentation, patterns listés dans une `Card` |
| `/todos` | Liste des tâches — ajout validé, bascule, suppression |
| `/todos/:id` | Détail d'une tâche — bascule et suppression confirmée par `Modal` |

Elle met en œuvre l'ensemble du framework : navigation par le routeur, filtre persisté dans le
store, appels HTTP, validation à la saisie et composants réutilisables.

---

## Tests

```bash
npm test
```

**145 tests répartis sur 14 fichiers**, couvrant chaque pattern (Builder, Factory, Singleton,
Strategy, Observer), le système de composants, les slots, le store, le routeur, le client HTTP
et la validation. Le DOM est simulé par `jsdom` et IndexedDB par `fake-indexeddb`, tous deux
configurés dans `vite.config.ts`.

## Qualité

- TypeScript en mode `strict`, **aucun `any`** dans le code
- JSDoc sur les classes, interfaces et méthodes publiques
- Build de production et déploiement Docker vérifiés
