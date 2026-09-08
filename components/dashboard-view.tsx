'use client'

import { useMemo, useState, type ReactNode } from 'react'
import { DollarSign, Package, TrendingDown, TrendingUp, Wallet } from 'lucide-react'
import { useExpenses, useProducts, useSales } from '@/hooks/use-collections'
import { grossMargin, rangeStart, totalCollectedUsd, totalExpenses } from '@/lib/finance'
import { landedCost } from '@/lib/types'

const PERIODS = [
  { id: 'today', label: 'Hoy' },
  { id: 'week', label: 'Esta Semana' },
  { id: 'month', label: 'Este Mes' },
  { id: 'all', label: 'Histórico' },
] as const

type DashboardViewProps = { rate: number }

const money = (value: number) =>
  value.toLocaleString('es-VE', { minimumFractionDigits: 2, maximumFractionDigits: 2 })

export function DashboardView({ rate }: DashboardViewProps) {
  const [period, setPeriod] = useState<(typeof PERIODS)[number]['id']>('today')
  const { sales } = useSales()
  const { expenses } = useExpenses()
  const { products } = useProducts()
  const now = Date.now()
  const start = rangeStart(period, new Date(now))

  const finance = useMemo(() => {
    const periodSales = sales.filter((sale) => sale.createdAt >= start && sale.createdAt <= now && sale.status !== 'void')
    const periodExpenses = expenses.filter((expense) => expense.createdAt >= start && expense.createdAt <= now)
    const collected = totalCollectedUsd(sales, start, now)
    const spent = totalExpenses(periodExpenses)
    return {
      collected,
      spent,
      cash: collected - spent,
      margin: grossMargin(periodSales, products),
      inventory: products.reduce((sum, product) => sum + landedCost(product) * product.stock, 0),
      saleCount: periodSales.length,
    }
  }, [expenses, now, products, sales, start])

  return (
    <div className="flex flex-col gap-4 pb-24">
      <div className="flex flex-col gap-0.5">
        <h2 className="text-base font-bold text-foreground">Panel financiero</h2>
        <p className="text-xs font-mono text-muted-foreground">Tasa BCV: Bs {rate.toFixed(2)} / $</p>
      </div>

      <div className="grid grid-cols-4 gap-1 rounded-xl bg-secondary/50 p-1">
        {PERIODS.map((item) => (
          <button
            key={item.id}
            onClick={() => setPeriod(item.id)}
            className={`rounded-lg py-1.5 text-center text-xs font-medium transition-colors ${period === item.id ? 'bg-background text-foreground shadow-sm' : 'text-muted-foreground hover:text-foreground'}`}
          >
            {item.label}
          </button>
        ))}
      </div>

      <div className="rounded-2xl border border-emerald-500/30 bg-card p-4 shadow-sm">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-emerald-500/10 text-emerald-400"><Wallet className="h-4 w-4" /></div>
            <span className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">Dinero en caja</span>
          </div>
          <span className="rounded-full bg-emerald-500/10 px-2 py-0.5 text-[10px] font-semibold text-emerald-400">Cobrado</span>
        </div>
        <div className="mt-3 flex flex-col">
          <span className="text-2xl font-black font-mono tracking-tight text-foreground">${money(finance.cash)}</span>
          <span className="text-xs font-medium font-mono text-muted-foreground">≈ Bs {money(finance.cash * rate)}</span>
        </div>
        <p className="mt-3 border-t border-border/40 pt-3 text-[11px] text-muted-foreground">
          Cobros reales: ${money(finance.collected)} · Gastos: ${money(finance.spent)} · No incluye crédito pendiente.
        </p>
      </div>

      <div className="grid grid-cols-2 gap-2.5">
        <Metric icon={<DollarSign className="h-4 w-4" />} label="Cobrado" value={finance.collected} detail={`${finance.saleCount} ventas`} />
        <Metric icon={<TrendingDown className="h-4 w-4" />} label="Gastos Operativos" value={finance.spent} tone="negative" detail="Descontados de caja" />
        <Metric icon={<TrendingUp className="h-4 w-4" />} label="Margen Bruto" value={finance.margin} tone="positive" detail="Antes de gastos" />
        <Metric icon={<Package className="h-4 w-4" />} label="Valor del Inventario" value={finance.inventory} detail="A costo landed" />
      </div>
    </div>
  )
}

function Metric({ icon, label, value, detail, tone = 'default' }: { icon: ReactNode; label: string; value: number; detail: string; tone?: 'default' | 'negative' | 'positive' }) {
  const valueClass = tone === 'negative' ? 'text-rose-400' : tone === 'positive' ? 'text-emerald-400' : 'text-foreground'
  return (
    <div className="flex flex-col justify-between rounded-xl border border-border/60 bg-card p-3">
      <div className="flex items-center gap-1.5 text-muted-foreground">{icon}<span className="text-xs font-medium">{label}</span></div>
      <div className="mt-2"><p className={`text-lg font-bold font-mono ${valueClass}`}>${money(value)}</p><p className="mt-1 text-[10px] text-muted-foreground">{detail}</p></div>
    </div>
  )
}
