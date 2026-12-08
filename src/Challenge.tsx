import { useState } from 'react'
import { Check, ChevronLeft, ChevronRight, RotateCcw, Scissors, Target, Trophy } from 'lucide-react'
import {
  Card,
  Feedback,
  GhostButton,
  Hint,
  PrimaryButton,
  Progress,
  RestartButton,
  ScorePill,
  SectionTitle,
} from './components/ui'
import { TopologyDiagram } from './TopologyDiagram'
import { computeState, formatList, getTopology, pcLabel } from './topologies'
import { SCENARIOS, describeCut, initialChallengeProgress, type ChallengeState } from './challenges'

const MAX_POINTS = SCENARIOS.length * 10

export function useChallenge() {
  const [progress, setProgress] = useState(initialChallengeProgress)
  const [index, setIndex] = useState(0)
  const [score, setScore] = useState(0)

  const scenario = SCENARIOS[index]
  const state = progress[scenario.id]

  const patch = (id: string, next: Partial<ChallengeState>) =>
    setProgress((prev) => ({ ...prev, [id]: { ...prev[id], ...next } }))

  const toggleNode = (nodeId: string) => {
    if (state.solved) return
    const has = state.cutNodes.includes(nodeId)
    patch(scenario.id, {
      cutNodes: has ? state.cutNodes.filter((item) => item !== nodeId) : [...state.cutNodes, nodeId],
      message: null,
      revealed: false,
    })
  }

  const toggleLink = (linkId: string) => {
    if (state.solved) return
    const has = state.cutLinks.includes(linkId)
    patch(scenario.id, {
      cutLinks: has ? state.cutLinks.filter((item) => item !== linkId) : [...state.cutLinks, linkId],
      message: null,
      revealed: false,
    })
  }

  const selectAnswer = (answer: number) => {
    if (state.solved) return
    patch(scenario.id, { answer, message: null })
  }

  const clearCuts = () => {
    if (state.solved) return
    patch(scenario.id, { cutNodes: [], cutLinks: [], message: null, revealed: false })
  }

  const check = () => {
    if (state.solved) return
    const same = (a: string[], b: string[]) => a.length === b.length && b.every((item) => a.includes(item))
    const targetsOk = same(state.cutLinks, scenario.targets.links) && same(state.cutNodes, scenario.targets.nodes)

    if (!targetsOk) {
      const cut = describeCut(scenario.topology, state.cutNodes, state.cutLinks)
      patch(scenario.id, {
        message: {
          status: 'wrong',
          title: cut ? 'Esse não é o corte pedido' : 'Faça o corte primeiro',
          text: cut
            ? `Você cortou: ${cut}. O desafio pede: ${scenario.targetLabels.join(' + ')}. Ajuste os cortes e tente de novo.`
            : `Clique no item indicado no diagrama: ${scenario.targetLabels.join(' + ')}.`,
        },
      })
      return
    }

    if (state.answer === null) {
      patch(scenario.id, {
        message: {
          status: 'info',
          title: 'Escolha uma resposta',
          text: 'Selecione quantos PCs ficam sem rede depois desse corte.',
        },
      })
      return
    }

    if (state.answer === scenario.answer) {
      const points = state.attempts === 0 ? 10 : 6
      setScore((value) => value + points)
      patch(scenario.id, {
        solved: true,
        revealed: true,
        message: { status: 'correct', title: `+${points} pontos!`, text: scenario.explanation },
      })
      return
    }

    patch(scenario.id, {
      attempts: state.attempts + 1,
      revealed: true,
      message: { status: 'wrong', title: 'Não é essa a quantidade', text: scenario.hint },
    })
  }

  const next = () => setIndex((value) => Math.min(value + 1, SCENARIOS.length - 1))
  const prev = () => setIndex((value) => Math.max(value - 1, 0))

  const restart = () => {
    setProgress(initialChallengeProgress())
    setScore(0)
    setIndex(0)
  }

  const solvedCount = SCENARIOS.filter((item) => progress[item.id].solved).length

  return {
    scenario,
    index,
    state,
    progress,
    score,
    solvedCount,
    maxPoints: MAX_POINTS,
    toggleNode,
    toggleLink,
    selectAnswer,
    clearCuts,
    check,
    next,
    prev,
    restart,
    goTo: setIndex,
  }
}

export function ChallengePanel({ challenge }: { challenge: ReturnType<typeof useChallenge> }) {
  const { scenario, index, state, score, solvedCount, maxPoints } = challenge
  const topology = getTopology(scenario.topology)
  const cutNodes = new Set(state.cutNodes)
  const cutLinks = new Set(state.cutLinks)
  const network = computeState(topology, cutNodes, cutLinks)
  const showStatus = state.revealed || state.solved
  const isLast = index === SCENARIOS.length - 1
  const offlineLabels = network.offline.map((id) => pcLabel(topology, id))

  return (
    <Card>
      <div className="mb-3 flex flex-wrap items-start justify-between gap-2">
        <SectionTitle
          icon={<Target size={18} />}
          title={`Desafio ${index + 1} de ${SCENARIOS.length} · ${scenario.title}`}
          hint="Faça o corte pedido no diagrama e diga quantos PCs ficam sem rede."
        />
        <div className="flex flex-wrap items-center gap-2">
          <ScorePill score={score} total={maxPoints} />
          <RestartButton onClick={challenge.restart} />
        </div>
      </div>

      <div className="grid gap-4 md:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
        <div>
          <div className="rounded-2xl border border-slate-200 bg-slate-50 p-2">
            <TopologyDiagram
              topology={topology}
              cutNodes={cutNodes}
              cutLinks={cutLinks}
              online={network.online}
              showStatus={showStatus}
              compact
              onToggleLink={state.solved ? undefined : challenge.toggleLink}
              onToggleNode={state.solved ? undefined : challenge.toggleNode}
            />
          </div>
          <div className="mt-2 flex flex-wrap items-center justify-between gap-2 text-[11px] font-bold text-slate-500">
            <span>Topologia {topology.name} · 5 PCs</span>
            <span className={showStatus && network.offline.length > 0 ? 'text-rose-600' : 'text-slate-500'}>
              {showStatus
                ? `PCs sem rede: ${network.offline.length}${offlineLabels.length > 0 ? ` (${formatList(offlineLabels)})` : ''}`
                : 'PCs sem rede: ?'}
            </span>
          </div>
          <p className="mt-1 text-[11px] text-slate-500">Clique no cabo ou no nó para cortar; clique de novo para restaurar.</p>
        </div>

        <div className="space-y-3">
          <div className="rounded-xl bg-slate-50 p-3">
            <p className="text-sm font-bold text-slate-800">{scenario.task}</p>
            <div className="mt-2 flex flex-wrap gap-1.5">
              {scenario.targetLabels.map((label) => (
                <span key={label} className="chip border border-rose-200 bg-rose-50 text-rose-700">
                  <Scissors size={12} aria-hidden="true" />
                  {label}
                </span>
              ))}
            </div>
          </div>

          <div>
            <p className="mb-1.5 text-xs font-extrabold text-slate-700">Quantos PCs ficam sem rede?</p>
            <div className="grid grid-cols-6 gap-1.5" role="group" aria-label="Quantidade de PCs sem rede">
              {[0, 1, 2, 3, 4, 5].map((value) => (
                <button
                  key={value}
                  type="button"
                  onClick={() => challenge.selectAnswer(value)}
                  disabled={state.solved}
                  aria-pressed={state.answer === value}
                  aria-label={`${value} ${value === 1 ? 'PC sem rede' : 'PCs sem rede'}`}
                  className={`rounded-xl border py-2 text-sm font-black transition ${
                    state.answer === value
                      ? 'border-brand-500 bg-brand-600 text-white shadow-lift'
                      : `border-slate-300 bg-white text-slate-700 hover:border-brand-300 hover:bg-brand-50 ${state.solved ? 'opacity-60' : ''}`
                  }`}
                >
                  {value}
                </button>
              ))}
            </div>
          </div>

          <div className="flex flex-wrap gap-2">
            <PrimaryButton onClick={challenge.check} disabled={state.solved}>
              <Check size={16} aria-hidden="true" /> {state.solved ? 'Desafio resolvido' : 'Conferir resposta'}
            </PrimaryButton>
            <GhostButton onClick={challenge.clearCuts} disabled={state.solved}>
              <RotateCcw size={15} aria-hidden="true" /> Limpar cortes
            </GhostButton>
          </div>

          {state.message ? (
            <Feedback status={state.message.status} title={state.message.title}>
              {state.message.text}
            </Feedback>
          ) : state.attempts > 0 ? (
            <Hint>{scenario.hint}</Hint>
          ) : (
            <Hint>Conte os PCs que deixam de ter caminho até o restante da rede. O PC desligado também conta como sem rede.</Hint>
          )}

          {state.solved ? (
            <PrimaryButton onClick={challenge.next} disabled={isLast} className="w-full">
              <ChevronRight size={16} aria-hidden="true" /> {isLast ? 'Você concluiu todos os desafios!' : 'Próximo desafio'}
            </PrimaryButton>
          ) : null}
        </div>
      </div>

      <div className="mt-4 border-t border-slate-100 pt-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <GhostButton onClick={challenge.prev} disabled={index === 0} className="px-2.5 py-1.5">
              <ChevronLeft size={16} aria-hidden="true" /> Anterior
            </GhostButton>
            <GhostButton onClick={challenge.next} disabled={isLast} className="px-2.5 py-1.5">
              Próximo <ChevronRight size={16} aria-hidden="true" />
            </GhostButton>
          </div>
          <span className="inline-flex items-center gap-1 text-xs font-bold text-slate-600">
            <Trophy size={14} className="text-amber-500" aria-hidden="true" />
            {solvedCount} de {SCENARIOS.length} desafios resolvidos
          </span>
        </div>

        <div className="mt-3 flex flex-wrap gap-1.5">
          {SCENARIOS.map((item, itemIndex) => {
            const done = challenge.progress[item.id].solved
            const active = itemIndex === index
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => challenge.goTo(itemIndex)}
                aria-label={`Ir para o desafio ${itemIndex + 1}: ${item.title}${done ? ' (resolvido)' : ''}`}
                aria-current={active ? 'step' : undefined}
                className={`inline-flex h-8 min-w-8 items-center justify-center gap-1 rounded-lg px-2 text-xs font-black transition ${
                  active
                    ? 'bg-brand-600 text-white shadow-lift'
                    : done
                      ? 'bg-emerald-100 text-emerald-800 hover:bg-emerald-200'
                      : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                }`}
              >
                {done ? <Check size={13} aria-hidden="true" /> : null}
                {itemIndex + 1}
              </button>
            )
          })}
        </div>
        <div className="mt-3">
          <Progress value={solvedCount} max={SCENARIOS.length} label="Desafios resolvidos" />
        </div>
      </div>
    </Card>
  )
}
