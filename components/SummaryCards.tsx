'use client'

import { ArrowUpCircle, ArrowDownCircle, Wallet } from 'lucide-react'

interface SummaryProps {
    income: number
    expenses: number
    net: number
}

export default function SummaryCards({ income, expenses, net }: SummaryProps) {
    return (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
            <div className="glass-card animate-fade-in" style={{ animationDelay: '0.1s' }}>
                <div className="flex items-center gap-4 mb-4">
                    <div className="w-12 h-12 rounded-2xl bg-green-50 flex items-center justify-center text-green-600 shadow-sm border border-green-100">
                        <ArrowUpCircle size={24} />
                    </div>
                    <div>
                        <p className="stat-label mb-0.5" style={{ color: '#64748b' }}>Total Ingresos</p>
                        <h4 className="stat-value" style={{ color: '#16a34a' }}>+${income.toLocaleString()}</h4>
                    </div>
                </div>
                <div className="w-full bg-green-50 h-1.5 rounded-full overflow-hidden">
                    <div className="bg-green-500 h-full" style={{ width: '100%' }}></div>
                </div>
            </div>

            <div className="glass-card animate-fade-in" style={{ animationDelay: '0.2s' }}>
                <div className="flex items-center gap-4 mb-4">
                    <div className="w-12 h-12 rounded-2xl bg-red-50 flex items-center justify-center text-red-500 shadow-sm border border-red-100">
                        <ArrowDownCircle size={24} />
                    </div>
                    <div>
                        <p className="stat-label mb-0.5" style={{ color: '#64748b' }}>Total Gastos</p>
                        <h4 className="stat-value" style={{ color: '#ef4444' }}>-${expenses.toLocaleString()}</h4>
                    </div>
                </div>
                <div className="w-full bg-red-50 h-1.5 rounded-full overflow-hidden">
                    <div className="bg-red-500 h-full" style={{ width: `${Math.min((expenses / (income || 1)) * 100, 100)}%` }}></div>
                </div>
            </div>

            <div className="glass-card animate-fade-in bg-primary relative overflow-hidden" style={{ animationDelay: '0.3s', border: 'none' }}>
                <div className="absolute -right-6 -top-6 w-24 h-24 bg-white/10 rounded-full blur-2xl"></div>
                <div className="flex items-center gap-4 mb-4 relative z-10">
                    <div className="w-12 h-12 rounded-2xl bg-white/10 flex items-center justify-center text-white border border-white/20">
                        <Wallet size={24} />
                    </div>
                    <div>
                        <p className="stat-label mb-0.5" style={{ color: 'rgba(255,255,255,0.7)' }}>Ingreso Neto</p>
                        <h4 className="stat-value text-white">${net.toLocaleString()}</h4>
                    </div>
                </div>
                <div className="w-full bg-white/10 h-1.5 rounded-full overflow-hidden relative z-10">
                    <div className="bg-white h-full" style={{ width: '100%' }}></div>
                </div>
            </div>
        </div>
    )
}
