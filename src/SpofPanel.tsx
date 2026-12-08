import { ShieldAlert, ShieldCheck, Wrench } from 'lucide-react'
import { GhostButton } from './components/ui'
import { TOPOLOGIES, type SpofReport, type TopologyId } from './topologies'

const toneStyles: Record<SpofReport['tone'], { badge: string; label: string; icon: typeof ShieldAlert }> = {
  bad: { badge: 'bg-rose-100 text-rose-800', label: 'Crítico', icon: ShieldAlert },
  warn: { badge: 'bg-amber-100 text-amber-800', label: 'Atenção', icon: ShieldAlert },
  good: { badge: 'bg-emerald-100 text-emerald-800', label: 'Resiliente', icon: ShieldCheck },
}

export function SpofPanel({
  reports,
  onTest,
}: {
  reports: Record<TopologyId, SpofReport>
  onTest: (id: TopologyId, cut: { nodes: string[]; links: string[] }) => void
}) {
  return (
    <div className="grid gap-3 sm:grid-cols-2">
      {TOPOLOGIES.map((topology) => {
        const report = reports[topology.id]
        const tone = toneStyles[report.tone]
        const ToneIcon = tone.icon
        return (
          <div key={topology.id} className="flex flex-col rounded-2xl border border-slate-200 bg-white p-3">
            <div className="flex items-start justify-between gap-2">
              <div className="flex items-center gap-2">
                <span className={`grid h-8 w-8 place-items-center rounded-xl ${tone.badge}`}>
                  <ToneIcon size={16} aria-hidden="true" />
                </span>
                <p className="text-sm font-black text-slate-900">{topology.name}</p>
              </div>
              <span className={`chip text-[10px] ${tone.badge}`}>{tone.label}</span>
            </div>

            <p className="mt-2 text-xs font-extrabold text-slate-800">{report.headline}</p>
            <p className="mt-0.5 text-xs leading-relaxed text-slate-600">{report.detail}</p>

            <div className="mt-2 flex flex-wrap gap-1.5 text-[10px] font-bold">
              <span className="chip bg-slate-100 text-slate-700">
                Itens que dividem a rede: {report.critical.length}
              </span>
              <span className="chip bg-slate-100 text-slate-700">Até {report.worst} PC{report.worst === 1 ? '' : 's'} sem rede</span>
            </div>

            <div className="mt-auto pt-3">
              {report.worstCut ? (
                <GhostButton
                  onClick={() => onTest(topology.id, report.worstCut!)}
                  className="w-full px-3 py-1.5 text-xs"
                  aria-label={`Simular a falha crítica da topologia ${topology.name} no simulador`}
                >
                  <Wrench size={13} aria-hidden="true" /> Testar falha crítica
                </GhostButton>
              ) : (
                <span className="inline-flex w-full items-center justify-center gap-1.5 rounded-xl bg-emerald-50 px-3 py-2 text-xs font-bold text-emerald-800">
                  <ShieldCheck size={13} aria-hidden="true" /> Nenhum item derruba a rede sozinho
                </span>
              )}
            </div>
          </div>
        )
      })}
    </div>
  )
}
