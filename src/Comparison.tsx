import { Activity, ArrowRight, Cable, ShieldAlert, ShieldCheck } from 'lucide-react'
import { MiniGlyph } from './TopologyDiagram'
import { TOPOLOGIES, type TopologyId } from './topologies'

const toleranceStyles: Record<string, { badge: string; label: string }> = {
  baixa: { badge: 'bg-rose-100 text-rose-800', label: 'Baixa' },
  media: { badge: 'bg-amber-100 text-amber-800', label: 'Média' },
  alta: { badge: 'bg-sky-100 text-sky-800', label: 'Alta' },
  'muito-alta': { badge: 'bg-emerald-100 text-emerald-800', label: 'Muito alta' },
}

export function TopologyComparison({
  selected,
  onSelect,
}: {
  selected: TopologyId
  onSelect: (id: TopologyId) => void
}) {
  return (
    <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
      {TOPOLOGIES.map((topology) => {
        const active = topology.id === selected
        const tolerance = toleranceStyles[topology.toleranceTone]
        return (
          <button
            key={topology.id}
            type="button"
            onClick={() => onSelect(topology.id)}
            aria-pressed={active}
            aria-label={`Testar a topologia ${topology.name} no simulador`}
            className={`group flex h-full flex-col rounded-2xl border p-3 text-left transition hover:-translate-y-0.5 hover:shadow-lift ${
              active ? 'border-brand-400 bg-brand-50/60 ring-2 ring-brand-200' : 'border-slate-200 bg-white hover:border-brand-200'
            }`}
          >
            <div className="flex items-start justify-between gap-2">
              <div>
                <p className="text-sm font-black text-slate-900">{topology.name}</p>
                <p className="text-[11px] leading-snug text-slate-500">{topology.tagline}</p>
              </div>
              <MiniGlyph topology={topology} className="h-12 w-16 shrink-0" />
            </div>

            <dl className="mt-3 space-y-2 text-[11px]">
              <div className="flex items-start gap-1.5">
                <Cable size={13} className="mt-0.5 shrink-0 text-slate-400" aria-hidden="true" />
                <div>
                  <dt className="font-bold text-slate-700">Custo de cabeamento</dt>
                  <dd className="text-slate-600">{topology.cables}</dd>
                </div>
              </div>
              <div className="flex items-start gap-1.5">
                <Activity size={13} className="mt-0.5 shrink-0 text-slate-400" aria-hidden="true" />
                <div>
                  <dt className="flex flex-wrap items-center gap-1 font-bold text-slate-700">
                    Tolerância a falhas
                    <span className={`chip px-1.5 py-0 text-[10px] ${tolerance.badge}`}>{tolerance.label}</span>
                  </dt>
                  <dd className="text-slate-600">{topology.tolerance}</dd>
                </div>
              </div>
              <div className="flex items-start gap-1.5">
                {topology.singlePointBad ? (
                  <ShieldAlert size={13} className="mt-0.5 shrink-0 text-rose-500" aria-hidden="true" />
                ) : (
                  <ShieldCheck size={13} className="mt-0.5 shrink-0 text-emerald-500" aria-hidden="true" />
                )}
                <div>
                  <dt className="font-bold text-slate-700">Ponto único de falha</dt>
                  <dd className={topology.singlePointBad ? 'font-semibold text-rose-700' : 'font-semibold text-emerald-700'}>
                    {topology.singlePoint}
                  </dd>
                </div>
              </div>
            </dl>

            <span className="mt-auto inline-flex items-center gap-1 pt-3 text-[11px] font-extrabold text-brand-700">
              {active ? 'No simulador agora' : 'Testar no simulador'}
              <ArrowRight size={12} className="transition group-hover:translate-x-0.5" aria-hidden="true" />
            </span>
          </button>
        )
      })}
    </div>
  )
}
