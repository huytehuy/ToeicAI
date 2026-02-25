import { useState } from 'react'
import { motion } from 'framer-motion'
import { Play } from 'lucide-react'
import type { EvaluationResult } from '../services/gemini'

interface Props {
    result: EvaluationResult
    type: 'speaking' | 'writing'
}

function CriteriaRow({ label, score, max }: { label: string; score?: number; max: number }) {
    if (score === undefined) return null
    const pct = (score / max) * 100
    const color = pct >= 80 ? '#10b981' : pct >= 60 ? '#f59e0b' : pct >= 40 ? '#f97316' : '#ef4444'
    return (
        <div style={{ display: 'flex', alignItems: 'center', gap: '12px', marginBottom: '8px' }}>
            <div style={{ width: '110px', fontSize: '12px', color: '#64748b', fontWeight: 500, flexShrink: 0 }}>{label}</div>
            <div style={{ flex: 1, height: '6px', borderRadius: '3px', background: 'rgba(255,255,255,0.06)' }}>
                <motion.div
                    initial={{ width: 0 }}
                    animate={{ width: `${pct}%` }}
                    transition={{ duration: 0.8, ease: 'easeOut', delay: 0.1 }}
                    style={{ height: '100%', background: color, borderRadius: '3px' }}
                />
            </div>
            <div style={{ fontSize: '13px', fontWeight: 700, color, width: '40px', textAlign: 'right' }}>{score}/{max}</div>
        </div>
    )
}

// ── Speaking: simple % accuracy + model answer ────────────────────────────
function SpeakingResult({ result }: { result: EvaluationResult }) {
    const pct = result.accuracy ?? Math.round((result.score / result.maxScore) * 100)
    const color = pct >= 80 ? '#10b981' : pct >= 60 ? '#f59e0b' : pct >= 40 ? '#f97316' : '#ef4444'
    const label = pct >= 80 ? 'Xuất sắc 🎉' : pct >= 60 ? 'Khá tốt 👍' : pct >= 40 ? 'Cần cố gắng 💪' : 'Luyện thêm nhé 📚'
    const [playing, setPlaying] = useState(false)

    const playModel = () => {
        if (!result.modelAnswer) return
        speechSynthesis.cancel()
        const utt = new SpeechSynthesisUtterance(result.modelAnswer)
        utt.lang = 'en-US'; utt.rate = 0.85
        utt.onstart = () => setPlaying(true)
        utt.onend = () => setPlaying(false)
        utt.onerror = () => setPlaying(false)
        speechSynthesis.speak(utt)
    }

    return (
        <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.4 }}
            style={{ borderRadius: '16px', background: 'rgba(255,255,255,0.03)', border: '1px solid rgba(255,255,255,0.08)', overflow: 'hidden' }}
        >
            {/* Accuracy ring header */}
            <div style={{
                padding: '24px', display: 'flex', alignItems: 'center', gap: '24px',
                background: `linear-gradient(135deg, ${color}10, transparent)`,
                borderBottom: result.modelAnswer ? '1px solid rgba(255,255,255,0.06)' : 'none',
            }}>
                <div style={{ position: 'relative', flexShrink: 0 }}>
                    <svg width="90" height="90" viewBox="0 0 90 90">
                        <circle cx="45" cy="45" r="38" fill="none" stroke="rgba(255,255,255,0.06)" strokeWidth="7" />
                        <motion.circle
                            cx="45" cy="45" r="38"
                            fill="none" stroke={color} strokeWidth="7" strokeLinecap="round"
                            strokeDasharray={`${2 * Math.PI * 38}`}
                            initial={{ strokeDashoffset: 2 * Math.PI * 38 }}
                            animate={{ strokeDashoffset: 2 * Math.PI * 38 * (1 - pct / 100) }}
                            transition={{ duration: 1.2, ease: 'easeOut' }}
                            transform="rotate(-90 45 45)"
                        />
                    </svg>
                    <div style={{ position: 'absolute', top: '50%', left: '50%', transform: 'translate(-50%,-50%)', textAlign: 'center' }}>
                        <div style={{ fontFamily: 'Space Grotesk', fontWeight: 800, fontSize: '22px', color, lineHeight: 1 }}>{pct}</div>
                        <div style={{ fontSize: '10px', color: '#64748b', fontWeight: 600 }}>%</div>
                    </div>
                </div>
                <div>
                    <div style={{ fontFamily: 'Space Grotesk', fontWeight: 800, fontSize: '20px', color, marginBottom: '4px' }}>{label}</div>
                    <div style={{ fontSize: '13px', color: '#64748b' }}>Độ chính xác · Gemini AI</div>
                </div>
            </div>

            {/* Feedback + Strengths + Improvements */}
            {(result.feedback || (result.strengths && result.strengths.length > 0) || (result.improvements && result.improvements.length > 0)) && (
                <div style={{ padding: '16px 24px', display: 'flex', flexDirection: 'column', gap: '14px', borderBottom: result.modelAnswer ? '1px solid rgba(255,255,255,0.06)' : 'none' }}>
                    {result.feedback && (
                        <div style={{ fontSize: '14px', color: '#94a3b8', lineHeight: 1.6 }}>
                            💬 {result.feedback}
                        </div>
                    )}
                    {result.strengths && result.strengths.length > 0 && (
                        <div>
                            <div style={{ fontSize: '11px', color: '#475569', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.05em', marginBottom: '6px' }}>
                                ✅ Điểm mạnh
                            </div>
                            <ul style={{ margin: 0, paddingLeft: '18px', display: 'flex', flexDirection: 'column', gap: '4px' }}>
                                {result.strengths.map((s, i) => (
                                    <li key={i} style={{ fontSize: '13px', color: '#6ee7b7', lineHeight: 1.6 }}>{s}</li>
                                ))}
                            </ul>
                        </div>
                    )}
                    {result.improvements && result.improvements.length > 0 && (
                        <div>
                            <div style={{ fontSize: '11px', color: '#475569', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.05em', marginBottom: '6px' }}>
                                📈 Cần cải thiện
                            </div>
                            <ul style={{ margin: 0, paddingLeft: '18px', display: 'flex', flexDirection: 'column', gap: '4px' }}>
                                {result.improvements.map((imp, i) => (
                                    <li key={i} style={{ fontSize: '13px', color: '#fcd34d', lineHeight: 1.6 }}>{imp}</li>
                                ))}
                            </ul>
                        </div>
                    )}
                </div>
            )}

            {result.modelAnswer && (
                <div style={{ padding: '20px 24px' }}>
                    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '10px' }}>
                        <div style={{ fontSize: '11px', color: '#475569', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.05em' }}>
                            📝 Câu trả lời mẫu
                        </div>
                        <button
                            onClick={playModel}
                            disabled={playing}
                            title="Nghe phát âm mẫu"
                            style={{
                                display: 'inline-flex', alignItems: 'center', gap: '6px',
                                padding: '5px 12px', borderRadius: '8px',
                                border: '1px solid rgba(99,102,241,0.3)',
                                background: playing ? 'rgba(99,102,241,0.18)' : 'rgba(99,102,241,0.08)',
                                color: '#a5b4fc', fontSize: '12px', fontWeight: 600,
                                cursor: playing ? 'default' : 'pointer', transition: 'all 0.15s',
                            }}
                        >
                            <Play size={12} />
                            {playing ? 'Đang phát...' : 'Nghe mẫu'}
                        </button>
                    </div>
                    <div style={{
                        padding: '14px 18px', borderRadius: '10px',
                        background: 'rgba(99,102,241,0.06)', border: '1px solid rgba(99,102,241,0.2)',
                        fontSize: '15px', color: '#e2e8f0', lineHeight: 1.8, fontStyle: 'italic',
                    }}>
                        "{result.modelAnswer}"
                    </div>
                </div>
            )}
        </motion.div>
    )
}

// ── Writing: % accuracy + issues + model answer ───────────────────────────
function WritingResult({ result }: { result: EvaluationResult }) {
    const pct = result.accuracy ?? Math.round((result.score / result.maxScore) * 100)
    const color = pct >= 80 ? '#10b981' : pct >= 60 ? '#f59e0b' : pct >= 40 ? '#f97316' : '#ef4444'
    const label = pct >= 80 ? 'Xuất sắc 🎉' : pct >= 60 ? 'Khá tốt 👍' : pct >= 40 ? 'Cần cố gắng 💪' : 'Luyện thêm nhé 📚'
    const [playing, setPlaying] = useState(false)

    const playModel = () => {
        if (!result.modelAnswer) return
        speechSynthesis.cancel()
        const utt = new SpeechSynthesisUtterance(result.modelAnswer)
        utt.lang = 'en-US'; utt.rate = 0.85
        utt.onstart = () => setPlaying(true)
        utt.onend = () => setPlaying(false)
        utt.onerror = () => setPlaying(false)
        speechSynthesis.speak(utt)
    }

    return (
        <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.4 }}
            style={{ borderRadius: '16px', background: 'rgba(255,255,255,0.03)', border: '1px solid rgba(255,255,255,0.08)', overflow: 'hidden' }}
        >
            {/* Accuracy ring header */}
            <div style={{
                padding: '24px', display: 'flex', alignItems: 'center', gap: '24px',
                background: `linear-gradient(135deg, ${color}10, transparent)`,
                borderBottom: '1px solid rgba(255,255,255,0.06)',
            }}>
                <div style={{ position: 'relative', flexShrink: 0 }}>
                    <svg width="90" height="90" viewBox="0 0 90 90">
                        <circle cx="45" cy="45" r="38" fill="none" stroke="rgba(255,255,255,0.06)" strokeWidth="7" />
                        <motion.circle
                            cx="45" cy="45" r="38"
                            fill="none" stroke={color} strokeWidth="7" strokeLinecap="round"
                            strokeDasharray={`${2 * Math.PI * 38}`}
                            initial={{ strokeDashoffset: 2 * Math.PI * 38 }}
                            animate={{ strokeDashoffset: 2 * Math.PI * 38 * (1 - pct / 100) }}
                            transition={{ duration: 1.2, ease: 'easeOut' }}
                            transform="rotate(-90 45 45)"
                        />
                    </svg>
                    <div style={{ position: 'absolute', top: '50%', left: '50%', transform: 'translate(-50%,-50%)', textAlign: 'center' }}>
                        <div style={{ fontFamily: 'Space Grotesk', fontWeight: 800, fontSize: '22px', color, lineHeight: 1 }}>{pct}</div>
                        <div style={{ fontSize: '10px', color: '#64748b', fontWeight: 600 }}>%</div>
                    </div>
                </div>
                <div>
                    <div style={{ fontFamily: 'Space Grotesk', fontWeight: 800, fontSize: '20px', color, marginBottom: '4px' }}>{label}</div>
                    <div style={{ fontSize: '13px', color: '#64748b' }}>Độ chính xác · Gemini AI</div>
                </div>
            </div>

            <div style={{ padding: '20px 24px', display: 'flex', flexDirection: 'column', gap: '16px' }}>
                {/* Issues list */}
                {result.issues && result.issues.length > 0 && (
                    <div>
                        <div style={{ fontSize: '11px', color: '#475569', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.05em', marginBottom: '10px' }}>
                            ⚠️ Điểm cần sửa
                        </div>
                        <ul style={{ margin: 0, paddingLeft: '18px', display: 'flex', flexDirection: 'column', gap: '6px' }}>
                            {result.issues.map((issue, i) => (
                                <li key={i} style={{ fontSize: '14px', color: '#fcd34d', lineHeight: 1.6 }}>{issue}</li>
                            ))}
                        </ul>
                    </div>
                )}

                {/* Model answer */}
                {result.modelAnswer && (
                    <div>
                        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '10px' }}>
                            <div style={{ fontSize: '11px', color: '#475569', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.05em' }}>
                                📝 Câu trả lời mẫu
                            </div>
                            <button
                                onClick={playModel}
                                disabled={playing}
                                title="Nghe phát âm mẫu"
                                style={{
                                    display: 'inline-flex', alignItems: 'center', gap: '6px',
                                    padding: '5px 12px', borderRadius: '8px',
                                    border: '1px solid rgba(99,102,241,0.3)',
                                    background: playing ? 'rgba(99,102,241,0.18)' : 'rgba(99,102,241,0.08)',
                                    color: '#a5b4fc', fontSize: '12px', fontWeight: 600,
                                    cursor: playing ? 'default' : 'pointer', transition: 'all 0.15s',
                                }}
                            >
                                <Play size={12} />
                                {playing ? 'Đang phát...' : 'Nghe mẫu'}
                            </button>
                        </div>
                        <div style={{
                            padding: '14px 18px', borderRadius: '10px',
                            background: 'rgba(99,102,241,0.06)', border: '1px solid rgba(99,102,241,0.2)',
                            fontSize: '15px', color: '#e2e8f0', lineHeight: 1.8, fontStyle: 'italic',
                        }}>
                            "{result.modelAnswer}"
                        </div>
                    </div>
                )}
            </div>
        </motion.div>
    )
}

export default function FeedbackCard({ result, type }: Props) {
    if (type === 'speaking') return <SpeakingResult result={result} />
    return <WritingResult result={result} />
}
