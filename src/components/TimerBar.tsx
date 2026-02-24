import { motion } from 'framer-motion'

interface TimerBarProps {
    timeLeft: number
    totalTime: number
    color: string
}

export default function TimerBar({ timeLeft, totalTime, color }: TimerBarProps) {
    const pct = totalTime > 0 ? (timeLeft / totalTime) * 100 : 0
    const isWarning = timeLeft <= Math.floor(totalTime * 0.25) // last 25%
    const barColor = isWarning ? '#ef4444' : color

    return (
        <div style={{ marginBottom: '12px' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '5px' }}>
                <span style={{ fontSize: '11px', color: '#475569', fontWeight: 600, textTransform: 'uppercase', letterSpacing: '0.05em' }}>
                    Time Remaining
                </span>
                <span style={{
                    fontSize: '13px',
                    fontFamily: 'Space Grotesk',
                    fontWeight: 700,
                    color: isWarning ? '#ef4444' : '#94a3b8',
                    transition: 'color 0.3s',
                }}>
                    {timeLeft}s
                </span>
            </div>
            <div style={{
                height: '6px',
                borderRadius: '3px',
                background: 'rgba(255,255,255,0.06)',
                overflow: 'hidden',
            }}>
                <motion.div
                    style={{
                        height: '100%',
                        borderRadius: '3px',
                        background: isWarning
                            ? 'linear-gradient(90deg, #ef4444, #f97316)'
                            : `linear-gradient(90deg, ${color}, ${color}cc)`,
                        transition: 'background 0.3s',
                        boxShadow: isWarning ? '0 0 8px rgba(239,68,68,0.5)' : 'none',
                    }}
                    initial={{ width: '100%' }}
                    animate={{ width: `${pct}%` }}
                    transition={{ duration: 0.5, ease: 'linear' }}
                />
            </div>
        </div>
    )
}
