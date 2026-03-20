'use client'

import { useState, useEffect } from 'react'
import { PlusCircle, Tag, Calendar as CalendarIcon, ArrowUpCircle, ArrowDownCircle } from 'lucide-react'

export default function AddExpenseForm({ onAdd }: { onAdd: () => void }) {
    const [categories, setCategories] = useState<any[]>([])
    const [loading, setLoading] = useState(false)
    const [formData, setFormData] = useState({
        amount: '',
        description: '',
        date: new Date().toISOString().split('T')[0],
        categoryId: '',
        type: 'EXPENSE'
    })

    useEffect(() => {
        fetch('/api/categories')
            .then(res => res.json())
            .then(data => {
                setCategories(data)
                if (data.length > 0) setFormData(prev => ({ ...prev, categoryId: data[0].id }))
            })
    }, [])

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault()
        setLoading(true)
        try {
            const res = await fetch('/api/expenses', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(formData)
            })
            if (res.ok) {
                setFormData({
                    amount: '',
                    description: '',
                    date: new Date().toISOString().split('T')[0],
                    categoryId: categories[0]?.id || '',
                    type: 'EXPENSE'
                })
                onAdd()
            }
        } catch (error) {
            console.error(error)
        } finally {
            setLoading(false)
        }
    }

    return (
        <div className="glass-card animate-fade-in" style={{ animationDelay: '0.4s' }}>
            <div className="flex items-center gap-3 mb-8">
                <div className="w-10 h-10 rounded-xl bg-primary/10 flex items-center justify-center text-primary">
                    <PlusCircle size={24} />
                </div>
                <h3 className="text-xl font-bold tracking-tight text-text-primary">Registrar Movimiento</h3>
            </div>

            <form onSubmit={handleSubmit} className="flex flex-col gap-6">
                {/* Improved Toggle Design */}
                <div className="flex p-1.5 bg-background border border-border rounded-2xl gap-2">
                    <button
                        type="button"
                        onClick={() => setFormData({ ...formData, type: 'EXPENSE' })}
                        className={`flex-1 flex items-center justify-center gap-3 py-3 rounded-xl text-xs font-black uppercase tracking-widest transition-all duration-300 ${formData.type === 'EXPENSE' ? 'bg-red-500 text-white shadow-lg shadow-red-500/30' : 'text-text-secondary hover:bg-surface-hover'}`}
                        style={{ border: 'none' }}
                    >
                        <ArrowDownCircle size={18} /> Gasto
                    </button>
                    <button
                        type="button"
                        onClick={() => setFormData({ ...formData, type: 'INCOME' })}
                        className={`flex-1 flex items-center justify-center gap-3 py-3 rounded-xl text-xs font-black uppercase tracking-widest transition-all duration-300 ${formData.type === 'INCOME' ? 'bg-green-600 text-white shadow-lg shadow-green-600/30' : 'text-text-secondary hover:bg-surface-hover'}`}
                        style={{ border: 'none' }}
                    >
                        <ArrowUpCircle size={18} /> Ingreso
                    </button>
                </div>

                <div>
                    <label className="stat-label mb-2 block ml-1">Monto</label>
                    <div className="relative">
                        <span className="absolute left-4 top-1/2 -translate-y-1/2 text-text-secondary font-bold">$</span>
                        <input
                            type="number"
                            step="0.01"
                            className="input pl-8"
                            style={{ paddingLeft: '2.5rem' }}
                            placeholder="0.00"
                            required
                            value={formData.amount}
                            onChange={e => setFormData({ ...formData, amount: e.target.value })}
                        />
                    </div>
                </div>

                <div>
                    <label className="stat-label mb-2 block ml-1">Descripción</label>
                    <div className="relative">
                        <PlusCircle className="absolute left-4 top-1/2 -translate-y-1/2 text-text-tertiary" size={18} />
                        <input
                            type="text"
                            className="input pl-12"
                            placeholder="¿Qué movimiento es?"
                            required
                            value={formData.description}
                            onChange={e => setFormData({ ...formData, description: e.target.value })}
                        />
                    </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    <div>
                        <label className="stat-label mb-2 block ml-1">Fecha</label>
                        <div className="relative">
                            <CalendarIcon className="absolute left-4 top-1/2 -translate-y-1/2 text-text-tertiary" size={18} />
                            <input
                                type="date"
                                className="input pl-12"
                                required
                                value={formData.date}
                                onChange={e => setFormData({ ...formData, date: e.target.value })}
                            />
                        </div>
                    </div>
                    <div>
                        <label className="stat-label mb-2 block ml-1">Categoría</label>
                        <div className="relative">
                            <Tag className="absolute left-4 top-1/2 -translate-y-1/2 text-text-tertiary" size={18} />
                            <select
                                className="input pl-12"
                                style={{ appearance: 'none' }}
                                value={formData.categoryId}
                                onChange={e => setFormData({ ...formData, categoryId: e.target.value })}
                                required
                            >
                                <option value="" disabled>Seleccionar...</option>
                                {categories.map(cat => (
                                    <option key={cat.id} value={cat.id}>{cat.name}</option>
                                ))}
                            </select>
                        </div>
                    </div>
                </div>

                <button type="submit" className={`btn w-full h-14 text-lg mt-4 text-white shadow-xl transition-all duration-300 ${formData.type === 'INCOME' ? 'bg-green-600 shadow-green-600/20 hover:bg-green-700' : 'btn-primary'}`} disabled={loading}>
                    {loading ? 'Procesando...' : `Guardar ${formData.type === 'INCOME' ? 'Ingreso' : 'Gasto'}`}
                </button>
            </form>
        </div>
    )
}
