import { useState } from 'react'
import { Dices, Loader2, AlertCircle } from 'lucide-react'
import { generateToeicQuestion, type ToeicTaskType, type GeneratedQuestion } from '../services/gemini'
import { useApp } from '../context/AppContext'

interface Props {
    taskType: ToeicTaskType
    color?: string
    onGenerated: (q: GeneratedQuestion) => void
}

export default function QuestionGenButton({ taskType, color = '#8b5cf6', onGenerated }: Props) {
    const { apiKey } = useApp()
    const [loading, setLoading] = useState(false)
    const [error, setError] = useState('')

    const handleGenerate = async () => {
        if (!apiKey) { setError('Cần API Key trong Settings.'); return }
        setError('')
        setLoading(true)
        try {
            const q = await generateToeicQuestion(apiKey, taskType)
            onGenerated(q)
        } catch (e: any) {
            setError(e.message || 'Lỗi tạo câu hỏi.')
        } finally {
            setLoading(false)
        }
    }

    return (
        <div>
            <button
                onClick={handleGenerate}
                disabled={loading}
                title="Tạo câu hỏi mới bằng AI"
                style={{
                    display: 'inline-flex', alignItems: 'center', gap: '6px',
                    padding: '5px 12px',
                    borderRadius: '8px',
                    border: `1px solid ${color}40`,
                    background: `${color}10`,
                    color: color,
                    fontSize: '12px', fontWeight: 600,
                    cursor: loading ? 'not-allowed' : 'pointer',
                    opacity: loading ? 0.7 : 1,
                    transition: 'all 0.15s',
                }}
            >
                {loading
                    ? <><Loader2 size={12} style={{ animation: 'spin 0.8s linear infinite' }} />Đang tạo...</>
                    : <><Dices size={12} />Tạo câu hỏi mới</>
                }
            </button>
            {error && (
                <div style={{
                    display: 'flex', alignItems: 'center', gap: '6px',
                    marginTop: '6px', color: '#fca5a5', fontSize: '12px',
                }}>
                    <AlertCircle size={12} />{error}
                </div>
            )}
            <style>{`@keyframes spin { to { transform: rotate(360deg); } }`}</style>
        </div>
    )
}
