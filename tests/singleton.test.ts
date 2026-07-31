import { describe, expect, it } from 'vitest';
import { AppConfig } from '../src/core/singleton';

describe('AppConfig', () => {
    it('getInstance() retourne toujours la même instance (Singleton)', () => {
        expect(AppConfig.getInstance()).toBe(AppConfig.getInstance());
    });

    it('set() puis get() retourne la valeur enregistrée', () => {
        AppConfig.getInstance().set('apiUrl', '/api');

        expect(AppConfig.getInstance().get('apiUrl')).toBe('/api');
    });

    it('get() retourne undefined pour une clé inconnue', () => {
        expect(AppConfig.getInstance().get('cleAbsente')).toBeUndefined();
    });

    it('set() écrase la valeur précédente d\'une clé', () => {
        const config = AppConfig.getInstance();

        config.set('theme', 'light');
        config.set('theme', 'dark');

        expect(config.get('theme')).toBe('dark');
    });

    it('la configuration est partagée entre tous les points d\'accès', () => {
        AppConfig.getInstance().set('version', '1.0.0');

        expect(AppConfig.getInstance().get('version')).toBe('1.0.0');
    });
});
