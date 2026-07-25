/** Configuration globale de l'application, accessible depuis un point unique. */
export class AppConfig {
    private static instance: AppConfig;
    private config: Record<string, string> = {};

    private constructor() {}

    /** Retourne l'instance unique, la crée si elle n'existe pas encore. */
    static getInstance(): AppConfig {
        if (!AppConfig.instance) {
            AppConfig.instance = new AppConfig();
        }
        return AppConfig.instance;
    }

    /** Définit une valeur de configuration. */
    set(key: string, value: string): void {
        this.config[key] = value;
    }

    /** Retourne une valeur de configuration, ou `undefined` si elle n'existe pas. */
    get(key: string): string | undefined {
        return this.config[key];
    }
}
