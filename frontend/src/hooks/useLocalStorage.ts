// frontend/src/hooks/useLocalStorage.ts
import { useState } from "react";

export const useLocalStorage = <T>(key: string, initialValue: T) => {
    const [value, setValue] = useState<T>(() => {
        try {
            const stored = localStorage.getItem(key);
            // Nếu dữ liệu là JSON hợp lệ → parse, nếu không → dùng giá trị mặc định
            return stored ? JSON.parse(stored) : initialValue;
        } catch (e) {
            return initialValue;
        }
    });

    const setStoredValue = (newValue: T) => {
        setValue(newValue);
        try {
            localStorage.setItem(key, JSON.stringify(newValue));
        } catch (e) {
            console.error("Failed to save in localStorage", e);
        }
    };

    return [value, setStoredValue] as const;
};