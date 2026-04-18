// frontend\src\hooks\useApp.ts
import { useContext } from "react";
import { AppContext } from "@/context/AppContext";

export const useApp = () => {
    const context = useContext(AppContext); // theme, setTheme, language, setLanguage, t 

    if (!context) {
        throw new Error("useApp must be used within AppProvider");
    }

    return context;
};