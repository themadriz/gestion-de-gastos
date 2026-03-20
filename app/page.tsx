'use client'

import { useState, useEffect, useCallback } from 'react'
import { Wallet, LogOut, User as UserIcon, Target, TrendingUp, TrendingDown, PiggyBank, CreditCard, BarChart3, PlusCircle, ArrowUpCircle, ArrowDownCircle, Tag, Calendar as CalendarIcon, ChevronLeft, ChevronRight, Settings, RefreshCw, DollarSign, Lock } from 'lucide-react'
import { PieChart, Pie, Cell, ResponsiveContainer, BarChart, Bar, XAxis, YAxis, Tooltip, CartesianGrid } from 'recharts'
import db, { Category, Expense, Budget } from '@/lib/db'

const MONTH_NAMES = ['Enero', 'Febrero', 'Marzo', 'Abril', 'Mayo', 'Junio', 'Julio', 'Agosto', 'Septiembre', 'Octubre', 'Noviembre', 'Diciembre']

const GROUP_LABELS: Record<string, string> = {
  NEEDS: 'Necesidades',
  WANTS: 'Deseos',
  SAVINGS: 'Ahorro',
  DEBT: 'Deudas',
  INVESTMENTS: 'Inversiones'
}

const GROUP_COLORS: Record<string, string> = {
  NEEDS: '#2563eb',
  WANTS: '#f59e0b',
  SAVINGS: '#10b981',
  DEBT: '#ef4444',
  INVESTMENTS: '#8b5cf6'
}

const GROUP_ICONS: Record<string, any> = {
  NEEDS: Wallet,
  WANTS: TrendingUp,
  SAVINGS: PiggyBank,
  DEBT: CreditCard,
  INVESTMENTS: BarChart3
}

interface CategoryData {
  id: string
  name: string
  group: string
  budgeted: number
  actual: number
}

export default function Home() {
  const [isLocked, setIsLocked] = useState(true)
  const [pinInput, setPinInput] = useState('')
  const [registeredPin, setRegisteredPin] = useState<string | null>(null)
  const [authError, setAuthError] = useState('')

  const [currentMonth, setCurrentMonth] = useState(new Date().getMonth() + 1)
  const [currentYear, setCurrentYear] = useState(new Date().getFullYear())
  const [financialGoal, setFinancialGoal] = useState(0)
  const [editingGoal, setEditingGoal] = useState(false)
  const [goalInput, setGoalInput] = useState('')

  const [categories, setCategories] = useState<Category[]>([])
  const [expenses, setExpenses] = useState<Expense[]>([])
  const [budgets, setBudgets] = useState<Budget[]>([])
  const [totalIncome, setTotalIncome] = useState(0)

  // Form state
  const [showForm, setShowForm] = useState(false)
  const [formType, setFormType] = useState<'EXPENSE' | 'INCOME'>('EXPENSE')
  const [formData, setFormData] = useState({ amount: '', description: '', date: new Date().toISOString().split('T')[0], categoryId: '' })

  // Currency conversion
  const [inputCurrency, setInputCurrency] = useState<'USD' | 'VES'>('VES')
  const [exchangeRate, setExchangeRate] = useState<number>(0)
  const [rateLoading, setRateLoading] = useState(false)
  const [isManualRate, setIsManualRate] = useState(false)
  const [editingRate, setEditingRate] = useState(false)
  const [rateInput, setRateInput] = useState('')

  // Budget & Category forms
  const [editingBudget, setEditingBudget] = useState<string | null>(null)
  const [budgetInput, setBudgetInput] = useState('')
  const [showCategoryForm, setShowCategoryForm] = useState(false)
  const [newCatName, setNewCatName] = useState('')
  const [newCatGroup, setNewCatGroup] = useState('NEEDS')

  // Load Initial Settings & PIN
  useEffect(() => {
    const initSetting = async () => {
      const pinSetting = await db.settings.get('pin')
      if (pinSetting) {
        setRegisteredPin(pinSetting.value)
      } else {
        setIsLocked(false)
      }

      const manualSetting = await db.settings.get('isManualRate')
      if (manualSetting?.value === 'true') {
        setIsManualRate(true)
      }

      const lastRateSetting = await db.settings.get('lastRate')
      if (lastRateSetting) {
        setExchangeRate(parseFloat(lastRateSetting.value))
      }

      // Initialize default categories if first run
      const catsCount = await db.categories.count()
      if (catsCount === 0) {
        await db.categories.bulkAdd([
          { id: crypto.randomUUID(), name: 'Alimentos', group: 'NEEDS' },
          { id: crypto.randomUUID(), name: 'Transporte', group: 'NEEDS' },
          { id: crypto.randomUUID(), name: 'Servicios', group: 'NEEDS' },
          { id: crypto.randomUUID(), name: 'Salidas', group: 'WANTS' },
          { id: crypto.randomUUID(), name: 'Fondo de Emergencia', group: 'SAVINGS' },
        ])
      }
    }
    initSetting()
  }, [])

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!registeredPin) {
      // Create PIN
      if (pinInput.length < 4) {
        setAuthError('El PIN debe tener al menos 4 dígitos')
        return
      }
      await db.settings.put({ id: 'pin', value: pinInput })
      setRegisteredPin(pinInput)
      setIsLocked(false)
      setPinInput('')
    } else {
      // Verify PIN
      if (pinInput === registeredPin) {
        setIsLocked(false)
        setPinInput('')
        setAuthError('')
      } else {
        setAuthError('PIN incorrecto')
      }
    }
  }

  // Fetch exchange rate (Offline aware)
  const fetchExchangeRate = useCallback(async (force = false) => {
    // If manual rate is active and not forced, don't auto-fetch
    if (isManualRate && !force) return

    setRateLoading(true)
    try {
      if (navigator.onLine) {
        // Primary: DolarApi (Localized for Venezuela)
        // Fallback: ExchangeRate-API (Global)
        try {
          const res = await fetch('https://ve.dolarapi.com/v1/dolares/oficial')
          const data = await res.json()
          if (data.promedio) {
            setExchangeRate(data.promedio)
            await db.settings.put({ id: 'lastRate', value: data.promedio.toString() })
            return
          }
        } catch (e) { /* fallback */ }

        const res = await fetch('https://open.er-api.com/v6/latest/USD')
        const data = await res.json()
        if (data.rates?.VES) {
          setExchangeRate(data.rates.VES)
          await db.settings.put({ id: 'lastRate', value: data.rates.VES.toString() })
        }
      } else {
        const lastRate = await db.settings.get('lastRate')
        if (lastRate) setExchangeRate(parseFloat(lastRate.value))
      }
    } catch (err) {
      const lastRate = await db.settings.get('lastRate')
      if (lastRate) setExchangeRate(parseFloat(lastRate.value))
    } finally {
      setRateLoading(false)
    }
  }, [isManualRate])

  const handleManualRate = async (newRate: string) => {
    const val = parseFloat(newRate)
    if (val > 0) {
      setExchangeRate(val)
      setIsManualRate(true)
      await db.settings.put({ id: 'lastRate', value: val.toString() })
      await db.settings.put({ id: 'isManualRate', value: 'true' })
    }
    setEditingRate(false)
  }

  const resetToAutoRate = async () => {
    setIsManualRate(false)
    await db.settings.put({ id: 'isManualRate', value: 'false' })
    fetchExchangeRate(true)
  }

  useEffect(() => {
    fetchExchangeRate()

    // Auto-update rate when app comes to foreground
    const handleVisibilityChange = () => {
      if (document.visibilityState === 'visible') {
        fetchExchangeRate()
      }
    }

    document.addEventListener('visibilitychange', handleVisibilityChange)

    // Fallback: also update every 1 hour if left open
    const interval = setInterval(() => fetchExchangeRate(), 1000 * 60 * 60)

    return () => {
      document.removeEventListener('visibilitychange', handleVisibilityChange)
      clearInterval(interval)
    }
  }, [fetchExchangeRate])

  const amountNum = parseFloat(formData.amount) || 0
  const convertedUSD = inputCurrency === 'VES' && exchangeRate > 0 ? amountNum / exchangeRate : amountNum
  const convertedVES = inputCurrency === 'USD' && exchangeRate > 0 ? amountNum * exchangeRate : amountNum

  const fetchData = useCallback(async () => {
    if (isLocked) return

    const cats = await db.categories.toArray()
    const exps = await db.expenses.reverse().sortBy('date') // simple sort
    const allBudgets = await db.budgets.toArray()
    const filteredBudgets = allBudgets.filter(b => b.month === currentMonth && b.year === currentYear)

    const goalSetting = await db.settings.get('financialGoal')

    setCategories(cats)
    setExpenses(exps)
    setBudgets(filteredBudgets)
    setFinancialGoal(goalSetting ? parseFloat(goalSetting.value) : 0)

    let income = 0
    exps.forEach(e => {
      const d = new Date(e.date)
      if (e.type === 'INCOME' && d.getMonth() + 1 === currentMonth && d.getFullYear() === currentYear) {
        income += e.amount
      }
    })
    setTotalIncome(income)

    if (cats.length > 0 && !formData.categoryId) {
      setFormData(prev => ({ ...prev, categoryId: cats[0].id }))
    }
  }, [isLocked, currentMonth, currentYear])

  useEffect(() => {
    fetchData()
  }, [fetchData])

  const getCategoryData = (): CategoryData[] => {
    return categories.map(cat => {
      const budget = budgets.find(b => b.categoryId === cat.id)
      const actual = expenses
        .filter(e => {
          const d = new Date(e.date)
          return e.categoryId === cat.id && e.type === 'EXPENSE' && d.getMonth() + 1 === currentMonth && d.getFullYear() === currentYear
        })
        .reduce((sum, e) => sum + e.amount, 0)

      return {
        id: cat.id,
        name: cat.name,
        group: cat.group,
        budgeted: budget?.amount || 0,
        actual
      }
    })
  }

  const categoryData = getCategoryData()
  const groups = ['NEEDS', 'WANTS', 'SAVINGS', 'DEBT', 'INVESTMENTS']

  const totalBudgeted = categoryData.reduce((s, c) => s + c.budgeted, 0)
  const totalActual = categoryData.reduce((s, c) => s + c.actual, 0)
  const pendingToAssign = totalIncome - totalBudgeted
  const availableToSpend = totalBudgeted - totalActual

  const handleSaveBudget = async (categoryId: string) => {
    const existing = await db.budgets.where({ categoryId }).filter(b => b.month === currentMonth && b.year === currentYear).first()
    if (existing) {
      await db.budgets.update(existing.id, { amount: parseFloat(budgetInput) })
    } else {
      await db.budgets.add({
        id: crypto.randomUUID(),
        categoryId,
        amount: parseFloat(budgetInput),
        month: currentMonth,
        year: currentYear,
        userId: 'local-user'
      })
    }
    setEditingBudget(null)
    setBudgetInput('')
    fetchData()
  }

  const handleSaveGoal = async () => {
    await db.settings.put({ id: 'financialGoal', value: goalInput })
    setEditingGoal(false)
    fetchData()
  }

  const handleSubmitMovement = async (e: React.FormEvent) => {
    e.preventDefault()

    const isVes = inputCurrency === 'VES'
    const newExpense: Expense = {
      id: crypto.randomUUID(),
      amount: isVes ? convertedUSD : amountNum,
      amountLocal: isVes ? amountNum : convertedVES,
      exchangeRate: exchangeRate,
      currency: inputCurrency,
      description: formData.description,
      date: formData.date,
      categoryId: formData.categoryId,
      type: formType,
      userId: 'local-user'
    }

    await db.expenses.add(newExpense)

    setFormData({ amount: '', description: '', date: new Date().toISOString().split('T')[0], categoryId: categories[0]?.id || '' })
    setShowForm(false)
    fetchData()
  }

  const handleAddCategory = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!newCatName.trim()) return
    await db.categories.add({
      id: crypto.randomUUID(),
      name: newCatName,
      group: newCatGroup
    })
    setNewCatName('')
    setShowCategoryForm(false)
    fetchData()
  }

  const prevMonth = () => {
    if (currentMonth === 1) { setCurrentMonth(12); setCurrentYear(currentYear - 1) }
    else setCurrentMonth(currentMonth - 1)
  }

  const nextMonth = () => {
    if (currentMonth === 12) { setCurrentMonth(1); setCurrentYear(currentYear + 1) }
    else setCurrentMonth(currentMonth + 1)
  }

  const pieData = groups.map(g => ({
    name: GROUP_LABELS[g],
    value: categoryData.filter(c => c.group === g).reduce((s, c) => s + c.actual, 0),
    color: GROUP_COLORS[g]
  })).filter(d => d.value > 0)

  const budgetPieData = groups.map(g => ({
    name: GROUP_LABELS[g],
    value: categoryData.filter(c => c.group === g).reduce((s, c) => s + c.budgeted, 0),
    color: GROUP_COLORS[g]
  })).filter(d => d.value > 0)

  const barData = groups.map(g => ({
    name: GROUP_LABELS[g].substring(0, 4) + '.',
    Estimado: categoryData.filter(c => c.group === g).reduce((s, c) => s + c.budgeted, 0),
    Real: categoryData.filter(c => c.group === g).reduce((s, c) => s + c.actual, 0),
  }))

  if (isLocked) {
    return (
      <div className="auth-layout" style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', minHeight: '100vh', background: '#faf9f6' }}>
        <div style={{ background: '#fff', padding: 40, borderRadius: 24, boxShadow: '0 20px 40px rgba(0,0,0,0.05)', textAlign: 'center', maxWidth: 400, width: '100%' }} className="animate-fade-in">
          <div style={{ width: 80, height: 80, background: '#2563eb15', color: '#2563eb', borderRadius: 24, display: 'flex', alignItems: 'center', justifyContent: 'center', margin: '0 auto 24px' }}>
            <Wallet size={40} />
          </div>
          <h2 style={{ fontSize: 24, fontWeight: 900, marginBottom: 8, fontFamily: "'Outfit', sans-serif" }}>XPENSE MÓVIL</h2>
          <p style={{ color: '#666', marginBottom: 32, fontSize: 14 }}>
            {registeredPin ? 'Ingresa tu PIN de seguridad para acceder' : 'Configura un PIN de seguridad local'}
          </p>

          <form onSubmit={handleLogin} style={{ display: 'flex', flexDirection: 'column', alignItems: 'center' }}>
            <div style={{ position: 'relative', width: '100%', marginBottom: 20 }}>
              <Lock className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400" size={20} />
              <input
                type="password"
                maxLength={6}
                inputMode="numeric"
                pattern="[0-9]*"
                placeholder="****"
                autoFocus
                value={pinInput}
                onChange={e => setPinInput(e.target.value)}
                style={{ width: '100%', padding: '16px 16px 16px 48px', borderRadius: 12, border: '2px solid #e8e4dc', fontSize: 24, letterSpacing: '0.5em', textAlign: 'center', fontFamily: "'Outfit', sans-serif" }}
              />
            </div>
            {authError && <p style={{ color: '#ef4444', fontSize: 13, marginBottom: 16, fontWeight: 600 }}>{authError}</p>}
            <button type="submit" style={{ width: '100%', padding: '16px', background: '#2563eb', color: '#fff', border: 'none', borderRadius: 12, fontSize: 16, fontWeight: 800, cursor: 'pointer', boxShadow: '0 8px 16px rgba(37,99,235,0.2)' }}>
              {registeredPin ? 'Desbloquear' : 'Guardar PIN'}
            </button>
          </form>
        </div>
      </div>
    )
  }

  return (
    <div style={{ background: '#faf9f6', minHeight: '100vh', fontFamily: "'Inter', sans-serif" }}>
      <header style={{ background: '#fff', borderBottom: '2px solid #e8e4dc', padding: '1rem 2rem' }}>
        <div style={{ maxWidth: 1400, margin: '0 auto', display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '1rem' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 16 }}>
            <div style={{ width: 48, height: 48, background: '#2c2c2c', borderRadius: 12, display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#fff' }}>
              <Wallet size={28} />
            </div>
            <div>
              <h1 style={{ fontSize: 28, fontWeight: 900, letterSpacing: '-0.04em', color: '#1a1a1a', fontFamily: "'Outfit', sans-serif" }}>CONTROL FINANCIERO</h1>
              <p style={{ fontSize: 11, fontWeight: 800, letterSpacing: '0.15em', color: '#999', textTransform: 'uppercase' }}>App Móvil Offline</p>
            </div>
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
            <div style={{ background: '#f0fdf4', padding: '8px 20px', borderRadius: 99, fontSize: 13, fontWeight: 700, color: '#166534', display: 'flex', alignItems: 'center', gap: 6 }}>
              <div style={{ width: 8, height: 8, background: navigator.onLine ? '#22c55e' : '#f59e0b', borderRadius: '50%' }}></div>
              Local DB
            </div>
            <button onClick={() => setShowForm(!showForm)} style={{ width: 44, height: 44, borderRadius: 12, background: '#2563eb', color: '#fff', border: 'none', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center' }} title="Registrar movimiento">
              <PlusCircle size={22} />
            </button>
            <button onClick={() => setShowCategoryForm(!showCategoryForm)} style={{ width: 44, height: 44, borderRadius: 12, background: '#f5f3ef', color: '#555', border: '1px solid #e8e4dc', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center' }} title="Gestionar categorías">
              <Settings size={22} />
            </button>
            <button onClick={() => setIsLocked(true)} style={{ width: 44, height: 44, borderRadius: 12, background: '#fef2f2', color: '#ef4444', border: '1px solid #fee2e2', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center' }} title="Bloquear App">
              <Lock size={22} />
            </button>
          </div>
        </div>
      </header>

      {/* Forms overlay */}
      {showForm && (
        <div style={{ maxWidth: 1400, margin: '0 auto', padding: '1.5rem 2rem 0' }}>
          <div style={{ background: '#fff', borderRadius: 16, padding: 24, border: '1px solid #e8e4dc', boxShadow: '0 4px 12px rgba(0,0,0,0.05)' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
              <h3 style={{ fontWeight: 800, fontSize: 16, fontFamily: "'Outfit', sans-serif" }}>Registrar Movimiento</h3>
              {/* Exchange rate badge */}
              <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                {editingRate ? (
                  <div style={{ display: 'flex', gap: 4, alignItems: 'center', background: '#fffbeb', padding: '4px 8px', borderRadius: 99, border: '1px solid #fef08a' }}>
                    <input
                      type="number"
                      step="0.01"
                      autoFocus
                      value={rateInput}
                      onChange={e => setRateInput(e.target.value)}
                      onKeyDown={e => e.key === 'Enter' && handleManualRate(rateInput)}
                      style={{ width: 80, fontSize: 12, border: 'none', background: 'transparent', fontWeight: 800, textAlign: 'center' }}
                    />
                    <button onClick={() => handleManualRate(rateInput)} style={{ background: 'none', border: 'none', color: '#92400e', cursor: 'pointer', fontWeight: 900 }}>OK</button>
                  </div>
                ) : (
                  <div
                    onClick={() => { setEditingRate(true); setRateInput(exchangeRate.toString()) }}
                    style={{ background: isManualRate ? '#eff6ff' : '#fffbeb', padding: '6px 14px', borderRadius: 99, border: isManualRate ? '1px solid #dbeafe' : '1px solid #fef08a', fontSize: 11, fontWeight: 800, color: isManualRate ? '#1e40af' : '#92400e', display: 'flex', alignItems: 'center', gap: 6, cursor: 'pointer' }}
                  >
                    <DollarSign size={13} />
                    {isManualRate ? 'Tasa Manual:' : 'Tasa BCV:'} {exchangeRate > 0 ? `${exchangeRate.toFixed(2)} Bs/$` : '...'}
                    {isManualRate && <span onClick={(e) => { e.stopPropagation(); resetToAutoRate() }} style={{ marginLeft: 4, color: '#ef4444', fontSize: 16 }}>×</span>}
                  </div>
                )}
                {!isManualRate && (
                  <button type="button" onClick={() => fetchExchangeRate(true)} disabled={rateLoading} style={{ width: 32, height: 32, borderRadius: 8, border: '1px solid #e8e4dc', background: '#fff', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#999' }} title="Actualizar tasa">
                    <RefreshCw size={14} className={rateLoading ? 'animate-spin' : ''} />
                  </button>
                )}
              </div>
            </div>
            <form onSubmit={handleSubmitMovement} style={{ display: 'flex', flexWrap: 'wrap', gap: 12, alignItems: 'flex-end' }}>
              <div style={{ display: 'flex', gap: 4, background: '#f5f3ef', borderRadius: 8, padding: 3 }}>
                <button type="button" onClick={() => setFormType('EXPENSE')} style={{ padding: '8px 16px', borderRadius: 6, border: 'none', fontSize: 12, fontWeight: 800, cursor: 'pointer', background: formType === 'EXPENSE' ? '#ef4444' : 'transparent', color: formType === 'EXPENSE' ? '#fff' : '#666', textTransform: 'uppercase', letterSpacing: '0.05em' }}>Gasto</button>
                <button type="button" onClick={() => setFormType('INCOME')} style={{ padding: '8px 16px', borderRadius: 6, border: 'none', fontSize: 12, fontWeight: 800, cursor: 'pointer', background: formType === 'INCOME' ? '#10b981' : 'transparent', color: formType === 'INCOME' ? '#fff' : '#666', textTransform: 'uppercase', letterSpacing: '0.05em' }}>Ingreso</button>
              </div>
              {/* Currency toggle */}
              <div style={{ display: 'flex', gap: 4, background: '#f5f3ef', borderRadius: 8, padding: 3 }}>
                <button type="button" onClick={() => setInputCurrency('VES')} style={{ padding: '8px 14px', borderRadius: 6, border: 'none', fontSize: 12, fontWeight: 800, cursor: 'pointer', background: inputCurrency === 'VES' ? '#2c2c2c' : 'transparent', color: inputCurrency === 'VES' ? '#fff' : '#666' }}>Bs</button>
                <button type="button" onClick={() => setInputCurrency('USD')} style={{ padding: '8px 14px', borderRadius: 6, border: 'none', fontSize: 12, fontWeight: 800, cursor: 'pointer', background: inputCurrency === 'USD' ? '#2c2c2c' : 'transparent', color: inputCurrency === 'USD' ? '#fff' : '#666' }}>USD</button>
              </div>
              <div style={{ position: 'relative' }}>
                <input type="number" step="0.01" placeholder={inputCurrency === 'VES' ? 'Monto en Bs' : 'Monto en USD'} required value={formData.amount} onChange={e => setFormData({ ...formData, amount: e.target.value })} style={{ padding: '10px 14px', borderRadius: 8, border: '2px solid #e8e4dc', fontSize: 14, width: 160, fontFamily: 'inherit', background: '#faf9f6' }} />
              </div>
              {/* Conversion preview */}
              {amountNum > 0 && exchangeRate > 0 && (
                <div style={{ background: '#f0fdf4', padding: '8px 14px', borderRadius: 8, border: '1px solid #dcfce7', fontSize: 12, fontWeight: 700, color: '#166534', whiteSpace: 'nowrap' }}>
                  {inputCurrency === 'VES'
                    ? `= $${convertedUSD.toFixed(2)} USD`
                    : `= ${convertedVES.toFixed(2)} Bs`
                  }
                </div>
              )}
              <input type="text" placeholder="Descripción" required value={formData.description} onChange={e => setFormData({ ...formData, description: e.target.value })} style={{ padding: '10px 14px', borderRadius: 8, border: '2px solid #e8e4dc', fontSize: 14, flex: 1, minWidth: 140, fontFamily: 'inherit', background: '#faf9f6' }} />
              <input type="date" required value={formData.date} onChange={e => setFormData({ ...formData, date: e.target.value })} style={{ padding: '10px 14px', borderRadius: 8, border: '2px solid #e8e4dc', fontSize: 14, fontFamily: 'inherit', background: '#faf9f6' }} />
              <select value={formData.categoryId} onChange={e => setFormData({ ...formData, categoryId: e.target.value })} required style={{ padding: '10px 14px', borderRadius: 8, border: '2px solid #e8e4dc', fontSize: 14, fontFamily: 'inherit', background: '#faf9f6' }}>
                <option value="" disabled>Categoría...</option>
                {categories.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
              </select>
              <button type="submit" style={{ padding: '10px 24px', borderRadius: 8, border: 'none', background: formType === 'INCOME' ? '#10b981' : '#2563eb', color: '#fff', fontWeight: 800, fontSize: 14, cursor: 'pointer' }}>Guardar</button>
            </form>
          </div>
        </div>
      )}

      {/* Category Form overlay */}
      {showCategoryForm && (
        <div style={{ maxWidth: 1400, margin: '0 auto', padding: '1.5rem 2rem 0' }}>
          <div style={{ background: '#fff', borderRadius: 16, padding: 24, border: '1px solid #e8e4dc', boxShadow: '0 4px 12px rgba(0,0,0,0.05)' }}>
            <h3 style={{ fontWeight: 800, fontSize: 16, marginBottom: 16, fontFamily: "'Outfit', sans-serif" }}>Agregar Nueva Categoría</h3>
            <form onSubmit={handleAddCategory} style={{ display: 'flex', flexWrap: 'wrap', gap: 12, alignItems: 'flex-end' }}>
              <input type="text" placeholder="Nombre de la categoría" required value={newCatName} onChange={e => setNewCatName(e.target.value)} style={{ padding: '10px 14px', borderRadius: 8, border: '2px solid #e8e4dc', fontSize: 14, flex: 1, minWidth: 200, fontFamily: 'inherit', background: '#faf9f6' }} />
              <select value={newCatGroup} onChange={e => setNewCatGroup(e.target.value)} style={{ padding: '10px 14px', borderRadius: 8, border: '2px solid #e8e4dc', fontSize: 14, fontFamily: 'inherit', background: '#faf9f6' }}>
                {groups.map(g => <option key={g} value={g}>{GROUP_LABELS[g]}</option>)}
              </select>
              <button type="submit" style={{ padding: '10px 24px', borderRadius: 8, border: 'none', background: '#2c2c2c', color: '#fff', fontWeight: 800, fontSize: 14, cursor: 'pointer' }}>Crear Categoría</button>
            </form>
          </div>
        </div>
      )}

      <main className="w-full mx-auto px-4 py-8 md:px-8 max-w-7xl">
        {/* Month Navigation + Meta */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-8">
          {/* Month selector */}
          <div style={{ background: '#fff', borderRadius: 16, padding: '28px 32px', border: '1px solid #e8e4dc' }}>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 20 }}>
              <button onClick={prevMonth} style={{ width: 36, height: 36, borderRadius: 8, border: '1px solid #e8e4dc', background: '#fff', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center' }}><ChevronLeft size={18} /></button>
              <h2 style={{ fontSize: 32, fontWeight: 900, letterSpacing: '-0.04em', fontFamily: "'Outfit', sans-serif", textTransform: 'uppercase' }}>{MONTH_NAMES[currentMonth - 1]}</h2>
              <button onClick={nextMonth} style={{ width: 36, height: 36, borderRadius: 8, border: '1px solid #e8e4dc', background: '#fff', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center' }}><ChevronRight size={18} /></button>
            </div>
            <p style={{ fontSize: 12, fontWeight: 700, color: '#999', textTransform: 'uppercase', letterSpacing: '0.1em' }}>Año {currentYear}</p>
          </div>

          {/* Financial Goal + Balance */}
          <div style={{ background: '#fff', borderRadius: 16, padding: '28px 32px', border: '1px solid #e8e4dc' }}>
            <p style={{ fontSize: 11, fontWeight: 800, color: '#999', textTransform: 'uppercase', letterSpacing: '0.15em', marginBottom: 8 }}>Meta Financiera</p>
            {editingGoal ? (
              <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
                <span style={{ fontSize: 28, fontWeight: 900, fontFamily: "'Outfit', sans-serif" }}>$</span>
                <input type="number" value={goalInput} onChange={e => setGoalInput(e.target.value)} autoFocus style={{ fontSize: 28, fontWeight: 900, border: '2px solid #2563eb', borderRadius: 8, padding: '4px 12px', width: 180, fontFamily: "'Outfit', sans-serif", background: '#faf9f6' }} />
                <button onClick={handleSaveGoal} style={{ padding: '8px 16px', borderRadius: 8, border: 'none', background: '#2563eb', color: '#fff', fontWeight: 800, cursor: 'pointer' }}>OK</button>
              </div>
            ) : (
              <div onClick={() => { setEditingGoal(true); setGoalInput(String(financialGoal)) }} style={{ cursor: 'pointer', display: 'flex', alignItems: 'baseline', gap: 4 }}>
                <span style={{ fontSize: 36, fontWeight: 900, fontFamily: "'Outfit', sans-serif", color: '#1a1a1a' }}>${financialGoal.toLocaleString()}</span>
                <span style={{ fontSize: 12, color: '#999', fontWeight: 600 }}>(clic para editar)</span>
              </div>
            )}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 mt-5">
              <div style={{ background: '#f0fdf4', padding: '12px 16px', borderRadius: 10, border: '1px solid #dcfce7' }}>
                <p style={{ fontSize: 10, fontWeight: 800, color: '#16a34a', textTransform: 'uppercase', letterSpacing: '0.1em' }}>Ingresos</p>
                <p style={{ fontSize: 20, fontWeight: 900, color: '#16a34a', fontFamily: "'Outfit', sans-serif" }}>${totalIncome.toLocaleString()}</p>
              </div>
              <div style={{ background: '#fefce8', padding: '12px 16px', borderRadius: 10, border: '1px solid #fef08a' }}>
                <p style={{ fontSize: 10, fontWeight: 800, color: '#ca8a04', textTransform: 'uppercase', letterSpacing: '0.1em' }}>Por Asignar</p>
                <p style={{ fontSize: 20, fontWeight: 900, color: '#ca8a04', fontFamily: "'Outfit', sans-serif" }}>${pendingToAssign.toLocaleString()}</p>
              </div>
              <div style={{ background: pendingToAssign >= 0 ? '#eff6ff' : '#fef2f2', padding: '12px 16px', borderRadius: 10, border: pendingToAssign >= 0 ? '1px solid #dbeafe' : '1px solid #fecaca' }}>
                <p style={{ fontSize: 10, fontWeight: 800, color: availableToSpend >= 0 ? '#2563eb' : '#dc2626', textTransform: 'uppercase', letterSpacing: '0.1em' }}>Disponible</p>
                <p style={{ fontSize: 20, fontWeight: 900, color: availableToSpend >= 0 ? '#2563eb' : '#dc2626', fontFamily: "'Outfit', sans-serif" }}>${availableToSpend.toLocaleString()}</p>
              </div>
            </div>
          </div>
        </div>

        {/* Budget Tables */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-8">
          {groups.map(group => {
            const groupCats = categoryData.filter(c => c.group === group)
            if (groupCats.length === 0) return null
            const Icon = GROUP_ICONS[group]
            const groupBudgeted = groupCats.reduce((s, c) => s + c.budgeted, 0)
            const groupActual = groupCats.reduce((s, c) => s + c.actual, 0)

            return (
              <div key={group} style={{ background: '#fff', borderRadius: 16, padding: '24px', border: '1px solid #e8e4dc', overflow: 'hidden' }}>
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 16 }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                    <div style={{ width: 36, height: 36, borderRadius: 8, background: GROUP_COLORS[group] + '18', display: 'flex', alignItems: 'center', justifyContent: 'center', color: GROUP_COLORS[group] }}>
                      <Icon size={18} />
                    </div>
                    <h3 style={{ fontWeight: 800, fontSize: 16, fontFamily: "'Outfit', sans-serif" }}>{GROUP_LABELS[group]}</h3>
                  </div>
                </div>

                <div style={{ overflowX: 'auto', WebkitOverflowScrolling: 'touch', margin: '0 -24px', padding: '0 24px' }}>
                  <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 13 }}>
                    <thead>
                      <tr style={{ borderBottom: '2px solid #f0ebe4' }}>
                        <th style={{ textAlign: 'left', padding: '8px 8px', fontSize: 10, fontWeight: 800, textTransform: 'uppercase', letterSpacing: '0.1em', color: '#999' }}>Categoría</th>
                        <th style={{ textAlign: 'right', padding: '8px 8px', fontSize: 10, fontWeight: 800, textTransform: 'uppercase', letterSpacing: '0.1em', color: '#999' }}>Estimado</th>
                        <th style={{ textAlign: 'right', padding: '8px 8px', fontSize: 10, fontWeight: 800, textTransform: 'uppercase', letterSpacing: '0.1em', color: '#999' }}>Real</th>
                      </tr>
                    </thead>
                    <tbody>
                      {groupCats.map(cat => (
                        <tr key={cat.id} style={{ borderBottom: '1px solid #f5f3ef' }}>
                          <td style={{ padding: '10px 8px', fontWeight: 600, color: '#333' }}>{cat.name}</td>
                          <td style={{ padding: '10px 8px', textAlign: 'right' }}>
                            {editingBudget === cat.id ? (
                              <div style={{ display: 'flex', gap: 4, justifyContent: 'flex-end' }}>
                                <input type="number" value={budgetInput} onChange={e => setBudgetInput(e.target.value)} autoFocus style={{ width: 80, padding: '4px 8px', borderRadius: 6, border: '2px solid #2563eb', fontSize: 13, textAlign: 'right', fontFamily: 'inherit' }} onKeyDown={e => e.key === 'Enter' && handleSaveBudget(cat.id)} />
                                <button onClick={() => handleSaveBudget(cat.id)} style={{ padding: '4px 8px', borderRadius: 6, border: 'none', background: '#2563eb', color: '#fff', fontSize: 11, fontWeight: 800, cursor: 'pointer' }}>✓</button>
                              </div>
                            ) : (
                              <span onClick={() => { setEditingBudget(cat.id); setBudgetInput(String(cat.budgeted)) }} style={{ cursor: 'pointer', color: cat.budgeted > 0 ? '#333' : '#ccc', fontWeight: 700, fontFamily: "'JetBrains Mono', monospace" }}>
                                ${cat.budgeted.toLocaleString()}
                              </span>
                            )}
                          </td>
                          <td style={{ padding: '10px 8px', textAlign: 'right', fontWeight: 700, fontFamily: "'JetBrains Mono', monospace", color: cat.actual > 0 ? '#1a1a1a' : '#ccc' }}>${cat.actual.toLocaleString()}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )
          })}
        </div>

        {/* Charts */}
        <div style={{ background: '#fff', borderRadius: 16, padding: 24, border: '1px solid #e8e4dc', marginBottom: 32 }}>
          <h3 style={{ fontWeight: 800, fontSize: 16, fontFamily: "'Outfit', sans-serif", marginBottom: 20 }}>Visión General</h3>
          <div className="flex flex-col md:flex-row gap-4">
            <div>
              <p style={{ fontSize: 10, fontWeight: 800, color: '#999', textTransform: 'uppercase', letterSpacing: '0.1em', marginBottom: 8, textAlign: 'center' }}>Estimado</p>
              <div style={{ height: 180 }}>
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie data={budgetPieData.length > 0 ? budgetPieData : [{ name: 'Vacío', value: 1, color: '#e8e4dc' }]} cx="50%" cy="50%" innerRadius={45} outerRadius={75} dataKey="value" strokeWidth={2} stroke="#fff">
                      {(budgetPieData.length > 0 ? budgetPieData : [{ name: 'Vacío', value: 1, color: '#e8e4dc' }]).map((entry, i) => (
                        <Cell key={`cell-${i}`} fill={entry.color} />
                      ))}
                    </Pie>
                    <Tooltip formatter={(v: any) => `$${v.toLocaleString()}`} />
                  </PieChart>
                </ResponsiveContainer>
              </div>
            </div>
            <div>
              <p style={{ fontSize: 10, fontWeight: 800, color: '#999', textTransform: 'uppercase', letterSpacing: '0.1em', marginBottom: 8, textAlign: 'center' }}>Real</p>
              <div style={{ height: 180 }}>
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie data={pieData.length > 0 ? pieData : [{ name: 'Vacío', value: 1, color: '#e8e4dc' }]} cx="50%" cy="50%" innerRadius={45} outerRadius={75} dataKey="value" strokeWidth={2} stroke="#fff">
                      {(pieData.length > 0 ? pieData : [{ name: 'Vacío', value: 1, color: '#e8e4dc' }]).map((entry, i) => (
                        <Cell key={`cell-${i}`} fill={entry.color} />
                      ))}
                    </Pie>
                    <Tooltip formatter={(v: any) => `$${v.toLocaleString()}`} />
                  </PieChart>
                </ResponsiveContainer>
              </div>
            </div>
            <div style={{ height: 200 }}>
              <p style={{ fontSize: 10, fontWeight: 800, color: '#999', textTransform: 'uppercase', letterSpacing: '0.1em', marginBottom: 8, textAlign: 'center' }}>Estimado vs Real</p>
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={barData}>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f0ebe4" />
                  <XAxis dataKey="name" tick={{ fontSize: 11, fontWeight: 700, fill: '#999' }} axisLine={false} tickLine={false} />
                  <YAxis tick={{ fontSize: 11, fontWeight: 600, fill: '#999' }} axisLine={false} tickLine={false} />
                  <Tooltip formatter={(v: any) => `$${v.toLocaleString()}`} contentStyle={{ borderRadius: 10, border: '1px solid #e8e4dc', fontSize: 13 }} />
                  <Bar dataKey="Estimado" fill="#d4c5a9" radius={[4, 4, 0, 0]} />
                  <Bar dataKey="Real" fill="#2c2c2c" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>
        </div>

        {/* History Table */}
        <div style={{ background: '#fff', borderRadius: 16, padding: '16px', border: '1px solid #e8e4dc', marginBottom: 32 }}>
          <h3 style={{ fontWeight: 800, fontSize: 16, fontFamily: "'Outfit', sans-serif", marginBottom: 16 }}>Historial de Movimientos</h3>
          <div style={{ overflowX: 'auto', WebkitOverflowScrolling: 'touch', margin: '0 -16px', padding: '0 16px' }}>
            <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 13, minWidth: 800 }}>
              <thead>
                <tr style={{ borderBottom: '2px solid #f0ebe4', color: '#999', fontSize: 10, fontWeight: 800, textTransform: 'uppercase', letterSpacing: '0.1em' }}>
                  <th style={{ textAlign: 'left', padding: '12px 8px' }}>Fecha</th>
                  <th style={{ textAlign: 'left', padding: '12px 8px' }}>Descripción</th>
                  <th style={{ textAlign: 'left', padding: '12px 8px' }}>Categoría</th>
                  <th style={{ textAlign: 'center', padding: '12px 8px' }}>Tipo</th>
                  <th style={{ textAlign: 'right', padding: '12px 8px' }}>Monto Local (Bs)</th>
                  <th style={{ textAlign: 'right', padding: '12px 8px' }}>Tasa BCV</th>
                  <th style={{ textAlign: 'right', padding: '12px 8px' }}>Equivalente (USD)</th>
                </tr>
              </thead>
              <tbody>
                {expenses.length === 0 ? (
                  <tr>
                    <td colSpan={7} style={{ textAlign: 'center', padding: '24px', color: '#999', fontWeight: 600 }}>No hay movimientos registrados.</td>
                  </tr>
                ) : (
                  expenses.slice(0, 15).map((e: Expense) => {
                    const catName = categories.find(c => c.id === e.categoryId)?.name || '---'
                    return (
                      <tr key={e.id} style={{ borderBottom: '1px solid #f5f3ef' }}>
                        <td style={{ padding: '12px 8px', color: '#666', fontWeight: 600 }}>{new Date(e.date).toLocaleDateString()}</td>
                        <td style={{ padding: '12px 8px', fontWeight: 700, color: '#1a1a1a' }}>{e.description}</td>
                        <td style={{ padding: '12px 8px' }}>
                          <span style={{ background: '#f5f3ef', padding: '4px 8px', borderRadius: 6, fontSize: 11, fontWeight: 700, color: '#555' }}>
                            {catName}
                          </span>
                        </td>
                        <td style={{ padding: '12px 8px', textAlign: 'center' }}>
                          <span style={{ background: e.type === 'INCOME' ? '#dcfce7' : '#fee2e2', color: e.type === 'INCOME' ? '#166534' : '#991b1b', padding: '4px 8px', borderRadius: 6, fontSize: 10, fontWeight: 800, textTransform: 'uppercase', letterSpacing: '0.05em' }}>
                            {e.type === 'INCOME' ? 'Ingreso' : 'Gasto'}
                          </span>
                        </td>
                        <td style={{ padding: '12px 8px', textAlign: 'right', fontFamily: "'JetBrains Mono', monospace", fontWeight: 600, color: '#666' }}>
                          {e.amountLocal > 0 ? `Bs ${e.amountLocal.toLocaleString()}` : '---'}
                        </td>
                        <td style={{ padding: '12px 8px', textAlign: 'right', fontSize: 11, fontWeight: 700, color: '#92400e' }}>
                          {e.currency === 'VES' && e.exchangeRate > 0 ? `Bs ${e.exchangeRate.toFixed(2)}/USD` : '---'}
                        </td>
                        <td style={{ padding: '12px 8px', textAlign: 'right', fontFamily: "'JetBrains Mono', monospace", fontWeight: 800, color: e.type === 'INCOME' ? '#10b981' : '#ef4444' }}>
                          {e.type === 'INCOME' ? '+' : '-'}${typeof e.amount === 'number' ? e.amount.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 }) : e.amount}
                        </td>
                      </tr>
                    )
                  })
                )}
              </tbody>
            </table>
          </div>
        </div>
      </main>
    </div>
  )
}
