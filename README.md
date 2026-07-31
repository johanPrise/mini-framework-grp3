# Mini Framework TypeScript Réactif

![TypeScript](https://img.shields.io/badge/TypeScript-Strict-blue?logo=typescript)
![Vite](https://img.shields.io/badge/Vite-8.x-646CFF?logo=vite)
![Docker](https://img.shields.io/badge/Docker-Ready-2496ED?logo=docker)
![Tests](https://img.shields.io/badge/Tests-Vitest-green)

Mini-framework Web développé en **TypeScript pur**, sans bibliothèque externe.

Le projet implémente plusieurs **Design Patterns** afin de proposer une architecture modulaire permettant de construire des applications web réactives.

Une application CRUD de gestion de tâches est incluse afin de démontrer les fonctionnalités du framework.

---

# Fonctionnalités

- Builder fluide pour créer des éléments DOM
- Factory pour la création d'éléments HTML
- Configuration globale Singleton
- Persistance interchangeable (Strategy)
- Observer réactif
- Composants avec cycle de vie
- Composition par slots
- Routeur SPA
- Store global
- Client HTTP typé
- Validation de formulaires
- API REST mock
- Tests unitaires

---

# Technologies

- TypeScript
- Vite
- Vitest
- Docker
- Docker Compose
- Nginx
- json-server

---

# Installation

## Docker

```bash
docker compose up --build
```

Application :

```
http://localhost:8080
```

API :

```
http://localhost:3001
```

---

## Installation locale

Installer les dépendances

```bash
npm install
```

Lancer l'API

```bash
npm run mock-api
```

Puis dans un second terminal

```bash
npm run dev
```

Application :

```
http://localhost:5173
```

---

# Scripts

| Commande | Description |
|----------|-------------|
| npm run dev | Lance le serveur Vite |
| npm run build | Compile le projet |
| npm run preview | Prévisualise la version de production |
| npm test | Lance les tests |
| npm run mock-api | Lance json-server |

---

# Architecture

```
src
│
├── core
│   ├── builder.ts
│   ├── factory.ts
│   ├── singleton.ts
│   ├── strategy.ts
│   ├── observer.ts
│   └── component.ts
│
├── components
│   ├── card.ts
│   ├── list.ts
│   └── modal.ts
│
├── store
│   ├── app-store.ts
│   ├── bind-input.ts
│   └── todo-filter.ts
│
├── router
│   └── router.ts
│
├── http
│   ├── client.ts
│   └── todos-api.ts
│
├── forms
│   └── validation.ts
│
├── pages
│
├── app.ts
└── main.ts
```

---

# Design Patterns

## Builder

Construction fluide d'éléments HTML grâce à `TagBuilder`.

```ts
new TagBuilder("div")
    .withClass("card")
    .withText("Bonjour")
    .build();
```

---

## Factory

Création rapide des éléments HTML avec `TagFactory`.

```ts
TagFactory.create("button");
```

---

## Singleton

`AppConfig` centralise la configuration globale du framework.

---

## Strategy

Le stockage est interchangeable sans modifier le reste de l'application.

Implémentations disponibles :

- VolatileStorage
- LocalStorageAdapter
- IndexedDBStorage

---

## Observer

Les composants peuvent s'abonner aux changements d'état via `Observable<T>`.

---

# Framework

## Composants

Le framework fournit un système de composants avec :

- onMount()
- onUpdate()
- onDestroy()

Les composants peuvent être composés grâce aux slots.

Composants disponibles :

- Card
- List
- Modal

---

## Store

Le store combine :

- Singleton
- Strategy
- Observer

Fonctionnalités :

- état global
- abonnements
- persistance
- hydratation

---

## Routeur

Routeur SPA utilisant la History API.

Fonctionnalités :

- routes statiques
- routes dynamiques
- paramètres
- query string

---

## Client HTTP

Client basé sur `fetch`.

Support de :

- GET
- POST
- PUT
- PATCH
- DELETE
- timeout
- interceptors
- gestion des erreurs

---

## Validation

Validation de formulaires basée sur le pattern Strategy.

Règles incluses :

- RequiredRule
- EmailRule
- MinLengthRule
- PatternRule

---

# Application de démonstration

Le projet inclut une application CRUD de gestion de tâches.

## Routes

| Route | Description |
|-------|-------------|
| / | Accueil |
| /todos | Liste des tâches |
| /todos/:id | Détail d'une tâche |

Elle utilise :

- le routeur
- le store
- les composants
- le client HTTP
- la validation
- les stratégies de stockage

---

# Tests

Les tests sont réalisés avec **Vitest**.

```bash
npm test
```

Ils couvrent notamment :

- Builder
- Factory
- Singleton
- Strategy
- Observer
- Components
- Store
- Router
- Validation
- Client HTTP

Le DOM est simulé grâce à **jsdom** et IndexedDB via **fake-indexeddb**.

---

# Qualité du code

- TypeScript en mode strict
- Architecture modulaire
- Aucun framework externe
- Documentation JSDoc
- Docker Ready
- Code testé avec Vitest

---

# Structure du projet

```
.
├── src/
├── tests/
├── public/
├── Dockerfile
├── Dockerfile.mock-api
├── docker-compose.yml
├── package.json
├── vite.config.ts
└── index.html
```

---

# Auteur

Projet réalisé dans le cadre d'un projet universitaire sur les **Design Patterns** en TypeScript.
