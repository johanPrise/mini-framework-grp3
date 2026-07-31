import { describe, expect, it, vi } from 'vitest';
import { debounce } from '../src/utils/debounce';

describe('debounce', () => {
    it("n'exécute pas la fonction immédiatement", () => {
        const fn = vi.fn();
        const debounced = debounce(fn, 100);

        debounced();

        expect(fn).not.toHaveBeenCalled();
    });

    it('exécute la fonction une fois le délai écoulé', () => {
        vi.useFakeTimers();
        const fn = vi.fn();
        const debounced = debounce(fn, 100);

        debounced();
        vi.advanceTimersByTime(100);

        expect(fn).toHaveBeenCalledTimes(1);
        vi.useRealTimers();
    });

    it('annule les appels précédents en cas de nouvel appel dans le délai', () => {
        vi.useFakeTimers();
        const fn = vi.fn();
        const debounced = debounce(fn, 100);

        debounced('a');
        vi.advanceTimersByTime(50);
        debounced('b');
        vi.advanceTimersByTime(100);

        expect(fn).toHaveBeenCalledTimes(1);
        expect(fn).toHaveBeenCalledWith('b');
        vi.useRealTimers();
    });

    it('transmet tous les arguments à la fonction sous-jacente', () => {
        vi.useFakeTimers();
        const fn = vi.fn();
        const debounced = debounce(fn, 50);

        debounced(1, 'x');
        vi.advanceTimersByTime(50);

        expect(fn).toHaveBeenCalledWith(1, 'x');
        vi.useRealTimers();
    });
});