import { useState, useRef, useCallback, useEffect } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { Mic, Square, Play, ChevronDown, ChevronUp, AlertCircle } from 'lucide-react'
import { evaluateSpeaking, generateToeicQuestion, type EvaluationResult, type GeneratedQuestion } from '../services/gemini'
import { useApp } from '../context/AppContext'
import FeedbackCard from '../components/FeedbackCard'
import TimerBar from '../components/TimerBar'
import ImageGenPanel from '../components/ImageGenPanel'
import QuestionGenButton from '../components/QuestionGenButton'
import type { ToeicTaskType } from '../services/gemini'

// ── TOEIC Speaking: 11 questions ─────────────────────────────────────────────
const speakingGroups = [
    {
        id: 'q1_2',
        label: 'Questions 1–2',
        title: 'Read a Text Aloud',
        description: 'Đọc to đoạn văn bản được cung cấp. Chuẩn bị 45 giây, đọc 45 giây.',
        color: '#22d3ee',
        colorBg: 'rgba(34,211,238,0.08)',
        hasImage: false,
        questions: [
            { qNum: 'Q1', prepTime: 45, speakTime: 45, taskDesc: 'Read a text aloud clearly and naturally.', placeholder: 'Bấm Bắt đầu và đọc đoạn văn trên.' },
            { qNum: 'Q2', prepTime: 45, speakTime: 45, taskDesc: 'Read a text aloud clearly and naturally.', placeholder: 'Bấm Bắt đầu và đọc đoạn văn trên.' },
        ],
    },
    {
        id: 'q3_4',
        label: 'Questions 3–4',
        title: 'Describe a Picture',
        description: 'Mô tả chi tiết bức ảnh được cung cấp. Chuẩn bị 30 giây, nói 45 giây.',
        color: '#8b5cf6',
        colorBg: 'rgba(139,92,246,0.08)',
        hasImage: true,
        questions: [
            { qNum: 'Q3', prepTime: 30, speakTime: 45, taskDesc: 'Describe a picture in detail including people, actions, and setting.', placeholder: 'Bấm Bắt đầu và mô tả bức ảnh trên.' },
            { qNum: 'Q4', prepTime: 30, speakTime: 45, taskDesc: 'Describe a picture in detail including people, actions, and setting.', placeholder: 'Bấm Bắt đầu và mô tả bức ảnh trên.' },
        ],
    },
    {
        id: 'q5_7',
        label: 'Questions 5–7',
        title: 'Respond to Questions',
        description: 'Trả lời 3 câu hỏi về một chủ đề quen thuộc. Không có thời gian chuẩn bị.',
        color: '#ec4899',
        colorBg: 'rgba(236,72,153,0.08)',
        hasImage: false,
        questions: [
            { qNum: 'Q5', prepTime: 0, speakTime: 15, taskDesc: 'Answer a short survey question briefly.', placeholder: 'Bấm Bắt đầu và trả lời câu hỏi.' },
            { qNum: 'Q6', prepTime: 0, speakTime: 15, taskDesc: 'Answer a survey question with comparison.', placeholder: 'Bấm Bắt đầu và trả lời câu hỏi.' },
            { qNum: 'Q7', prepTime: 0, speakTime: 30, taskDesc: 'Answer a survey question with detail and examples.', placeholder: 'Bấm Bắt đầu và trả lời câu hỏi.' },
        ],
    },
    {
        id: 'q8_10',
        label: 'Questions 8–10',
        title: 'Respond Using Information Provided',
        description: 'Đọc lịch/bảng thông tin rồi trả lời câu hỏi. Chuẩn bị 30 giây, nói 15–30 giây.',
        color: '#f59e0b',
        colorBg: 'rgba(245,158,11,0.08)',
        hasImage: false,
        questions: [
            { qNum: 'Q8', prepTime: 30, speakTime: 15, taskDesc: 'Answer a specific question about the provided schedule/document.', placeholder: 'Trả lời câu hỏi dựa trên lịch.' },
            { qNum: 'Q9', prepTime: 0, speakTime: 15, taskDesc: 'Answer a specific question about the provided schedule/document.', placeholder: 'Tiếp tục trả lời dựa trên lịch.' },
            { qNum: 'Q10', prepTime: 0, speakTime: 30, taskDesc: 'Give a full overview based on the provided schedule/document.', placeholder: 'Mô tả toàn bộ lịch trình.' },
        ],
    },
    {
        id: 'q11',
        label: 'Question 11',
        title: 'Express an Opinion',
        description: 'Trình bày và bảo vệ quan điểm cá nhân về một chủ đề. Chuẩn bị 15 giây, nói 60 giây.',
        color: '#10b981',
        colorBg: 'rgba(16,185,129,0.08)',
        hasImage: false,
        questions: [
            { qNum: 'Q11', prepTime: 15, speakTime: 60, taskDesc: 'Express and defend an opinion with reasons and examples.', placeholder: 'Trình bày quan điểm với lý do và ví dụ cụ thể.' },
            { qNum: 'Q11', prepTime: 15, speakTime: 60, taskDesc: 'Express and defend an opinion with reasons and examples.', placeholder: 'Trình bày quan điểm với lý do và ví dụ cụ thể.' },
        ],
    },
]

// Map each group to its TOEIC task type for question generation
const groupTaskTypes: Record<string, ToeicTaskType> = {
    q1_2: 'read_aloud',
    q3_4: 'describe_picture',
    q5_7: 'respond_questions',
    q8_10: 'respond_with_info',
    q11: 'express_opinion',
}
type RecordingState = 'idle' | 'preparing' | 'recording' | 'evaluating' | 'done'

export default function Speaking() {
    const { apiKey, addHistory } = useApp()
    const [openGroup, setOpenGroup] = useState<string | null>(null)
    const [activeQ, setActiveQ] = useState<{ groupId: string; qIdx: number } | null>(null)
    const [sampleIdxMap, setSampleIdxMap] = useState<Record<string, number>>({})
    const [transcript, setTranscript] = useState('')
    const [recordingState, setRecordingState] = useState<RecordingState>('idle')
    const [countdown, setCountdown] = useState(0)
    const [timeLeft, setTimeLeft] = useState(0)
    const [results, setResults] = useState<Record<string, EvaluationResult>>({})
    const [error, setError] = useState('')
    // Dynamic generated questions: key = `groupId-qIdx`
    const [dynamicQ, setDynamicQ] = useState<Record<string, GeneratedQuestion>>({})
    // Ref-based in-flight tracker — survives React StrictMode double-invoke
    const generatingQRef = useRef<Set<string>>(new Set())
    const [generatingQ, setGeneratingQ] = useState<Set<string>>(new Set()) // UI-only mirror

    const recognitionRef = useRef<any>(null)
    const timerRef = useRef<ReturnType<typeof setInterval> | null>(null)
    const transcriptRef = useRef('')

    const currentGroup = speakingGroups.find(g => g.id === openGroup)
    const currentQIdx = activeQ?.groupId === openGroup ? activeQ.qIdx : 0
    const currentQ = currentGroup?.questions[currentQIdx]
    const sampleIdx = sampleIdxMap[`${openGroup}-${currentQIdx}`] ?? 0
    const resultKey = `${openGroup}-${currentQIdx}-${sampleIdx}`
    const dynKey = `${openGroup}-${currentQIdx}`
    const dyn = dynamicQ[dynKey]  // dynamic override if generated

    // Resolved content (dynamic overrides static)
    const resolvedContext = dyn?.context ?? (currentQ as any)?.context ?? ''
    const resolvedPrompt = dyn?.prompt ?? (currentQ as any)?.prompt ?? ''
    const resolvedImageTopic = dyn?.imageTopic ?? (currentQ as any)?.defaultImageTopic ?? ''

    // ── Auto-generate ALL questions in the group in parallel on group open ────────
    useEffect(() => {
        if (!openGroup) return
        if (!apiKey) return
        const group = speakingGroups.find(g => g.id === openGroup)
        if (!group) return
        const taskType = groupTaskTypes[openGroup]
        if (!taskType) return
        // Fire one API call per question slot, all in parallel
        group.questions.forEach((_, qIdx) => {
            const key = `${openGroup}-${qIdx}`
            if (dynamicQ[key]) return               // already generated
            if (generatingQRef.current.has(key)) return  // already in-flight
            generatingQRef.current.add(key)
            setGeneratingQ(new Set(generatingQRef.current))
            generateToeicQuestion(apiKey, taskType)
                .then(q => setDynamicQ(prev => ({ ...prev, [key]: q })))
                .catch(() => { /* user can retry via QuestionGenButton */ })
                .finally(() => {
                    generatingQRef.current.delete(key)
                    setGeneratingQ(new Set(generatingQRef.current))
                })
        })
    }, [openGroup]) // eslint-disable-line react-hooks/exhaustive-deps

    const stopAll = useCallback(() => {
        if (timerRef.current) { clearInterval(timerRef.current); timerRef.current = null }
        if (recognitionRef.current) {
            try { recognitionRef.current.stop() } catch { }
            recognitionRef.current = null
        }
    }, [])

    // ── Persist speaking results to localStorage ────────────────────────────
    useEffect(() => {
        try {
            const saved = localStorage.getItem('toeic-speaking-results')
            if (saved) setResults(JSON.parse(saved))
        } catch { }
    }, [])

    const submitEvaluation = useCallback(async (text: string) => {
        if (!text.trim()) { setRecordingState('idle'); return }
        setRecordingState('evaluating')
        setError('')
        try {
            if (!apiKey) throw new Error('Vui lòng nhập API Key trong Settings.')
            const res = await evaluateSpeaking(apiKey, text, currentQ?.taskDesc || '', 'speaking')
            setResults(prev => {
                const next = { ...prev, [resultKey]: res }
                try { localStorage.setItem('toeic-speaking-results', JSON.stringify(next)) } catch { }
                return next
            })
            addHistory({
                type: 'speaking',
                part: `${currentGroup?.label} – ${currentGroup?.title}`,
                score: res.score,
                maxScore: res.maxScore,
                feedback: res.feedback,
            })
            setRecordingState('done')
        } catch (e: any) {
            setError(e.message || 'Lỗi API.')
            setRecordingState('idle')
        }
    }, [apiKey, currentQ, currentGroup, resultKey, addHistory])

    const startRecording = useCallback(async () => {
        if (!currentQ) return
        setTranscript(''); transcriptRef.current = ''
        setRecordingState('done' === recordingState ? 'idle' : 'idle')
        setResults(prev => { const n = { ...prev }; delete n[resultKey]; return n })

        // Prep countdown
        if (currentQ.prepTime > 0) {
            setRecordingState('preparing')
            setCountdown(currentQ.prepTime)
            await new Promise<void>(resolve => {
                let t = currentQ.prepTime
                timerRef.current = setInterval(() => {
                    t--; setCountdown(t)
                    if (t <= 0) { clearInterval(timerRef.current!); resolve() }
                }, 1000)
            })
        }

        // Start recording
        setRecordingState('recording')
        setTimeLeft(currentQ.speakTime)
        const SpeechRecognition = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition
        if (SpeechRecognition) {
            const rec = new SpeechRecognition()
            rec.continuous = true; rec.interimResults = true; rec.lang = 'en-US'
            rec.onresult = (e: any) => {
                let final = ''
                for (let i = 0; i < e.results.length; i++) {
                    if (e.results[i].isFinal) final += e.results[i][0].transcript + ' '
                }
                transcriptRef.current = final
                setTranscript(final)
            }
            rec.start()
            recognitionRef.current = rec
        }

        // Countdown timer
        let t = currentQ.speakTime
        timerRef.current = setInterval(() => {
            t--; setTimeLeft(t)
            if (t <= 0) {
                clearInterval(timerRef.current!)
                if (recognitionRef.current) recognitionRef.current.stop()
                submitEvaluation(transcriptRef.current)
            }
        }, 1000)
    }, [currentQ, recordingState, resultKey, submitEvaluation])

    const stopRecording = useCallback(() => {
        stopAll()
        submitEvaluation(transcriptRef.current)
    }, [stopAll, submitEvaluation])

    const reset = () => {
        stopAll()
        setRecordingState('idle')
        setTranscript('')
        transcriptRef.current = ''
        setError('')
        // Clear this attempt's result so retry shows the recording UI
        setResults(prev => { const n = { ...prev }; delete n[resultKey]; return n })
    }

    const selectGroup = (id: string) => {
        reset()
        setOpenGroup(prev => prev === id ? null : id)
        setActiveQ(null)
    }

    const selectQ = (groupId: string, qIdx: number) => {
        reset()
        setActiveQ({ groupId, qIdx })
    }

    return (
        <div style={{ padding: '40px', maxWidth: '900px' }}>
            {/* Header */}
            <motion.div initial={{ opacity: 0, y: -10 }} animate={{ opacity: 1, y: 0 }} style={{ marginBottom: '32px' }}>
                <div className="part-tag" style={{
                    display: 'inline-flex', alignItems: 'center', gap: '6px',
                    padding: '4px 14px', borderRadius: '20px', marginBottom: '12px',
                    background: 'rgba(139,92,246,0.1)', border: '1px solid rgba(139,92,246,0.3)',
                    fontSize: '12px', fontWeight: 600, color: '#a78bfa', letterSpacing: '0.05em',
                }}>
                    <Mic size={12} /> SPEAKING TEST
                </div>
                <h1 style={{ fontFamily: 'Space Grotesk', fontWeight: 800, fontSize: '32px', color: 'white', marginBottom: '8px' }}>
                    Speaking Practice
                </h1>
                <p style={{ color: '#64748b', fontSize: '15px' }}>
                    11 câu hỏi · ~20 phút · Chọn nhóm câu để bắt đầu luyện tập.
                </p>
            </motion.div>

            {/* Groups */}
            <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
                {speakingGroups.map((group, gIdx) => {
                    const isOpen = openGroup === group.id
                    return (
                        <motion.div
                            key={group.id}
                            initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }}
                            transition={{ delay: gIdx * 0.07 }}
                            className="glass-card"
                            style={{ overflow: 'hidden' }}
                        >
                            {/* Group header */}
                            <div
                                onClick={() => selectGroup(group.id)}
                                style={{
                                    padding: '20px 24px', display: 'flex', alignItems: 'center', gap: '16px',
                                    cursor: 'pointer',
                                    borderBottom: isOpen ? '1px solid rgba(255,255,255,0.06)' : 'none',
                                }}
                            >
                                <div style={{
                                    width: '40px', height: '40px', borderRadius: '10px',
                                    background: group.colorBg, border: `1px solid ${group.color}40`,
                                    display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0,
                                }}>
                                    <Mic size={18} color={group.color} />
                                </div>
                                <div style={{ flex: 1 }}>
                                    <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                                        <span style={{ fontWeight: 700, fontSize: '15px', color: 'white' }}>{group.title}</span>
                                        <span style={{
                                            padding: '2px 8px', borderRadius: '6px', fontSize: '11px', fontWeight: 600,
                                            background: `${group.color}15`, color: group.color,
                                        }}>{group.label}</span>
                                        {group.hasImage && (
                                            <span style={{
                                                padding: '2px 8px', borderRadius: '6px', fontSize: '11px', fontWeight: 600,
                                                background: 'rgba(251,191,36,0.1)', color: '#fbbf24',
                                            }}>🖼️ Có ảnh</span>
                                        )}
                                    </div>
                                    <div style={{ fontSize: '13px', color: '#64748b', marginTop: '2px' }}>{group.description}</div>
                                </div>
                                {isOpen ? <ChevronUp size={18} color="#64748b" /> : <ChevronDown size={18} color="#64748b" />}
                            </div>

                            {/* Expanded */}
                            <AnimatePresence>
                                {isOpen && (
                                    <motion.div
                                        initial={{ height: 0, opacity: 0 }} animate={{ height: 'auto', opacity: 1 }}
                                        exit={{ height: 0, opacity: 0 }} transition={{ duration: 0.25 }}
                                        style={{ overflow: 'hidden' }}
                                    >
                                        <div style={{ padding: '24px' }}>
                                            {/* Question selector tabs */}
                                            {group.questions.length > 1 && (
                                                <div style={{ display: 'flex', gap: '8px', marginBottom: '20px', flexWrap: 'wrap' }}>
                                                    {group.questions.map((q, qi) => (
                                                        <button
                                                            key={qi}
                                                            onClick={() => selectQ(group.id, qi)}
                                                            style={{
                                                                padding: '6px 16px', borderRadius: '8px', border: 'none',
                                                                background: currentQIdx === qi ? group.color : 'rgba(255,255,255,0.06)',
                                                                color: currentQIdx === qi ? 'white' : '#64748b',
                                                                fontSize: '13px', fontWeight: 600, cursor: 'pointer',
                                                            }}
                                                        >{q.qNum}</button>
                                                    ))}
                                                </div>
                                            )}

                                            {/* Image gen panel for picture questions */}
                                            {group.hasImage && currentQ && (
                                                <div key={resultKey} style={{
                                                    padding: '16px', borderRadius: '12px',
                                                    background: `${group.color}08`,
                                                    border: `1px solid ${group.color}25`,
                                                    marginBottom: '20px',
                                                }}>
                                                    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '12px' }}>
                                                        <div style={{ fontSize: '12px', color: group.color, fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.05em' }}>
                                                            🖼️ Tạo ảnh cho câu hỏi này
                                                        </div>
                                                        <QuestionGenButton
                                                            taskType={groupTaskTypes[group.id]}
                                                            color={group.color}
                                                            onGenerated={q => {
                                                                setDynamicQ(prev => ({ ...prev, [dynKey]: q }))
                                                                setSampleIdxMap(prev => ({ ...prev, [dynKey]: (prev[dynKey] ?? 0) + 1 }))
                                                                reset()
                                                            }}
                                                        />
                                                    </div>
                                                    {generatingQ.has(dynKey) ? (
                                                        <div>
                                                            <div className="skeleton-pulse" style={{ height: '200px', borderRadius: '10px', background: `${group.color}15`, marginBottom: '10px' }} />
                                                            <div className="skeleton-pulse" style={{ height: '12px', borderRadius: '6px', background: 'rgba(255,255,255,0.06)', width: '70%' }} />
                                                            <style>{`@keyframes skeletonPulse { 0%,100%{opacity:.4} 50%{opacity:.9} } .skeleton-pulse{animation:skeletonPulse 1.4s ease-in-out infinite}`}</style>
                                                        </div>
                                                    ) : (
                                                        <>
                                                            <ImageGenPanel
                                                                defaultTopic={resolvedImageTopic}
                                                                triggerTopic={resolvedImageTopic}
                                                                hideTopic={true}
                                                                color={group.color}
                                                            />
                                                            <div style={{ color: '#64748b', fontSize: '13px', marginTop: '4px' }}>
                                                                {resolvedPrompt}
                                                            </div>
                                                        </>
                                                    )}
                                                </div>
                                            )}

                                            {/* Non-image prompt */}
                                            {!group.hasImage && currentQ && (
                                                <div key={resultKey} style={{
                                                    padding: '16px 20px', borderRadius: '12px',
                                                    background: group.colorBg,
                                                    border: `1px solid ${group.color}25`,
                                                    marginBottom: '20px',
                                                }}>
                                                    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '10px' }}>
                                                        <div style={{ fontSize: '12px', color: group.color, fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.05em' }}>
                                                            Task · {currentQ.qNum}
                                                        </div>
                                                        <QuestionGenButton
                                                            taskType={groupTaskTypes[group.id]}
                                                            color={group.color}
                                                            onGenerated={q => {
                                                                setDynamicQ(prev => ({ ...prev, [dynKey]: q }))
                                                                setSampleIdxMap(prev => ({ ...prev, [dynKey]: (prev[dynKey] ?? 0) + 1 }))
                                                                reset()
                                                            }}
                                                        />
                                                    </div>
                                                    {generatingQ.has(dynKey) ? (
                                                        <div style={{ marginTop: '4px' }}>
                                                            <div className="skeleton-pulse" style={{ height: '13px', borderRadius: '6px', background: 'rgba(255,255,255,0.08)', marginBottom: '8px', width: '75%' }} />
                                                            <div className="skeleton-pulse" style={{ height: '13px', borderRadius: '6px', background: 'rgba(255,255,255,0.06)', marginBottom: '8px', width: '90%' }} />
                                                            <div className="skeleton-pulse" style={{ height: '80px', borderRadius: '8px', background: 'rgba(0,0,0,0.2)', width: '100%' }} />
                                                        </div>
                                                    ) : (
                                                        <>
                                                            {resolvedPrompt && (
                                                                <div style={{ color: '#94a3b8', fontSize: '13px', marginBottom: '10px' }}>{resolvedPrompt}</div>
                                                            )}
                                                            {resolvedContext && (
                                                                <div style={{
                                                                    padding: '14px', borderRadius: '8px',
                                                                    background: 'rgba(0,0,0,0.25)',
                                                                    fontSize: '14px', color: '#e2e8f0',
                                                                    lineHeight: 1.75, whiteSpace: 'pre-line',
                                                                    fontFamily: group.id === 'q8_10' ? 'monospace' : 'Inter',
                                                                }}>{resolvedContext}</div>
                                                            )}
                                                        </>
                                                    )}
                                                </div>
                                            )}

                                            {/* Result section */}
                                            {results[resultKey] ? (
                                                <div>
                                                    {/* Word-diff transcript */}
                                                    {transcript && (() => {
                                                        const result = results[resultKey]
                                                        const errorSet = new Set(
                                                            (result.wordErrors ?? []).map(w => w.toLowerCase().replace(/[^a-z']/g, ''))
                                                        )
                                                        // Build word list from transcript
                                                        const words = transcript.trim().split(/\s+/)
                                                        const speakWord = (w: string) => {
                                                            const clean = w.replace(/[^a-zA-Z']/g, '')
                                                            if (!clean) return
                                                            const utt = new SpeechSynthesisUtterance(clean)
                                                            utt.lang = 'en-US'; utt.rate = 0.85
                                                            speechSynthesis.cancel()
                                                            speechSynthesis.speak(utt)
                                                        }
                                                        return (
                                                            <div style={{
                                                                padding: '14px 16px', borderRadius: '10px',
                                                                background: 'rgba(255,255,255,0.03)',
                                                                border: '1px solid rgba(255,255,255,0.08)',
                                                                marginBottom: '16px',
                                                            }}>
                                                                <div style={{ color: '#64748b', fontWeight: 600, fontSize: '11px', textTransform: 'uppercase', marginBottom: '8px', display: 'flex', alignItems: 'center', gap: '6px' }}>
                                                                    🎙️ Bạn đã đọc · <span style={{ color: '#94a3b8', fontWeight: 400, textTransform: 'none', fontSize: '11px' }}>Click vào từ để nghe phát âm</span>
                                                                </div>
                                                                <div style={{ lineHeight: 2, fontSize: '15px', flexWrap: 'wrap', display: 'flex', gap: '4px' }}>
                                                                    {words.map((w, i) => {
                                                                        const key = w.toLowerCase().replace(/[^a-z']/g, '')
                                                                        const isError = errorSet.has(key)
                                                                        return (
                                                                            <span
                                                                                key={i}
                                                                                onClick={() => speakWord(w)}
                                                                                title={isError ? `"${w}" — phát âm chưa đúng. Click để nghe lại.` : `Click để nghe phát âm "${w}"`}
                                                                                style={{
                                                                                    cursor: 'pointer',
                                                                                    padding: '1px 5px',
                                                                                    borderRadius: '5px',
                                                                                    color: isError ? '#fca5a5' : '#e2e8f0',
                                                                                    background: isError ? 'rgba(239,68,68,0.18)' : 'transparent',
                                                                                    border: isError ? '1px solid rgba(239,68,68,0.35)' : '1px solid transparent',
                                                                                    fontWeight: isError ? 600 : 400,
                                                                                    textDecoration: isError ? 'underline wavy rgba(239,68,68,0.6)' : 'none',
                                                                                    transition: 'all 0.15s',
                                                                                }}
                                                                                onMouseEnter={e => { (e.target as HTMLElement).style.background = isError ? 'rgba(239,68,68,0.28)' : 'rgba(255,255,255,0.08)' }}
                                                                                onMouseLeave={e => { (e.target as HTMLElement).style.background = isError ? 'rgba(239,68,68,0.18)' : 'transparent' }}
                                                                            >
                                                                                {w}
                                                                            </span>
                                                                        )
                                                                    })}
                                                                </div>
                                                                {errorSet.size > 0 && (
                                                                    <div style={{ marginTop: '10px', fontSize: '12px', color: '#f87171', display: 'flex', alignItems: 'center', gap: '6px' }}>
                                                                        ⚠️ {errorSet.size} từ cần cải thiện phát âm — click vào từ đỏ để nghe mẫu
                                                                    </div>
                                                                )}
                                                            </div>
                                                        )
                                                    })()}
                                                    <FeedbackCard result={results[resultKey]} type="speaking" />
                                                    <button
                                                        onClick={reset}
                                                        className="btn-secondary"
                                                        style={{ marginTop: '16px', fontSize: '14px', display: 'flex', alignItems: 'center', gap: '8px' }}
                                                    >
                                                        🔄 Thử lại
                                                    </button>
                                                </div>
                                            ) : (
                                                <div>
                                                    {/* Timer display */}
                                                    {(recordingState === 'preparing' || recordingState === 'recording') && (
                                                        <motion.div
                                                            initial={{ opacity: 0 }} animate={{ opacity: 1 }}
                                                            style={{
                                                                padding: '16px', marginBottom: '16px',
                                                                borderRadius: '12px',
                                                                background: 'rgba(255,255,255,0.03)',
                                                                border: '1px solid rgba(255,255,255,0.06)',
                                                                textAlign: 'center',
                                                            }}
                                                        >
                                                            {recordingState === 'preparing' ? (
                                                                <div>
                                                                    <div style={{ fontSize: '56px', fontFamily: 'Space Grotesk', fontWeight: 800, color: group.color }}>{countdown}</div>
                                                                    <div style={{ color: '#64748b', fontSize: '13px' }}>Chuẩn bị...</div>
                                                                </div>
                                                            ) : (
                                                                <div>
                                                                    <TimerBar timeLeft={timeLeft} totalTime={currentQ?.speakTime || 45} color={group.color} />
                                                                    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '4px', marginTop: '10px' }}>
                                                                        {Array.from({ length: 8 }).map((_, i) => (
                                                                            <div key={i} className="wave-bar" style={{ height: '24px', background: '#ef4444' }} />
                                                                        ))}
                                                                    </div>
                                                                    <div style={{ color: '#94a3b8', fontSize: '13px', marginTop: '8px' }}>Đang ghi âm...</div>
                                                                    {transcript && (
                                                                        <div style={{ marginTop: '12px', fontSize: '13px', color: '#64748b', fontStyle: 'italic', maxHeight: '60px', overflow: 'hidden' }}>
                                                                            {transcript}
                                                                        </div>
                                                                    )}
                                                                </div>
                                                            )}
                                                        </motion.div>
                                                    )}

                                                    {recordingState === 'evaluating' && (
                                                        <div style={{ textAlign: 'center', padding: '20px', color: '#64748b' }}>
                                                            <div style={{ width: '24px', height: '24px', border: '2px solid rgba(255,255,255,0.1)', borderTopColor: group.color, borderRadius: '50%', animation: 'spin 0.8s linear infinite', margin: '0 auto 10px' }} />
                                                            AI đang đánh giá...
                                                        </div>
                                                    )}

                                                    {error && (
                                                        <div style={{
                                                            display: 'flex', alignItems: 'center', gap: '8px',
                                                            padding: '12px 16px', borderRadius: '10px', marginBottom: '16px',
                                                            background: 'rgba(239,68,68,0.08)', border: '1px solid rgba(239,68,68,0.2)',
                                                            color: '#fca5a5', fontSize: '13px',
                                                        }}>
                                                            <AlertCircle size={16} />{error}
                                                        </div>
                                                    )}

                                                    {/* Action buttons */}
                                                    {recordingState === 'idle' && (
                                                        <button className="btn-primary" onClick={startRecording}
                                                            style={{ display: 'flex', alignItems: 'center', gap: '8px', fontSize: '14px' }}>
                                                            {currentQ && currentQ.prepTime > 0 ? (
                                                                <><Play size={15} />Bắt đầu ({currentQ.prepTime}s chuẩn bị)</>
                                                            ) : (
                                                                <><Mic size={15} />Bắt đầu ghi âm</>
                                                            )}
                                                        </button>
                                                    )}
                                                    {recordingState === 'recording' && (
                                                        <button onClick={stopRecording}
                                                            style={{
                                                                display: 'flex', alignItems: 'center', gap: '8px',
                                                                padding: '10px 24px', borderRadius: '10px',
                                                                border: '1px solid rgba(239,68,68,0.3)',
                                                                background: 'rgba(239,68,68,0.15)',
                                                                color: '#fca5a5', fontSize: '14px', fontWeight: 600, cursor: 'pointer',
                                                            }}>
                                                            <Square size={14} />Dừng & Đánh giá
                                                        </button>
                                                    )}
                                                </div>
                                            )}
                                        </div>
                                    </motion.div>
                                )}
                            </AnimatePresence>
                        </motion.div>
                    )
                })}
            </div>
            <style>{`@keyframes spin { to { transform: rotate(360deg); } }`}</style>
        </div>
    )
}
