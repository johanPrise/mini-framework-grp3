/** Méthodes HTTP supportées par le client. */
export type HttpMethod = 'GET' | 'POST' | 'PUT' | 'DELETE' | 'PATCH';

/** Options d'une requête HTTP individuelle. */
export interface HttpRequestOptions {
    /** En-têtes HTTP additionnels. */
    headers?: Record<string, string>;
    /** Corps de la requête (sérialisé en JSON automatiquement si ce n'est pas déjà une chaîne). */
    body?: unknown;
    /** Délai avant abandon de la requête, en millisecondes (défaut : celui du client). */
    timeoutMs?: number;
    /** Signal externe permettant d'annuler la requête manuellement. */
    signal?: AbortSignal;
}

/** Intercepteur exécuté avant l'envoi d'une requête ; peut modifier les options retournées. */
export type RequestInterceptor = (url: string, init: RequestInit) => RequestInit | Promise<RequestInit>;

/** Intercepteur exécuté après réception d'une réponse, avant le parsing du corps. */
export type ResponseInterceptor = (response: Response) => Response | Promise<Response>;

/** Erreur levée par {@link HttpClient} pour toute réponse HTTP en échec ou tout timeout. */
export class HttpError extends Error {
    constructor(
        message: string,
        public readonly status: number,
        public readonly body: unknown,
    ) {
        super(message);
        this.name = 'HttpError';
    }
}

/** Client HTTP basé sur `fetch`, avec gestion des timeouts, des erreurs et des intercepteurs. */
export class HttpClient {
    private readonly requestInterceptors: RequestInterceptor[] = [];
    private readonly responseInterceptors: ResponseInterceptor[] = [];

    constructor(
        private readonly baseUrl: string = '',
        private readonly defaultTimeoutMs: number = 8000,
    ) {}

    /** Enregistre un intercepteur exécuté avant chaque requête envoyée par ce client. */
    useRequestInterceptor(interceptor: RequestInterceptor): void {
        this.requestInterceptors.push(interceptor);
    }

    /** Enregistre un intercepteur exécuté après chaque réponse reçue par ce client. */
    useResponseInterceptor(interceptor: ResponseInterceptor): void {
        this.responseInterceptors.push(interceptor);
    }

    /** Effectue une requête GET. */
    get<T>(path: string, options?: HttpRequestOptions): Promise<T> {
        return this.request<T>('GET', path, options);
    }

    /** Effectue une requête POST. */
    post<T>(path: string, options?: HttpRequestOptions): Promise<T> {
        return this.request<T>('POST', path, options);
    }

    /** Effectue une requête PUT. */
    put<T>(path: string, options?: HttpRequestOptions): Promise<T> {
        return this.request<T>('PUT', path, options);
    }

    /** Effectue une requête DELETE. */
    delete<T>(path: string, options?: HttpRequestOptions): Promise<T> {
        return this.request<T>('DELETE', path, options);
    }
    /** Effectue une requête PATCH (mise à jour partielle). */
    patch<T>(path: string, options?: HttpRequestOptions): Promise<T> {
        return this.request<T>('PATCH', path, options);
    }
    /** Effectue une requête HTTP générique avec la méthode donnée. */
    async request<T>(method: HttpMethod, path: string, options: HttpRequestOptions = {}): Promise<T> {
        const controller = new AbortController();
        const timeoutMs = options.timeoutMs ?? this.defaultTimeoutMs;
        const timer = setTimeout(() => controller.abort(), timeoutMs);

        if (options.signal) {
            options.signal.addEventListener('abort', () => controller.abort());
        }

        const isBodyString = typeof options.body === 'string';
        let init: RequestInit = {
            method,
            signal: controller.signal,
            headers: {
                ...(options.body !== undefined ? { 'Content-Type': 'application/json' } : {}),
                ...options.headers,
            },
            body:
                options.body === undefined
                    ? undefined
                    : isBodyString
                        ? (options.body as string)
                        : JSON.stringify(options.body),
        };

        const url = this.baseUrl + path;

        try {
            for (const interceptor of this.requestInterceptors) {
                init = await interceptor(url, init);
            }

            let response = await fetch(url, init);

            for (const interceptor of this.responseInterceptors) {
                response = await interceptor(response);
            }

            return await this.parseResponse<T>(response);
        } catch (error) {
            if (error instanceof DOMException && error.name === 'AbortError') {
                throw new HttpError(
                    `La requête ${method} ${url} a dépassé le délai de ${timeoutMs}ms.`,
                    0,
                    null,
                );
            }
            throw error;
        } finally {
            clearTimeout(timer);
        }
    }

    /** Analyse une réponse HTTP : renvoie le corps parsé, ou lève une {@link HttpError}. */
    private async parseResponse<T>(response: Response): Promise<T> {
        const contentType = response.headers.get('content-type') ?? '';
        const isJson = contentType.includes('application/json');
        const body = isJson ? await response.json().catch(() => null) : await response.text();

        if (!response.ok) {
            throw new HttpError(
                `Échec de la requête : ${response.status} ${response.statusText}`,
                response.status,
                body,
            );
        }

        return body as T;
    }
}