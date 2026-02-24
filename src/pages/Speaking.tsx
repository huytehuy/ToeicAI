import { useState, useRef, useCallback, useEffect } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { Mic, Square, Play, ChevronDown, ChevronUp, AlertCircle } from 'lucide-react'
import { evaluateSpeaking, type EvaluationResult, type GeneratedQuestion } from '../services/gemini'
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
            {
                qNum: 'Q1',
                prepTime: 45, speakTime: 45,
                prompt: 'Đọc to đoạn văn sau:',
                context: `Good morning, and welcome to Channel 7 News. I'm Sarah Mitchell. Our top story tonight: city officials have announced a new public transportation plan that will expand the subway network by three new lines over the next five years. The project is expected to reduce traffic congestion by up to forty percent and create over two thousand new jobs.`,
                taskDesc: 'Read aloud a news broadcast announcement about a new subway expansion project.',
                placeholder: 'Bấm Bắt đầu và đọc đoạn văn trên.',
            },
            {
                qNum: 'Q2',
                prepTime: 45, speakTime: 45,
                prompt: 'Đọc to đoạn văn sau:',
                context: `Thank you for calling Meridian Bank. Please listen carefully as our menu options have recently changed. For account balances and recent transactions, press one. For loan and mortgage inquiries, press two. To report a lost or stolen card, press zero to speak with a representative at any time.`,
                taskDesc: 'Read aloud a bank telephone menu recording.',
                placeholder: 'Bấm Bắt đầu và đọc đoạn văn trên.',
            },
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
            {
                qNum: 'Q3',
                prepTime: 30, speakTime: 45,
                prompt: 'Mô tả bức ảnh dưới đây chi tiết nhất có thể.',
                context: '',
                taskDesc: 'Describe a picture of a workplace scene in detail, including people, actions, objects, and setting.',
                placeholder: 'Bấm Bắt đầu và mô tả bức ảnh trên.',
                defaultImageTopic: 'Office meeting room with three colleagues discussing around a conference table with laptops and documents',
            },
            {
                qNum: 'Q4',
                prepTime: 30, speakTime: 45,
                prompt: 'Mô tả bức ảnh dưới đây chi tiết nhất có thể.',
                context: '',
                taskDesc: 'Describe a picture of an everyday public scene in detail, including people, actions, objects, and setting.',
                placeholder: 'Bấm Bắt đầu và mô tả bức ảnh trên.',
                defaultImageTopic: 'Busy coffee shop with customers ordering at the counter, barista making drinks, and people working on laptops',
            },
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
            {
                qNum: 'Q5',
                prepTime: 0, speakTime: 15,
                prompt: 'Imagine that an English-language magazine is conducting a survey about shopping habits.',
                context: 'Topic: Shopping Habits\n\nHow often do you go shopping, and what types of stores do you usually visit?',
                taskDesc: 'Answer a short question about your shopping frequency and preferred store types.',
                placeholder: 'Bấm Bắt đầu và trả lời câu hỏi.',
            },
            {
                qNum: 'Q6',
                prepTime: 0, speakTime: 15,
                prompt: 'Imagine that an English-language magazine is conducting a survey about shopping habits.',
                context: 'Topic: Shopping Habits\n\nDo you prefer shopping online or in person? Why?',
                taskDesc: 'Compare online vs in-person shopping and give a preference with reason.',
                placeholder: 'Bấm Bắt đầu và trả lời câu hỏi.',
            },
            {
                qNum: 'Q7',
                prepTime: 0, speakTime: 30,
                prompt: 'Imagine that an English-language magazine is conducting a survey about shopping habits.',
                context: 'Topic: Shopping Habits\n\nDescribe a recent shopping experience that was particularly memorable. What made it stand out?',
                taskDesc: 'Describe a memorable shopping experience with specific details about what made it special.',
                placeholder: 'Bấm Bắt đầu và trả lời câu hỏi.',
            },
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
            {
                qNum: 'Q8',
                prepTime: 30, speakTime: 15,
                prompt: 'Bạn có 30 giây xem thông tin dưới đây. Trả lời câu hỏi dựa trên lịch trình.',
                context: `DOWNTOWN BUSINESS CONFERENCE – Schedule
━━━━━━━━━━━━━━━━━━━━━━━━━━━
Date: March 15, 2026 | Venue: Grand Hilton Hotel, Hall B

09:00 – Registration & Welcome Coffee
09:30 – Opening Keynote: "Innovation in the Workplace" (Dr. James Park)
11:00 – Workshop A: Digital Marketing Trends (Room 201)
11:00 – Workshop B: Leadership Skills (Room 202)
13:00 – Networking Lunch (Rooftop Terrace)
14:30 – Panel Discussion: "The Future of Remote Work"
16:00 – Closing Remarks & Certificates
━━━━━━━━━━━━━━━━━━━━━━━━━━━
Contact: events@bizconf.com | Free parking available`,
                taskDesc: 'Answer: What time does the networking lunch begin, and where is it held?',
                placeholder: 'Trả lời câu hỏi: What time does the networking lunch begin, and where is it held?',
            },
            {
                qNum: 'Q9',
                prepTime: 0, speakTime: 15,
                prompt: 'Tiếp tục dựa trên lịch hội nghị trên.',
                context: `(Dựa vào lịch hội nghị ở Q8)`,
                taskDesc: 'Answer: Which two workshops run simultaneously, and what are their topics?',
                placeholder: 'Trả lời dựa vào lịch ở trên: Which two workshops run simultaneously?',
            },
            {
                qNum: 'Q10',
                prepTime: 0, speakTime: 30,
                prompt: 'Tiếp tục dựa trên lịch hội nghị trên.',
                context: `(Dựa vào lịch hội nghị ở Q8)`,
                taskDesc: 'Answer: A friend asks you to describe the full day schedule of the conference. Give them a complete overview.',
                placeholder: 'Mô tả toàn bộ lịch trình hội nghị cho người hỏi.',
            },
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
            {
                qNum: 'Q11',
                prepTime: 15, speakTime: 60,
                prompt: 'Đọc câu hỏi và chuẩn bị 15 giây trước khi trả lời.',
                context: 'Do you agree or disagree with the following statement?\n\n"Working from home is more productive than working in an office."\n\nGive your opinion and support it with specific reasons and examples.',
                taskDesc: 'Express and support an opinion on whether working from home is more productive than working in an office.',
                placeholder: 'Trình bày quan điểm với lý do và ví dụ cụ thể.',
            },
            {
                qNum: 'Q11',
                prepTime: 15, speakTime: 60,
                prompt: 'Đọc câu hỏi và chuẩn bị 15 giây trước khi trả lời.',
                context: 'Do you agree or disagree with the following statement?\n\n"Companies should offer four-day work weeks instead of five-day work weeks."\n\nGive your opinion and support it with specific reasons and examples.',
                taskDesc: 'Express and support an opinion on the four-day work week proposal.',
                placeholder: 'Trình bày quan điểm với lý do và ví dụ cụ thể.',
            },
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
    const resolvedPrompt = dyn?.prompt ?? currentQ?.prompt ?? ''
    const resolvedImageTopic = dyn?.imageTopic ?? (currentQ as any)?.defaultImageTopic ?? ''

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
                                                <div style={{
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
                                                            onGenerated={q => setDynamicQ(prev => ({ ...prev, [dynKey]: q }))}
                                                        />
                                                    </div>
                                                    <ImageGenPanel
                                                        defaultTopic={resolvedImageTopic}
                                                        triggerTopic={resolvedImageTopic}
                                                        hideTopic={true}
                                                        color={group.color}
                                                    />
                                                    <div style={{ color: '#64748b', fontSize: '13px', marginTop: '4px' }}>
                                                        {resolvedPrompt}
                                                    </div>
                                                </div>
                                            )}

                                            {/* Non-image prompt */}
                                            {!group.hasImage && currentQ && (
                                                <div style={{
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
                                                            onGenerated={q => setDynamicQ(prev => ({ ...prev, [dynKey]: q }))}
                                                        />
                                                    </div>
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
                                                </div>
                                            )}

                                            {/* Recording area */}
                                            {results[resultKey] ? (
                                                <div>
                                                    {transcript && (
                                                        <div style={{
                                                            padding: '14px', borderRadius: '10px',
                                                            background: 'rgba(255,255,255,0.03)', border: '1px solid rgba(255,255,255,0.08)',
                                                            marginBottom: '16px', fontSize: '14px', color: '#94a3b8', lineHeight: 1.7,
                                                        }}>
                                                            <span style={{ color: '#64748b', fontWeight: 600, fontSize: '11px', display: 'block', marginBottom: '4px', textTransform: 'uppercase' }}>Your Answer</span>
                                                            {transcript}
                                                        </div>
                                                    )}
                                                    <FeedbackCard result={results[resultKey]} type="speaking" />
                                                    <button
                                                        onClick={reset}
                                                        className="btn-secondary"
                                                        style={{ marginTop: '16px', fontSize: '14px', display: 'flex', alignItems: 'center', gap: '8px' }}
                                                    >
                                                        Thử lại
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
