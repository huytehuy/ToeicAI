import React, { createContext, useContext, useState, useEffect } from 'react'

export interface HistoryEntry {
    id: string
    date: string
    type: 'speaking' | 'writing'
    part: string
    score: number
    maxScore: number
    feedback: string
}

interface AppContextType {
    apiKey: string
    setApiKey: (key: string) => void
    history: HistoryEntry[]
    addHistory: (entry: Omit<HistoryEntry, 'id' | 'date'>) => void
    clearHistory: () => void
}

const AppContext = createContext<AppContextType | null>(null)

export function AppProvider({ children }: { children: React.ReactNode }) {
    const [apiKey, setApiKeyState] = useState<string>(() =>
        localStorage.getItem('gemini_api_key') || ''
    )
    const [history, setHistory] = useState<HistoryEntry[]>(() => {
        try {
            return JSON.parse(localStorage.getItem('toeic_history') || '[]')
        } catch {
            return []
        }
    })

    const setApiKey = (key: string) => {
        setApiKeyState(key)
        localStorage.setItem('gemini_api_key', key)
    }

    const addHistory = (entry: Omit<HistoryEntry, 'id' | 'date'>) => {
        const newEntry: HistoryEntry = {
            ...entry,
            id: Date.now().toString(),
            date: new Date().toISOString(),
        }
        setHistory(prev => {
            const updated = [newEntry, ...prev].slice(0, 100) // Keep last 100
            localStorage.setItem('toeic_history', JSON.stringify(updated))
            return updated
        })
    }

    const clearHistory = () => {
        // Clear all localStorage except the API key
        setHistory([])
        const savedKey = localStorage.getItem('gemini_api_key')
        localStorage.clear()
        if (savedKey) localStorage.setItem('gemini_api_key', savedKey)

        // Reload to clear all in-memory state (dynamicQ, results, etc.)
        window.location.reload()
    }

    return (
        <AppContext.Provider value={{ apiKey, setApiKey, history, addHistory, clearHistory }}>
            {children}
        </AppContext.Provider>
    )
}

export function useApp() {
    const ctx = useContext(AppContext)
    if (!ctx) throw new Error('useApp must be used within AppProvider')
    return ctx
}
