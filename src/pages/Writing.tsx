import { useState, useEffect, useRef } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { PenSquare, Clock, Send, ChevronDown, ChevronUp, AlertCircle, RotateCcw } from 'lucide-react'
import { evaluateWriting, type EvaluationResult, type GeneratedQuestion } from '../services/gemini'
import { useApp } from '../context/AppContext'
import FeedbackCard from '../components/FeedbackCard'
import TimerBar from '../components/TimerBar'
import ImageGenPanel from '../components/ImageGenPanel'
import QuestionGenButton from '../components/QuestionGenButton'
import type { ToeicTaskType } from '../services/gemini'

// ── TOEIC Writing: 8 questions ────────────────────────────────────────────────
const writingGroups = [
    {
        id: 'q1_5',
        label: 'Questions 1–5',
        title: 'Write a Sentence Based on a Picture',
        description: 'Viết một câu sử dụng cả hai từ gợi ý để mô tả ảnh. Mỗi câu giới hạn ~8 phút.',
        time: 480, // 8 minutes per question
        color: '#22d3ee',
        colorBg: 'rgba(34,211,238,0.08)',
        hasImage: true,
        minChars: 10, maxChars: 300,
        questions: [
            {
                qNum: 'Q1',
                prompt: 'Write ONE sentence that describes the picture and uses BOTH words:\n\nSTAFF / TRAIN',
                taskDesc: 'Write one sentence describing what is happening in the picture using both words: STAFF and TRAIN.',
                placeholder: 'Write one sentence using both "staff" and "train"...',
                defaultImageTopic: 'A manager training new staff members in a modern office boardroom',
            },
            {
                qNum: 'Q2',
                prompt: 'Write ONE sentence that describes the picture and uses BOTH words:\n\nCUSTOMER / PURCHASE',
                taskDesc: 'Write one sentence describing what is happening in the picture using both words: CUSTOMER and PURCHASE.',
                placeholder: 'Write one sentence using both "customer" and "purchase"...',
                defaultImageTopic: 'A customer making a purchase at a retail store checkout counter',
            },
            {
                qNum: 'Q3',
                prompt: 'Write ONE sentence that describes the picture and uses BOTH words:\n\nDELIVER / PACKAGE',
                taskDesc: 'Write one sentence describing what is happening in the picture using both words: DELIVER and PACKAGE.',
                placeholder: 'Write one sentence using both "deliver" and "package"...',
                defaultImageTopic: 'A delivery person handing a package to someone at their front door',
            },
            {
                qNum: 'Q4',
                prompt: 'Write ONE sentence that describes the picture and uses BOTH words:\n\nCONFERENCE / PRESENT',
                taskDesc: 'Write one sentence describing what is happening in the picture using both words: CONFERENCE and PRESENT.',
                placeholder: 'Write one sentence using both "conference" and "present"...',
                defaultImageTopic: 'A business presenter speaking on stage at an international conference with an audience',
            },
            {
                qNum: 'Q5',
                prompt: 'Write ONE sentence that describes the picture and uses BOTH words:\n\nPATIENT / EXAMINE',
                taskDesc: 'Write one sentence describing what is happening in the picture using both words: PATIENT and EXAMINE.',
                placeholder: 'Write one sentence using both "patient" and "examine"...',
                defaultImageTopic: 'A doctor examining a patient in a hospital examination room',
            },
        ],
    },
    {
        id: 'q6_7',
        label: 'Questions 6–7',
        title: 'Respond to a Written Request',
        description: 'Đọc email/memo và viết email phản hồi (150 từ trở lên, 10 phút/câu).',
        time: 600, // 10 minutes
        color: '#ec4899',
        colorBg: 'rgba(236,72,153,0.08)',
        hasImage: false,
        minChars: 100, maxChars: 600,
        questions: [
            {
                qNum: 'Q6',
                prompt: 'Read the e-mail below and write a reply:\n• Accept the invitation\n• Suggest one item to add to the agenda',
                context: `From: Linda Chen <l.chen@globaltech.com>
To: Staff
Subject: Team Meeting – Next Thursday

Dear Team,

I would like to schedule a team meeting next Thursday, March 5th, at 2:00 PM in Conference Room B. We will discuss the Q1 project updates and plan for the upcoming product launch.

Please confirm your attendance and let me know if you have any topics to add to the agenda.

Best regards,
Linda Chen
Project Manager`,
                taskDesc: 'Reply to Linda Chen\'s email: accept the meeting on March 5th at 2 PM and suggest one agenda item to discuss.',
                placeholder: 'Write your reply email here...',
            },
            {
                qNum: 'Q7',
                prompt: 'Read the e-mail below and write a reply:\n• Acknowledge the policy\n• Ask ONE clarifying question',
                context: `MEMORANDUM

To: All Employees
From: HR Department
Date: February 24, 2026
Subject: New Remote Work Policy

Effective March 1st, all employees may work remotely up to two days per week. Employees must notify their manager in advance and ensure they are reachable during core working hours (9 AM – 3 PM).

Please review the full policy document on the company intranet and comply accordingly.

HR Department`,
                taskDesc: 'Reply to the HR memo: acknowledge the new remote work policy and ask one clarifying question.',
                placeholder: 'Write your reply memo here...',
            },
        ],
    },
    {
        id: 'q8',
        label: 'Question 8',
        title: 'Write an Opinion Essay',
        description: 'Viết bài luận ý kiến (tối thiểu 300 từ, 30 phút). Nêu rõ quan điểm, lý do, ví dụ.',
        time: 1800, // 30 minutes
        color: '#10b981',
        colorBg: 'rgba(16,185,129,0.08)',
        hasImage: false,
        minChars: 300, maxChars: 2000,
        questions: [
            {
                qNum: 'Q8',
                prompt: 'Read the following question and write an essay of at least 300 words:',
                context: 'Some people believe that companies should prioritize hiring experienced workers, while others think it is better to hire younger workers who can be trained. Which viewpoint do you agree with?\n\nGive specific reasons and examples to support your opinion.',
                taskDesc: 'Write a 300+ word opinion essay on whether companies should hire experienced workers or trainable young workers. State and support your viewpoint with reasons and examples.',
                placeholder: 'Write your opinion essay here (minimum 300 words)...',
            },
            {
                qNum: 'Q8',
                prompt: 'Read the following question and write an essay of at least 300 words:',
                context: 'Many companies are now using artificial intelligence (AI) tools to assist employees with their daily tasks. Do you think this trend has more benefits or drawbacks for workers?\n\nGive specific reasons and examples to support your opinion.',
                taskDesc: 'Write a 300+ word opinion essay on whether AI tools in the workplace have more benefits or drawbacks for workers.',
                placeholder: 'Write your opinion essay here (minimum 300 words)...',
            },
        ],
    },
]

// Map writing group id → task type for question generation
const writingTaskTypes: Record<string, ToeicTaskType> = {
    q1_5: 'write_sentence',
    q6_7: 'respond_email',
    q8: 'opinion_essay',
}

// ── Component ─────────────────────────────────────────────────────────────────
export default function Writing() {
    const { apiKey, addHistory } = useApp()
    const [openGroup, setOpenGroup] = useState<string | null>(null)
    const [activeQIdx, setActiveQIdx] = useState(0)
    const [text, setText] = useState('')
    const [isLoading, setIsLoading] = useState(false)
    const [result, setResult] = useState<EvaluationResult | null>(null)
    const [error, setError] = useState('')
    const [submitted, setSubmitted] = useState(false)
    const [timeLeft, setTimeLeft] = useState(0)
    const timerRef = useRef<ReturnType<typeof setInterval> | null>(null)
    // Dynamic generated questions: key = `groupId-qIdx`
    const [dynamicQ, setDynamicQ] = useState<Record<string, GeneratedQuestion>>({})

    const currentGroup = writingGroups.find(g => g.id === openGroup)
    const currentQ = currentGroup?.questions[activeQIdx]
    const dynKey = `${openGroup}-${activeQIdx}`
    const dyn = dynamicQ[dynKey]

    // Resolved content (dynamic overrides static)
    const resolvedContext = dyn?.context ?? (currentQ as any)?.context ?? ''
    const resolvedPrompt = dyn?.prompt ?? (currentQ as any)?.prompt ?? ''
    const resolvedImageTopic = dyn?.imageTopic ?? (currentQ as any)?.defaultImageTopic ?? ''
    // For write_sentence: keyword override
    const resolvedKeywords = dyn?.keywords

    const wordCount = text.trim().split(/\s+/).filter(Boolean).length
    const charCount = text.length

    // ── Persist answer text to localStorage ──────────────────────────────────
    const lsKey = openGroup ? `toeic-writing-${openGroup}-${activeQIdx}` : null

    // Load saved text when question changes
    useEffect(() => {
        if (!lsKey) { setText(''); return }
        const saved = localStorage.getItem(lsKey)
        setText(saved ?? '')
        setResult(null)
        setSubmitted(false)
        setError('')
    }, [lsKey]) // eslint-disable-line react-hooks/exhaustive-deps

    // Save text as user types
    useEffect(() => {
        if (lsKey) localStorage.setItem(lsKey, text)
    }, [text, lsKey])

    // Timer
    useEffect(() => {
        if (timerRef.current) clearInterval(timerRef.current)
        if (!openGroup || !currentGroup) { setTimeLeft(0); return }
        setTimeLeft(currentGroup.time)
        timerRef.current = setInterval(() => {
            setTimeLeft(prev => {
                if (prev <= 1) { clearInterval(timerRef.current!); return 0 }
                return prev - 1
            })
        }, 1000)
        return () => { if (timerRef.current) clearInterval(timerRef.current) }
    }, [openGroup, activeQIdx]) // eslint-disable-line react-hooks/exhaustive-deps

    const handleSubmit = async () => {
        if (!apiKey) { setError('Vui lòng nhập Gemini API Key trong Settings.'); return }
        if (!text.trim() || charCount < (currentGroup?.minChars || 10)) {
            setError(`Vui lòng viết ít nhất ${currentGroup?.minChars} ký tự.`); return
        }
        setError(''); setIsLoading(true)
        try {
            const res = await evaluateWriting(
                apiKey, text,
                `${currentGroup?.title} – ${currentQ?.qNum}`,
                currentQ?.taskDesc || ''
            )
            setResult(res); setSubmitted(true)
            addHistory({
                type: 'writing',
                part: `${currentGroup?.label} – ${currentGroup?.title}`,
                score: res.score, maxScore: res.maxScore, feedback: res.feedback,
            })
        } catch (e: any) {
            setError(e.message || 'Lỗi khi gọi Gemini API.')
        } finally {
            setIsLoading(false)
        }
    }

    const reset = () => {
        setText('')
        setResult(null)
        setError('')
        setSubmitted(false)
        // Clear this question's saved answer
        if (lsKey) localStorage.removeItem(lsKey)
    }

    const selectGroup = (id: string) => {
        reset()
        setOpenGroup(prev => prev === id ? null : id)
        setActiveQIdx(0)
    }

    const selectQ = (qi: number) => { reset(); setActiveQIdx(qi) }

    const formatTime = (s: number) => `${Math.floor(s / 60)}:${(s % 60).toString().padStart(2, '0')}`

    return (
        <div style={{ padding: '40px', maxWidth: '900px' }}>
            {/* Header */}
            <motion.div initial={{ opacity: 0, y: -10 }} animate={{ opacity: 1, y: 0 }} style={{ marginBottom: '32px' }}>
                <div style={{
                    display: 'inline-flex', alignItems: 'center', gap: '6px',
                    padding: '4px 14px', borderRadius: '20px', marginBottom: '12px',
                    background: 'rgba(34,211,238,0.1)', border: '1px solid rgba(34,211,238,0.3)',
                    fontSize: '12px', fontWeight: 600, color: '#22d3ee', letterSpacing: '0.05em',
                }}>
                    <PenSquare size={12} /> WRITING TEST
                </div>
                <h1 style={{ fontFamily: 'Space Grotesk', fontWeight: 800, fontSize: '32px', color: 'white', marginBottom: '8px' }}>
                    Writing Practice
                </h1>
                <p style={{ color: '#64748b', fontSize: '15px' }}>
                    8 câu hỏi · ~60 phút · Chọn nhóm câu để bắt đầu luyện tập.
                </p>
            </motion.div>

            {/* Groups */}
            <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
                {writingGroups.map((group, gIdx) => {
                    const isOpen = openGroup === group.id
                    return (
                        <motion.div
                            key={group.id}
                            initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }}
                            transition={{ delay: gIdx * 0.08 }}
                            className="glass-card" style={{ overflow: 'hidden' }}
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
                                    <PenSquare size={18} color={group.color} />
                                </div>
                                <div style={{ flex: 1 }}>
                                    <div style={{ display: 'flex', alignItems: 'center', gap: '10px', flexWrap: 'wrap' }}>
                                        <span style={{ fontWeight: 700, fontSize: '15px', color: 'white' }}>{group.title}</span>
                                        <span style={{ padding: '2px 8px', borderRadius: '6px', fontSize: '11px', fontWeight: 600, background: `${group.color}15`, color: group.color }}>{group.label}</span>
                                        {group.hasImage && (
                                            <span style={{ padding: '2px 8px', borderRadius: '6px', fontSize: '11px', fontWeight: 600, background: 'rgba(251,191,36,0.1)', color: '#fbbf24' }}>🖼️ Có ảnh</span>
                                        )}
                                    </div>
                                    <div style={{ fontSize: '13px', color: '#64748b', marginTop: '2px' }}>{group.description}</div>
                                </div>
                                <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                                    <div style={{ display: 'flex', alignItems: 'center', gap: '5px', color: '#64748b', fontSize: '13px', flexShrink: 0 }}>
                                        <Clock size={14} />{formatTime(group.time)}
                                    </div>
                                    {isOpen ? <ChevronUp size={18} color="#64748b" /> : <ChevronDown size={18} color="#64748b" />}
                                </div>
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
                                                        <button key={qi} onClick={() => selectQ(qi)} style={{
                                                            padding: '6px 16px', borderRadius: '8px', border: 'none',
                                                            background: activeQIdx === qi ? group.color : 'rgba(255,255,255,0.06)',
                                                            color: activeQIdx === qi ? 'white' : '#64748b',
                                                            fontSize: '13px', fontWeight: 600, cursor: 'pointer',
                                                        }}>{q.qNum}</button>
                                                    ))}
                                                </div>
                                            )}

                                            {/* Task card */}
                                            <div style={{
                                                padding: '20px', borderRadius: '12px',
                                                background: group.colorBg, border: `1px solid ${group.color}25`,
                                                marginBottom: '20px',
                                            }}>
                                                {/* Header row: title + generate button */}
                                                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '12px' }}>
                                                    <div style={{ fontSize: '12px', color: group.color, fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.05em' }}>
                                                        Task · {currentQ?.qNum}
                                                    </div>
                                                    <QuestionGenButton
                                                        taskType={writingTaskTypes[group.id]}
                                                        color={group.color}
                                                        onGenerated={q => { setDynamicQ(prev => ({ ...prev, [dynKey]: q })); reset() }}
                                                    />
                                                </div>

                                                {/* Timer bar inside task card */}
                                                {timeLeft > 0 && !submitted && (
                                                    <TimerBar timeLeft={timeLeft} totalTime={group.time} color={group.color} />
                                                )}

                                                {/* Image gen for Q1-5 — auto-triggered when QuestionGenButton fires */}
                                                {group.hasImage && currentQ && (
                                                    <div style={{ marginBottom: '14px' }}>
                                                        <ImageGenPanel
                                                            defaultTopic={resolvedImageTopic}
                                                            triggerTopic={resolvedImageTopic}
                                                            hideTopic={true}
                                                            color={group.color}
                                                        />
                                                    </div>
                                                )}

                                                <div style={{ color: '#94a3b8', fontSize: '13px', whiteSpace: 'pre-line', lineHeight: 1.7, marginBottom: resolvedContext ? '14px' : 0 }}>
                                                    {/* For write_sentence, show generated keywords prominently if available */}
                                                    {group.hasImage && resolvedKeywords ? (
                                                        <>
                                                            Write ONE sentence that describes the picture and uses BOTH words:{' '}
                                                            <strong style={{ color: group.color, fontSize: '15px' }}>{resolvedKeywords}</strong>
                                                        </>
                                                    ) : resolvedPrompt}
                                                </div>

                                                {resolvedContext && (
                                                    <div style={{
                                                        padding: '14px', borderRadius: '8px',
                                                        background: 'rgba(0,0,0,0.25)',
                                                        fontSize: '14px', color: '#e2e8f0',
                                                        lineHeight: 1.75, whiteSpace: 'pre-line',
                                                        fontFamily: group.id === 'q6_7' ? 'monospace' : 'Inter',
                                                    }}>{resolvedContext}</div>
                                                )}
                                            </div>

                                            {/* Writing area */}
                                            {!submitted ? (
                                                <>
                                                    <textarea
                                                        className="toeic-textarea"
                                                        rows={group.id === 'q1_5' ? 3 : group.id === 'q6_7' ? 8 : 12}
                                                        value={text}
                                                        onChange={e => setText(e.target.value)}
                                                        placeholder={currentQ?.placeholder}
                                                        maxLength={group.maxChars}
                                                        onKeyDown={e => {
                                                            if (e.key === 'Enter' && e.ctrlKey) handleSubmit()
                                                        }}
                                                    />
                                                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: '8px', marginBottom: '16px' }}>
                                                        <div style={{ fontSize: '12px', color: '#475569' }}>
                                                            {wordCount} words · {charCount}/{group.maxChars} chars
                                                            {group.id === 'q8' && (
                                                                <span style={{ marginLeft: '8px', color: wordCount >= 300 ? '#10b981' : '#f59e0b' }}>
                                                                    {wordCount >= 300 ? '✓ ≥300 words' : `Cần thêm ${300 - wordCount} từ`}
                                                                </span>
                                                            )}
                                                        </div>
                                                        <div style={{ fontSize: '12px', color: charCount < group.minChars ? '#ef4444' : '#10b981' }}>
                                                            {charCount < group.minChars ? `Tối thiểu ${group.minChars} ký tự` : '✓ Đủ độ dài'}
                                                        </div>
                                                    </div>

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

                                                    <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                                                        <button
                                                            className="btn-primary"
                                                            onClick={handleSubmit}
                                                            disabled={isLoading}
                                                            style={{ display: 'flex', alignItems: 'center', gap: '8px', fontSize: '14px', opacity: isLoading ? 0.7 : 1 }}
                                                        >
                                                            {isLoading ? (
                                                                <><div style={{ width: '16px', height: '16px', border: '2px solid rgba(255,255,255,0.3)', borderTopColor: 'white', borderRadius: '50%', animation: 'spin 0.8s linear infinite' }} />Đang đánh giá...</>
                                                            ) : (
                                                                <><Send size={15} />Submit & Evaluate</>
                                                            )}
                                                        </button>
                                                        <span style={{ fontSize: '12px', color: '#475569' }}>hoặc Ctrl+Enter</span>
                                                    </div>
                                                </>
                                            ) : (
                                                <div>
                                                    <div style={{
                                                        padding: '14px', borderRadius: '10px',
                                                        background: 'rgba(255,255,255,0.03)', border: '1px solid rgba(255,255,255,0.08)',
                                                        marginBottom: '20px', fontSize: '14px', color: '#94a3b8',
                                                        lineHeight: 1.7, whiteSpace: 'pre-wrap',
                                                    }}>
                                                        <span style={{ color: '#64748b', fontWeight: 600, fontSize: '11px', display: 'block', marginBottom: '6px', textTransform: 'uppercase', letterSpacing: '0.05em' }}>Your Answer</span>
                                                        {text}
                                                    </div>
                                                    {result && <FeedbackCard result={result} type="writing" />}
                                                    <button className="btn-secondary" onClick={reset}
                                                        style={{ display: 'flex', alignItems: 'center', gap: '8px', fontSize: '14px', marginTop: '16px' }}>
                                                        <RotateCcw size={14} />Thử lại
                                                    </button>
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
