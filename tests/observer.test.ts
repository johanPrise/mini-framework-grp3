import { describe, expect, it, vi } from 'vitest';
import { Observable } from '../src/core/observer';

describe('Observable', () => {
    it('getValue() retourne la valeur initiale', () => {
        expect(new Observable(0).getValue()).toBe(0);
    });

    it('subscribe() notifie immédiatement avec la valeur courante', () => {
        const received: number[] = [];

        new Observable(42).subscribe((value) => received.push(value));

        expect(received).toEqual([42]);
    });

    it('next() notifie tous les abonnés avec la nouvelle valeur', () => {
        const observable = new Observable('light');
        const first: string[] = [];
        const second: string[] = [];

        observable.subscribe((value) => first.push(value));
        observable.subscribe((value) => second.push(value));
        observable.next('dark');

        expect(first).toEqual(['light', 'dark']);
        expect(second).toEqual(['light', 'dark']);
    });

    it('next() met à jour la valeur courante', () => {
        const observable = new Observable(0);

        observable.next(7);

        expect(observable.getValue()).toBe(7);
    });

    it('un abonné arrivé après un next() reçoit la valeur à jour', () => {
        const observable = new Observable(0);
        observable.next(5);

        const received: number[] = [];
        observable.subscribe((value) => received.push(value));

        expect(received).toEqual([5]);
    });

    it('la fonction retournée par subscribe() arrête les notifications', () => {
        const observable = new Observable(0);
        const callback = vi.fn();

        const unsubscribe = observable.subscribe(callback);
        observable.next(1);
        unsubscribe();
        observable.next(2);

        expect(callback).toHaveBeenCalledTimes(2);
        expect(callback).toHaveBeenLastCalledWith(1);
    });

    it('se désabonner n\'affecte pas les autres abonnés', () => {
        const observable = new Observable(0);
        const stayed = vi.fn();

        const unsubscribe = observable.subscribe(vi.fn());
        observable.subscribe(stayed);
        unsubscribe();
        observable.next(1);

        expect(stayed).toHaveBeenLastCalledWith(1);
    });

    it('transporte des valeurs structurées', () => {
        const todos = new Observable<Array<{ id: number; done: boolean }>>([]);
        const received: Array<Array<{ id: number; done: boolean }>> = [];

        todos.subscribe((value) => received.push(value));
        todos.next([{ id: 1, done: false }]);

        expect(received).toEqual([[], [{ id: 1, done: false }]]);
    });
});
