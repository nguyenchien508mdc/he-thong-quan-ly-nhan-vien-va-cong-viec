export class ObjectUtils {
    static toSnakeCase(key: string): string {
        return key
            .replace(/([a-z0-9])([A-Z])/g, '$1_$2')
            .toLowerCase();
    }

    static toCamelCase(key: string): string {
        return key.replace(/_([a-z])/g, (_, c) => c.toUpperCase());
    }

    /**
     * FE → DB (convert toàn bộ object sang snake_case)
     */
    static toDb<T extends Record<string, any>>(data: T): Record<string, any> {
        const result: Record<string, any> = {};

        for (const key in data) {
            const value = data[key];

            if (value === undefined) continue;

            const newKey = this.toSnakeCase(key);
            result[newKey] = value;
        }

        return result;
    }

    /**
     * DB → FE (convert toàn bộ object sang camelCase)
     */
    static toFe<T extends Record<string, any>>(data: T): Record<string, any> {
        const result: Record<string, any> = {};

        for (const key in data) {
            const value = data[key];

            if (value === undefined) continue;

            const newKey = this.toCamelCase(key);
            result[newKey] = value;
        }

        return result;
    }
}