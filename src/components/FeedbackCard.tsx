import { useState } from 'react'
import { motion } from 'framer-motion'
import { CheckCircle, TrendingUp, Copy, Check } from 'lucide-react'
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

export default function FeedbackCard({ result, type }: Props) {
    const pct = Math.round((result.score / result.maxScore) * 100)
    const scoreColor = pct >= 80 ? '#10b981' : pct >= 60 ? '#f59e0b' : pct >= 40 ? '#f97316' : '#ef4444'
    const scoreLabel = pct >= 80 ? 'Excellent' : pct >= 60 ? 'Good' : pct >= 40 ? 'Fair' : 'Needs Improvement'
    const feedbackClass = pct >= 80 ? 'feedback-excellent' : pct >= 60 ? 'feedback-good' : pct >= 40 ? 'feedback-fair' : 'feedback-poor'
    const [copied, setCopied] = useState(false)

    const handleCopy = () => {
        const text = [
            `Score: ${result.score}/${result.maxScore} (${pct}%) – ${scoreLabel}`,
            ``,
            `Feedback: ${result.feedback}`,
            result.strengths?.length ? `\nStrengths:\n${result.strengths.map(s => `• ${s}`).join('\n')}` : '',
            result.improvements?.length ? `\nImprovements:\n${result.improvements.map(s => `• ${s}`).join('\n')}` : '',
        ].filter(Boolean).join('\n')
        navigator.clipboard.writeText(text).then(() => {
            setCopied(true)
            setTimeout(() => setCopied(false), 2000)
        })
    }

    return (
        <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.4 }}
            style={{
                borderRadius: '16px',
                background: 'rgba(255,255,255,0.03)',
                border: '1px solid rgba(255,255,255,0.08)',
                overflow: 'hidden',
            }}
        >
            {/* Score header */}
            <div style={{
                padding: '24px',
                background: `linear-gradient(135deg, ${scoreColor}10, transparent)`,
                borderBottom: '1px solid rgba(255,255,255,0.06)',
                display: 'flex', alignItems: 'center', gap: '20px',
            }}>
                {/* Score ring */}
                <div style={{ position: 'relative', flexShrink: 0 }}>
                    <svg width="80" height="80" viewBox="0 0 80 80">
                        <circle cx="40" cy="40" r="34" fill="none" stroke="rgba(255,255,255,0.06)" strokeWidth="6" />
                        <motion.circle
                            cx="40" cy="40" r="34"
                            fill="none"
                            stroke={scoreColor}
                            strokeWidth="6"
                            strokeLinecap="round"
                            strokeDasharray={`${2 * Math.PI * 34}`}
                            initial={{ strokeDashoffset: 2 * Math.PI * 34 }}
                            animate={{ strokeDashoffset: 2 * Math.PI * 34 * (1 - pct / 100) }}
                            transition={{ duration: 1, ease: 'easeOut' }}
                            transform="rotate(-90 40 40)"
                        />
                    </svg>
                    <div style={{
                        position: 'absolute', top: '50%', left: '50%',
                        transform: 'translate(-50%, -50%)',
                        textAlign: 'center',
                    }}>
                        <div style={{ fontFamily: 'Space Grotesk', fontWeight: 800, fontSize: '20px', color: scoreColor, lineHeight: 1 }}>
                            {pct}
                        </div>
                        <div style={{ fontSize: '9px', color: '#64748b', fontWeight: 600 }}>%</div>
                    </div>
                </div>

                <div style={{ flex: 1 }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '4px' }}>
                        <div style={{ fontFamily: 'Space Grotesk', fontWeight: 800, fontSize: '22px', color: scoreColor }}>
                            {result.score} / {result.maxScore}
                        </div>
                        <div style={{
                            padding: '3px 10px', borderRadius: '20px',
                            background: `${scoreColor}15`,
                            border: `1px solid ${scoreColor}40`,
                            fontSize: '11px', fontWeight: 700, color: scoreColor,
                            letterSpacing: '0.05em',
                        }}>
                            {scoreLabel}
                        </div>
                    </div>
                    <div style={{ fontSize: '13px', color: '#94a3b8' }}>AI Evaluation by Gemini 2.5 Flash</div>
                </div>

                {/* Copy button */}
                <button
                    onClick={handleCopy}
                    title="Copy feedback"
                    style={{
                        background: copied ? 'rgba(16,185,129,0.1)' : 'rgba(255,255,255,0.05)',
                        border: `1px solid ${copied ? 'rgba(16,185,129,0.3)' : 'rgba(255,255,255,0.1)'}`,
                        borderRadius: '8px',
                        padding: '8px',
                        cursor: 'pointer',
                        color: copied ? '#10b981' : '#64748b',
                        display: 'flex', alignItems: 'center', gap: '5px',
                        fontSize: '12px', fontWeight: 500,
                        transition: 'all 0.2s',
                        flexShrink: 0,
                    }}
                >
                    {copied ? <Check size={14} /> : <Copy size={14} />}
                    {copied ? 'Copied!' : 'Copy'}
                </button>
            </div>

            <div style={{ padding: '24px' }}>
                {/* Criteria breakdown */}
                <div style={{ marginBottom: '20px' }}>
                    <div style={{ fontSize: '11px', color: '#475569', fontWeight: 600, textTransform: 'uppercase', letterSpacing: '0.05em', marginBottom: '12px' }}>
                        Score Breakdown
                    </div>
                    {type === 'speaking' ? (
                        <>
                            <CriteriaRow label="Pronunciation" score={result.pronunciation} max={3} />
                            <CriteriaRow label="Fluency" score={result.fluency} max={3} />
                            <CriteriaRow label="Grammar" score={result.grammar} max={3} />
                            <CriteriaRow label="Vocabulary" score={result.vocabulary} max={3} />
                            <CriteriaRow label="Coherence" score={result.coherence} max={3} />
                        </>
                    ) : (
                        <>
                            <CriteriaRow label="Grammar" score={result.grammar} max={5} />
                            <CriteriaRow label="Vocabulary" score={result.vocabulary} max={5} />
                            <CriteriaRow label="Coherence" score={result.coherence} max={5} />
                            <CriteriaRow label="Task Completion" score={result.taskCompletion} max={5} />
                        </>
                    )}
                </div>

                {/* Overall feedback */}
                <div className={feedbackClass} style={{
                    padding: '14px 16px',
                    borderRadius: '10px',
                    background: 'rgba(255,255,255,0.02)',
                    marginBottom: '16px',
                    paddingLeft: '19px',
                }}>
                    <div style={{ fontSize: '11px', color: '#475569', fontWeight: 600, textTransform: 'uppercase', letterSpacing: '0.05em', marginBottom: '6px' }}>
                        Overall Feedback
                    </div>
                    <p style={{ fontSize: '14px', color: '#e2e8f0', lineHeight: 1.7, margin: 0 }}>
                        {result.feedback}
                    </p>
                </div>

                {/* Strengths */}
                {result.strengths && result.strengths.length > 0 && (
                    <div style={{ marginBottom: '12px' }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '6px', marginBottom: '8px' }}>
                            <CheckCircle size={14} color="#10b981" />
                            <div style={{ fontSize: '12px', color: '#10b981', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.05em' }}>
                                Strengths
                            </div>
                        </div>
                        <ul style={{ margin: 0, paddingLeft: '20px' }}>
                            {result.strengths.map((s, i) => (
                                <li key={i} style={{ fontSize: '13px', color: '#6ee7b7', lineHeight: 1.7 }}>{s}</li>
                            ))}
                        </ul>
                    </div>
                )}

                {/* Improvements */}
                {result.improvements && result.improvements.length > 0 && (
                    <div>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '6px', marginBottom: '8px' }}>
                            <TrendingUp size={14} color="#f59e0b" />
                            <div style={{ fontSize: '12px', color: '#f59e0b', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.05em' }}>
                                Areas to Improve
                            </div>
                        </div>
                        <ul style={{ margin: 0, paddingLeft: '20px' }}>
                            {result.improvements.map((s, i) => (
                                <li key={i} style={{ fontSize: '13px', color: '#fcd34d', lineHeight: 1.7 }}>{s}</li>
                            ))}
                        </ul>
                    </div>
                )}
            </div>
        </motion.div>
    )
}
