'use client'

import { Calendar, LayoutList, Trash2, ArrowRight, ArrowUpCircle, ArrowDownCircle } from 'lucide-react'

interface ExpenseListProps {
    expenses: any[]
}

export default function ExpenseList({ expenses }: ExpenseListProps) {
    return (
        <div className="glass-card animate-fade-in" style={{ animationDelay: '0.5s', padding: '1.5rem 0' }}>
            <div className="px-6 flex items-center justify-between mb-8">
                <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-xl bg-primary/10 flex items-center justify-center text-primary">
                        <LayoutList size={22} />
                    </div>
                    <h3 className="text-xl font-bold tracking-tight text-text-primary">Movimientos Recientes</h3>
                </div>
                <div className="flex items-center gap-2 bg-surface p-1 rounded-lg border shadow-sm">
                    <span className="text-[10px] font-black text-text-secondary uppercase tracking-widest px-3 opacity-70">
                        {expenses.length} TOTAL
                    </span>
                </div>
            </div>

            {expenses.length === 0 ? (
                <div className="text-center py-24 px-6">
                    <div className="w-20 h-20 bg-surface rounded-full flex items-center justify-center mx-auto mb-6 border shadow-sm opacity-20">
                        <LayoutList size={40} />
                    </div>
                    <p className="text-lg font-bold text-text-primary mb-1">No hay movimientos aún</p>
                    <p className="text-sm text-text-secondary">Tus ingresos y gastos aparecerán en esta lista.</p>
                </div>
            ) : (
                <div className="table-container px-6">
                    <table className="custom-table">
                        <thead>
                            <tr>
                                <th className="pl-4">Descripción</th>
                                <th>Categoría</th>
                                <th>Fecha</th>
                                <th className="text-right pr-4">Monto</th>
                            </tr>
                        </thead>
                        <tbody>
                            {expenses.map((item, index) => (
                                <tr key={item.id} className="table-row" style={{ animationDelay: `${index * 0.05}s` }}>
                                    <td className="pl-4">
                                        <div className="flex items-center gap-3">
                                            <div className={`w-8 h-8 rounded-lg flex items-center justify-center ${item.type === 'INCOME' ? 'bg-green-50 text-green-600' : 'bg-red-50 text-red-500'}`}>
                                                {item.type === 'INCOME' ? <ArrowUpCircle size={16} /> : <ArrowDownCircle size={16} />}
                                            </div>
                                            <div className="flex flex-col">
                                                <span className="font-bold text-text-primary">{item.description}</span>
                                                <span className="text-[10px] uppercase font-black tracking-widest text-text-tertiary mt-0.5">ID: {item.id.slice(-4)}</span>
                                            </div>
                                        </div>
                                    </td>
                                    <td>
                                        <span className="category-tag">
                                            {item.category.name}
                                        </span>
                                    </td>
                                    <td>
                                        <div className="flex items-center gap-2 text-text-secondary font-medium text-xs">
                                            <Calendar size={14} className="opacity-50" />
                                            {new Date(item.date).toLocaleDateString(undefined, { day: 'numeric', month: 'short' })}
                                        </div>
                                    </td>
                                    <td className="text-right pr-4">
                                        <div className={`amount-text flex items-center justify-end gap-1 ${item.type === 'INCOME' ? 'text-green-600' : 'text-red-500'}`}>
                                            <span className="opacity-60 text-sm">{item.type === 'INCOME' ? '+$' : '-$'}</span>
                                            {item.amount.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                                        </div>
                                    </td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>
            )}

            <div className="mt-8 px-6 pt-6 border-t flex justify-center">
                <button className="text-sm font-black text-primary hover:gap-3 transition-all flex items-center gap-2 uppercase tracking-widest">
                    Ver todo el historial <ArrowRight size={16} />
                </button>
            </div>
        </div>
    )
}
