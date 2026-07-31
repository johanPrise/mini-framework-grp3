import { afterEach, describe, expect, it, vi } from 'vitest';
import { HttpClient, HttpError } from '../src/http/client';

function jsonResponse(body: unknown, status = 200): Response {
    return new Response(JSON.stringify(body), {
        status,
        headers: { 'content-type': 'application/json' },
    });
}

describe('HttpClient', () => {
    afterEach(() => {
        vi.unstubAllGlobals();
        vi.useRealTimers();
    });

    it('get() effectue une requête GET et retourne le corps JSON parsé', async () => {
        const fetchMock = vi.fn().mockResolvedValue(jsonResponse({ id: 1, name: 'Budgie' }));
        vi.stubGlobal('fetch', fetchMock);

        const client = new HttpClient('https://api.test');
        const result = await client.get<{ id: number; name: string }>('/items/1');

        expect(fetchMock).toHaveBeenCalledWith(
            'https://api.test/items/1',
            expect.objectContaining({ method: 'GET' }),
        );
        expect(result).toEqual({ id: 1, name: 'Budgie' });
    });

    it('post() sérialise le corps en JSON et ajoute le Content-Type', async () => {
        const fetchMock = vi.fn().mockResolvedValue(jsonResponse({ ok: true }));
        vi.stubGlobal('fetch', fetchMock);

        const client = new HttpClient('https://api.test');
        await client.post('/items', { body: { name: 'Nouveau' } });

        const [, init] = fetchMock.mock.calls[0] as [string, RequestInit];
        expect(init.method).toBe('POST');
        expect(init.body).toBe(JSON.stringify({ name: 'Nouveau' }));
        expect((init.headers as Record<string, string>)['Content-Type']).toBe('application/json');
    });

    it('put() effectue une requête PUT', async () => {
        const fetchMock = vi.fn().mockResolvedValue(jsonResponse({ updated: true }));
        vi.stubGlobal('fetch', fetchMock);

        const client = new HttpClient('https://api.test');
        const result = await client.put('/items/1', { body: { name: 'Modifié' } });

        expect(fetchMock).toHaveBeenCalledWith(
            'https://api.test/items/1',
            expect.objectContaining({ method: 'PUT' }),
        );
        expect(result).toEqual({ updated: true });
    });

    it('patch() effectue une requête PATCH (mise à jour partielle)', async () => {
        const fetchMock = vi.fn().mockResolvedValue(jsonResponse({ done: true }));
        vi.stubGlobal('fetch', fetchMock);

        const client = new HttpClient('https://api.test');
        const result = await client.patch('/items/1', { body: { done: true } });

        expect(fetchMock).toHaveBeenCalledWith(
            'https://api.test/items/1',
            expect.objectContaining({ method: 'PATCH' }),
        );
        const [, init] = fetchMock.mock.calls[0] as [string, RequestInit];
        expect(init.body).toBe(JSON.stringify({ done: true }));
        expect(result).toEqual({ done: true });
    });

    it('delete() effectue une requête DELETE', async () => {
        const fetchMock = vi.fn().mockResolvedValue(new Response(null, { status: 204 }));
        vi.stubGlobal('fetch', fetchMock);

        const client = new HttpClient('https://api.test');
        await client.delete('/items/1');

        expect(fetchMock).toHaveBeenCalledWith(
            'https://api.test/items/1',
            expect.objectContaining({ method: 'DELETE' }),
        );
    });

    it('request() lève une HttpError quand la réponse est en échec', async () => {
        const fetchMock = vi.fn().mockResolvedValue(jsonResponse({ message: 'Introuvable' }, 404));
        vi.stubGlobal('fetch', fetchMock);

        const client = new HttpClient('https://api.test');

        await expect(client.get('/items/999')).rejects.toBeInstanceOf(HttpError);
        await expect(client.get('/items/999')).rejects.toMatchObject({ status: 404 });
    });

    it('request() lève une HttpError en cas de timeout', async () => {
        vi.useFakeTimers();
        const fetchMock = vi.fn((_url: string, init: RequestInit) => {
            return new Promise((_resolve, reject) => {
                init.signal?.addEventListener('abort', () => {
                    reject(new DOMException('Aborted', 'AbortError'));
                });
            });
        });
        vi.stubGlobal('fetch', fetchMock);

        const client = new HttpClient('https://api.test', 1000);
        const promise = client.get('/lent');
        const assertion = expect(promise).rejects.toBeInstanceOf(HttpError);

        await vi.advanceTimersByTimeAsync(1000);
        await assertion;
    });

    it('useRequestInterceptor modifie la requête avant son envoi', async () => {
        const fetchMock = vi.fn().mockResolvedValue(jsonResponse({ ok: true }));
        vi.stubGlobal('fetch', fetchMock);

        const client = new HttpClient('https://api.test');
        client.useRequestInterceptor((_url, init) => ({
            ...init,
            headers: { ...init.headers, Authorization: 'Bearer token' },
        }));

        await client.get('/protege');

        const [, init] = fetchMock.mock.calls[0] as [string, RequestInit];
        expect((init.headers as Record<string, string>).Authorization).toBe('Bearer token');
    });

    it('useResponseInterceptor peut inspecter/transformer la réponse reçue', async () => {
        const original = jsonResponse({ ok: true });
        const fetchMock = vi.fn().mockResolvedValue(original);
        vi.stubGlobal('fetch', fetchMock);

        const client = new HttpClient('https://api.test');
        const interceptor = vi.fn((response: Response) => response);
        client.useResponseInterceptor(interceptor);

        await client.get('/items');

        expect(interceptor).toHaveBeenCalledWith(original);
    });
});