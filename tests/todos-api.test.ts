import { afterEach, describe, expect, it, vi } from 'vitest';
import { HttpClient } from '../src/http/client';
import { TodosApi } from '../src/http/todos-api';

describe('TodosApi', () => {
    afterEach(() => {
        vi.restoreAllMocks();
    });

    it('list() récupère la liste des todos via GET /todos', async () => {
        const http = new HttpClient('https://api.test');
        const getSpy = vi.spyOn(http, 'get').mockResolvedValue([{ id: '1', title: 'Test', done: false }]);

        const api = new TodosApi(http);
        const result = await api.list();

        expect(getSpy).toHaveBeenCalledWith('/todos');
        expect(result).toEqual([{ id: '1', title: 'Test', done: false }]);
    });

    it('getById() récupère un todo via GET /todos/:id', async () => {
        const http = new HttpClient('https://api.test');
        const getSpy = vi.spyOn(http, 'get').mockResolvedValue({ id: '1', title: 'Test', done: false });

        const api = new TodosApi(http);
        const result = await api.getById('1');

        expect(getSpy).toHaveBeenCalledWith('/todos/1');
        expect(result).toEqual({ id: '1', title: 'Test', done: false });
    });

    it('create() envoie un POST avec done: false par défaut', async () => {
        const http = new HttpClient('https://api.test');
        const postSpy = vi.spyOn(http, 'post').mockResolvedValue({ id: '2', title: 'Nouvelle', done: false });

        const api = new TodosApi(http);
        const result = await api.create({ title: 'Nouvelle' });

        expect(postSpy).toHaveBeenCalledWith('/todos', { body: { title: 'Nouvelle', done: false } });
        expect(result).toEqual({ id: '2', title: 'Nouvelle', done: false });
    });

    it('update() envoie un PATCH avec uniquement les champs modifiés', async () => {
        const http = new HttpClient('https://api.test');
        const patchSpy = vi.spyOn(http, 'patch').mockResolvedValue({ id: '1', title: 'Test', done: true });

        const api = new TodosApi(http);
        const result = await api.update('1', { done: true });

        expect(patchSpy).toHaveBeenCalledWith('/todos/1', { body: { done: true } });
        expect(result).toEqual({ id: '1', title: 'Test', done: true });
    });

    it('remove() envoie un DELETE sur /todos/:id', async () => {
        const http = new HttpClient('https://api.test');
        const deleteSpy = vi.spyOn(http, 'delete').mockResolvedValue(undefined);

        const api = new TodosApi(http);
        await api.remove('1');

        expect(deleteSpy).toHaveBeenCalledWith('/todos/1');
    });

    it('utilise localhost:3001 par défaut quand aucun HttpClient n\'est fourni', async () => {
        const getSpy = vi.spyOn(HttpClient.prototype, 'get').mockResolvedValue([]);

        const api = new TodosApi();
        await api.list();

        expect(getSpy).toHaveBeenCalledWith('/todos');
        getSpy.mockRestore();
    });
});