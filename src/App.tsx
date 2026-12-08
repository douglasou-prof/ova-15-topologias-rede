import { useMemo, useState } from 'react'
import {
  Cable,
  Check,
  Layers,
  Network,
  RotateCcw,
  ShieldAlert,
  ShieldCheck,
  Sparkles,
  Target,
  Trophy,
  Waypoints,
  Wifi,
  WifiOff,
  X,
} from 'lucide-react'
import { Layout } from './components/Layout'
import {
  Card,
  Feedback,
  GhostButton,
  Hint,
  Progress,
  ScorePill,
  SectionTitle,
  StatBox,
} from './components/ui'
import { ovaConfig } from './ova.config'
import { ChallengePanel, useChallenge } from './Challenge'
import { TopologyComparison } from './Comparison'
import { SpofPanel } from './SpofPanel'
import { TopologyDiagram } from './TopologyDiagram'
import {
  TOPOLOGIES,
  computeState,
  explainState,
  formatList,
  getTopology,
  pcLabel,
  spofReport,
  type SpofReport,
  type TopologyId,
} from './topologies'

type CutMap = Record<TopologyId, { nodes: string[]; links: string[] }>

const emptyCuts = (): CutMap => ({
  estrela: { nodes: [], links: [] },
  barramento: { nodes: [], links: [] },
  anel: { nodes: [], links: [] },
  malha: { nodes: [], links: [] },
})

const tips: Record<TopologyId, string> = {
  estrela: 'Desligue o switch e veja os 5 PCs caírem. Depois restaure e corte apenas um cabo.',
  barramento: 'Corte um trecho no meio do backbone e conte os PCs do trecho menor. Corte também a ponta para ver um corte sem vítimas.',
  anel: 'Um único corte não derruba ninguém: o anel vira uma linha. Corte um segundo cabo para dividir a rede.',
  malha: 'Corte vários cabos: a rede só se divide quando um PC fica sem nenhum caminho até os outros.',
}

const focusCss = `
.ova-diagram .ova-focus { opacity: 0; transition: opacity .15s ease; pointer-events: none; }
.ova-diagram g[tabindex] { outline: none !important; }
.ova-diagram .ova-link:focus-visible .ova-focus,
.ova-diagram .ova-node:focus-visible .ova-focus { opacity: 1; }
`

export default function App() {
  const challenge = useChallenge()
  const [topoId, setTopoId] = useState<TopologyId>('estrela')
  const [cuts, setCuts] = useState<CutMap>(emptyCuts)

  const topology = getTopology(topoId)
  const current = cuts[topoId]
  const cutNodes = useMemo(() => new Set(current.nodes), [current.nodes])
  const cutLinks = useMemo(() => new Set(current.links), [current.links])
  const network = useMemo(() => computeState(topology, cutNodes, cutLinks), [topology, cutNodes, cutLinks])
  const explanation = useMemo(
    () => explainState(topology, cutNodes, cutLinks, network),
    [topology, cutNodes, cutLinks, network],
  )
  const reports = useMemo(
    () => Object.fromEntries(TOPOLOGIES.map((item) => [item.id, spofReport(item)])) as Record<TopologyId, SpofReport>,
    [],
  )
  const pcs = topology.nodes.filter((node) => node.kind === 'pc')
  const cutCount = current.nodes.length + current.links.length
  const offlineLabels = network.offline.map((id) => pcLabel(topology, id))

  const toggleNode = (id: string) =>
    setCuts((prev) => {
      const item = prev[topoId]
      const has = item.nodes.includes(id)
      return {
        ...prev,
        [topoId]: { ...item, nodes: has ? item.nodes.filter((value) => value !== id) : [...item.nodes, id] },
      }
    })

  const toggleLink = (id: string) =>
    setCuts((prev) => {
      const item = prev[topoId]
      const has = item.links.includes(id)
      return {
        ...prev,
        [topoId]: { ...item, links: has ? item.links.filter((value) => value !== id) : [...item.links, id] },
      }
    })

  const restoreCables = () => setCuts((prev) => ({ ...prev, [topoId]: { nodes: [], links: [] } }))

  const testCritical = (id: TopologyId, cut: { nodes: string[]; links: string[] }) => {
    setCuts((prev) => ({ ...prev, [id]: { nodes: [...cut.nodes], links: [...cut.links] } }))
    setTopoId(id)
    window.setTimeout(() => {
      document.getElementById('simulador')?.scrollIntoView({ behavior: 'smooth', block: 'start' })
    }, 60)
  }

  return (
    <Layout>
      <style>{focusCss}</style>

      <div className="mb-5 grid gap-3 sm:grid-cols-[1fr_auto] sm:items-end">
        <div>
          <span className="chip bg-brand-100 text-brand-700">
            <Network size={13} aria-hidden="true" /> Bloco C · Redes de Computadores
          </span>
          <h2 className="mt-2 text-2xl font-black text-slate-900 sm:text-3xl">
            Simulador Interativo de Topologias de Rede
          </h2>
          <p className="mt-1 max-w-2xl text-sm text-slate-600">
            Corte cabos e desligue nós para descobrir, na prática, quem perde a conexão em cada topologia.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <ScorePill score={challenge.score} total={challenge.maxPoints} />
          <span className="chip bg-slate-100 text-slate-700">
            <Trophy size={13} aria-hidden="true" /> Desafios: {challenge.solvedCount}/{challenge.maxPoints / 10}
          </span>
        </div>
      </div>

      <div className="grid gap-4 lg:grid-cols-[minmax(0,1.45fr)_minmax(0,1fr)]">
        <div id="simulador" className="scroll-mt-24">
        <Card>
          <div className="mb-3 flex flex-wrap items-start justify-between gap-2">
            <SectionTitle
              icon={<Waypoints size={18} />}
              title="Laboratório de falhas"
              hint="Clique em um cabo ou nó para cortar e no mesmo item para restaurar"
            />
            <div
              className="grid grid-cols-2 gap-1 rounded-xl bg-slate-100 p-1 sm:flex"
              role="tablist"
              aria-label="Escolha a topologia"
            >
              {TOPOLOGIES.map((item) => {
                const active = item.id === topoId
                return (
                  <button
                    key={item.id}
                    type="button"
                    role="tab"
                    aria-selected={active}
                    onClick={() => setTopoId(item.id)}
                    className={`rounded-lg px-3 py-1.5 text-xs font-extrabold transition ${
                      active ? 'bg-white text-brand-700 shadow-sm' : 'text-slate-600 hover:bg-white/70'
                    }`}
                  >
                    {item.name}
                  </button>
                )
              })}
            </div>
          </div>

          <div className={`rounded-2xl border p-2 ${topology.accent.badge}`}>
            <TopologyDiagram
              topology={topology}
              cutNodes={cutNodes}
              cutLinks={cutLinks}
              online={network.online}
              onToggleNode={toggleNode}
              onToggleLink={toggleLink}
            />
          </div>

          <div className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] font-semibold text-slate-500">
            <span className="inline-flex items-center gap-1">
              <span className="h-2.5 w-2.5 rounded-full bg-emerald-500" aria-hidden="true" /> Com rede
            </span>
            <span className="inline-flex items-center gap-1">
              <span className="h-2.5 w-2.5 rounded-full bg-rose-500" aria-hidden="true" /> Sem rede
            </span>
            <span className="inline-flex items-center gap-1">
              <X size={12} className="text-rose-600" aria-hidden="true" /> Item cortado
            </span>
            <span className="ml-auto hidden items-center gap-1 sm:inline-flex">
              <Cable size={12} aria-hidden="true" /> {topology.cableCount} cabos nesta topologia
            </span>
          </div>

          <div className="mt-3 grid grid-cols-3 gap-2">
            <StatBox label="PCs com rede" value={`${network.online.size}/${pcs.length}`} tone={network.online.size === pcs.length ? 'good' : 'default'} />
            <StatBox label="PCs sem rede" value={network.offline.length} tone={network.offline.length > 0 ? 'warn' : 'default'} />
            <StatBox label="Falhas simuladas" value={cutCount} />
          </div>

          <div className="mt-3 flex flex-wrap gap-1.5" aria-live="polite">
            {pcs.map((pc) => {
              const online = network.online.has(pc.id)
              return (
                <span
                  key={pc.id}
                  className={`chip ${online ? 'bg-emerald-50 text-emerald-700' : 'bg-rose-50 text-rose-700'}`}
                >
                  {online ? <Wifi size={12} aria-hidden="true" /> : <WifiOff size={12} aria-hidden="true" />}
                  {pc.label}: {online ? 'com rede' : 'sem rede'}
                </span>
              )
            })}
          </div>

          <p className="sr-only" aria-live="polite">
            {network.offline.length === 0
              ? 'Todos os PCs estão conectados.'
              : `${network.offline.length} ${network.offline.length === 1 ? 'PC sem rede' : 'PCs sem rede'}: ${formatList(offlineLabels)}.`}
          </p>

          <div className="mt-3 flex flex-wrap items-center gap-2">
            <GhostButton onClick={restoreCables} disabled={cutCount === 0}>
              <RotateCcw size={15} aria-hidden="true" /> Restaurar cabos e nós
            </GhostButton>
            <span className="text-xs font-semibold text-slate-500">
              {cutCount === 0 ? 'Nenhuma falha simulada' : `${cutCount} falha${cutCount > 1 ? 's' : ''} simulada${cutCount > 1 ? 's' : ''}`}
            </span>
          </div>

          <div className="mt-3">
            <Feedback status={explanation.status} title={explanation.title}>
              {explanation.text}
            </Feedback>
          </div>
        </Card>
        </div>

        <div className="space-y-4">
          <Card>
            <SectionTitle icon={<Layers size={18} />} title={`Anatomia: ${topology.name}`} hint={topology.tagline} />
            <p className="text-sm leading-relaxed text-slate-600">{topology.description}</p>

            <div className="mt-3 grid grid-cols-2 gap-2">
              <div className="rounded-xl bg-slate-50 px-3 py-2">
                <p className="text-[10px] font-bold uppercase tracking-wide text-slate-500">Cabo necessário</p>
                <p className="text-xs font-extrabold text-slate-800">{topology.cables}</p>
              </div>
              <div className="rounded-xl bg-slate-50 px-3 py-2">
                <p className="text-[10px] font-bold uppercase tracking-wide text-slate-500">Ponto único de falha</p>
                <p className={`text-xs font-extrabold ${topology.singlePointBad ? 'text-rose-700' : 'text-emerald-700'}`}>
                  {topology.singlePoint}
                </p>
              </div>
            </div>

            <div className="mt-3 grid gap-3 sm:grid-cols-2">
              <div>
                <p className="text-[11px] font-black uppercase tracking-wide text-emerald-700">Vantagens</p>
                <ul className="mt-1 space-y-1">
                  {topology.pros.map((item) => (
                    <li key={item} className="flex gap-1.5 text-xs leading-snug text-slate-600">
                      <Check size={13} className="mt-0.5 shrink-0 text-emerald-600" aria-hidden="true" />
                      {item}
                    </li>
                  ))}
                </ul>
              </div>
              <div>
                <p className="text-[11px] font-black uppercase tracking-wide text-rose-700">Desvantagens</p>
                <ul className="mt-1 space-y-1">
                  {topology.cons.map((item) => (
                    <li key={item} className="flex gap-1.5 text-xs leading-snug text-slate-600">
                      <X size={13} className="mt-0.5 shrink-0 text-rose-500" aria-hidden="true" />
                      {item}
                    </li>
                  ))}
                </ul>
              </div>
            </div>

            <p className="mt-3 text-xs leading-relaxed text-slate-600">
              <span className="font-extrabold text-slate-800">Quando usar: </span>
              {topology.when}
            </p>

            <div className="mt-3">
              <Hint>{tips[topoId]}</Hint>
            </div>
          </Card>

          <Card>
            <SectionTitle icon={<Sparkles size={18} />} title="Missão de hoje" hint="Você é o técnico de rede do IFPR" />
            <ol className="space-y-2 text-xs text-slate-600">
              <li className="flex gap-2">
                <span className="grid h-5 w-5 shrink-0 place-items-center rounded-full bg-brand-100 text-[10px] font-black text-brand-700">1</span>
                Teste falhas nas 4 topologias no laboratório.
              </li>
              <li className="flex gap-2">
                <span className="grid h-5 w-5 shrink-0 place-items-center rounded-full bg-brand-100 text-[10px] font-black text-brand-700">2</span>
                Compare custo, tolerância e ponto único de falha.
              </li>
              <li className="flex gap-2">
                <span className="grid h-5 w-5 shrink-0 place-items-center rounded-full bg-brand-100 text-[10px] font-black text-brand-700">3</span>
                Resolva os 8 desafios e confira a explicação de cada um.
              </li>
            </ol>
          </Card>
        </div>
      </div>

      <div className="mt-4">
        <Card>
          <div className="mb-3 flex flex-wrap items-start justify-between gap-2">
            <SectionTitle
              icon={<ShieldAlert size={18} />}
              title="Comparação lado a lado"
              hint="Clique em um cartão para levar a topologia ao simulador"
            />
            <span className="chip bg-slate-100 text-slate-700">
              <Trophy size={13} aria-hidden="true" /> {challenge.solvedCount} desafios resolvidos
            </span>
          </div>
          <TopologyComparison selected={topoId} onSelect={setTopoId} />
        </Card>
      </div>

      <div className="mt-4">
        <ChallengePanel challenge={challenge} />
      </div>

      <div className="mt-4">
        <Card>
          <div className="mb-3 flex flex-wrap items-start justify-between gap-2">
            <SectionTitle
              icon={<ShieldCheck size={18} />}
              title="Painel de pontos únicos de falha"
              hint="Itens cuja falha sozinha deixa PCs sem rede (calculado automaticamente)"
            />
            <span className="chip bg-amber-50 text-amber-800">
              <Target size={13} aria-hidden="true" /> Teste a falha crítica
            </span>
          </div>
          <SpofPanel reports={reports} onTest={testCritical} />
          <p className="mt-3 text-[11px] text-slate-500">
            Ponto único de falha é um item (cabo, switch ou PC) cuja falha interrompe a comunicação de outros PCs.
            Quanto mais itens desse tipo, menos tolerante a falhas é a topologia.
          </p>
        </Card>
      </div>

      <div className="mt-4">
        <Card>
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div className="min-w-[200px] flex-1">
              <Progress value={challenge.solvedCount} max={challenge.maxPoints / 10} label="Desafios concluídos" />
            </div>
            <p className="text-xs font-semibold text-slate-500">
              Pontuação máxima: {challenge.maxPoints} pontos (10 por desafio, 6 se precisar de nova tentativa).
            </p>
          </div>
        </Card>
      </div>
    </Layout>
  )
}
