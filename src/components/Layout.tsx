import { NavLink, useLocation } from 'react-router-dom'
import { motion } from 'framer-motion'
import {
    Home,
    Mic,
    PenSquare,
    History,
    Settings,
    Zap,
    ChevronRight,
} from 'lucide-react'
import { useApp } from '../context/AppContext'

const navItems = [
    { path: '/', icon: Home, label: 'Dashboard', tag: null },
    { path: '/speaking', icon: Mic, label: 'Speaking', tag: 'Parts 1-4' },
    { path: '/writing', icon: PenSquare, label: 'Writing', tag: 'Parts 5-8' },
    { path: '/history', icon: History, label: 'History', tag: null },
    { path: '/settings', icon: Settings, label: 'Settings', tag: null },
]

export default function Layout({ children }: { children: React.ReactNode }) {
    const { apiKey } = useApp()
    const location = useLocation()

    return (
        <div style={{ display: 'flex', minHeight: '100vh', background: '#080d1a' }}>
            {/* Sidebar */}
            <aside style={{
                width: '240px',
                minWidth: '240px',
                padding: '24px 16px',
                borderRight: '1px solid rgba(255,255,255,0.06)',
                display: 'flex',
                flexDirection: 'column',
                gap: '4px',
                background: 'rgba(255,255,255,0.02)',
                position: 'sticky',
                top: 0,
                height: '100vh',
                overflowY: 'auto',
            }}>
                {/* Logo */}
                <div style={{ marginBottom: '28px', padding: '0 8px' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '10px', marginBottom: '4px' }}>
                        <div style={{
                            width: '36px', height: '36px',
                            background: 'linear-gradient(135deg, #8b5cf6, #22d3ee)',
                            borderRadius: '10px',
                            display: 'flex', alignItems: 'center', justifyContent: 'center',
                        }}>
                            <Zap size={20} color="white" />
                        </div>
                        <div>
                            <div style={{ fontFamily: 'Space Grotesk', fontWeight: 700, fontSize: '16px', color: 'white' }}>
                                TOEIC AI
                            </div>
                            <div style={{ fontSize: '11px', color: '#64748b', fontWeight: 500 }}>Practice Platform</div>
                        </div>
                    </div>
                </div>

                {/* Nav */}
                <nav style={{ display: 'flex', flexDirection: 'column', gap: '2px', flex: 1 }}>
                    {navItems.map((item) => {
                        const Icon = item.icon
                        const isActive = location.pathname === item.path
                        return (
                            <NavLink key={item.path} to={item.path} className={`nav-item ${isActive ? 'active' : ''}`}>
                                <Icon size={18} />
                                <span style={{ flex: 1 }}>{item.label}</span>
                                {item.tag && (
                                    <span style={{
                                        fontSize: '10px',
                                        padding: '2px 6px',
                                        borderRadius: '4px',
                                        background: 'rgba(139,92,246,0.15)',
                                        color: '#a78bfa',
                                        fontWeight: 600,
                                    }}>
                                        {item.tag}
                                    </span>
                                )}
                            </NavLink>
                        )
                    })}
                </nav>

                {/* API Key status */}
                <div style={{
                    marginTop: 'auto',
                    padding: '12px',
                    borderRadius: '10px',
                    background: apiKey ? 'rgba(16,185,129,0.08)' : 'rgba(239,68,68,0.08)',
                    border: `1px solid ${apiKey ? 'rgba(16,185,129,0.2)' : 'rgba(239,68,68,0.2)'}`,
                }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                        <div style={{
                            width: '8px', height: '8px', borderRadius: '50%',
                            background: apiKey ? '#10b981' : '#ef4444',
                            boxShadow: apiKey ? '0 0 8px rgba(16,185,129,0.6)' : '0 0 8px rgba(239,68,68,0.6)',
                        }} />
                        <span style={{ fontSize: '12px', color: apiKey ? '#6ee7b7' : '#fca5a5', fontWeight: 500 }}>
                            {apiKey ? 'API Connected' : 'No API Key'}
                        </span>
                    </div>
                    {!apiKey && (
                        <NavLink to="/settings" style={{
                            display: 'flex', alignItems: 'center', gap: '4px',
                            fontSize: '11px', color: '#a78bfa', marginTop: '4px',
                            textDecoration: 'none',
                        }}>
                            Add key in Settings <ChevronRight size={12} />
                        </NavLink>
                    )}
                </div>
            </aside>

            {/* Main content */}
            <main style={{ flex: 1, overflowY: 'auto', minHeight: '100vh' }}>
                <motion.div
                    key={location.pathname}
                    initial={{ opacity: 0, y: 12 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.3, ease: 'easeOut' }}
                    style={{ minHeight: '100vh' }}
                >
                    {children}
                </motion.div>
            </main>
        </div>
    )
}
