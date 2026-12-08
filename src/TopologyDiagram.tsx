import { useMemo } from 'react'
import type { Topology } from './topologies'

const EMPTY: ReadonlySet<string> = new Set()

type Props = {
  topology: Topology
  cutNodes?: ReadonlySet<string>
  cutLinks?: ReadonlySet<string>
  online?: ReadonlySet<string>
  showStatus?: boolean
  onToggleLink?: (id: string) => void
  onToggleNode?: (id: string) => void
  compact?: boolean
}

function CutMark({ x, y, size = 8 }: { x: number; y: number; size?: number }) {
  return (
    <g className="animate-pop" aria-hidden="true">
      <circle cx={x} cy={y} r={size + 4} fill="#fff1f2" stroke="#e11d48" strokeWidth={1.5} />
      <line x1={x - size} y1={y - size} x2={x + size} y2={y + size} stroke="#e11d48" strokeWidth={3.2} strokeLinecap="round" />
      <line x1={x - size} y1={y + size} x2={x + size} y2={y - size} stroke="#e11d48" strokeWidth={3.2} strokeLinecap="round" />
    </g>
  )
}

function keyHandler(action?: () => void) {
  return (event: React.KeyboardEvent) => {
    if (!action) return
    if (event.key === 'Enter' || event.key === ' ') {
      event.preventDefault()
      action()
    }
  }
}

export function MiniGlyph({ topology, className = 'h-14 w-auto' }: { topology: Topology; className?: string }) {
  const byId = useMemo(() => new Map(topology.nodes.map((node) => [node.id, node])), [topology])

  return (
    <svg viewBox={topology.viewBox} className={className} aria-hidden="true" focusable="false">
      {topology.links.map((link) => {
        const from = byId.get(link.from)
        const to = byId.get(link.to)
        if (!from || !to) return null
        return (
          <line
            key={link.id}
            x1={from.x}
            y1={from.y}
            x2={to.x}
            y2={to.y}
            stroke={topology.accent.stroke}
            strokeOpacity={link.kind === 'backbone' ? 0.7 : 0.4}
            strokeWidth={link.kind === 'backbone' ? 6 : 3}
            strokeLinecap="round"
          />
        )
      })}
      {topology.nodes
        .filter((node) => node.kind !== 'junction')
        .map((node) =>
          node.kind === 'switch' ? (
            <rect
              key={node.id}
              x={node.x - 24}
              y={node.y - 16}
              width={48}
              height={32}
              rx={9}
              fill={topology.accent.stroke}
            />
          ) : (
            <circle key={node.id} cx={node.x} cy={node.y} r={17} fill="#ffffff" stroke={topology.accent.stroke} strokeWidth={6} />
          ),
        )}
    </svg>
  )
}

export function TopologyDiagram({
  topology,
  cutNodes = EMPTY,
  cutLinks = EMPTY,
  online = EMPTY,
  showStatus = true,
  onToggleLink,
  onToggleNode,
  compact = false,
}: Props) {
  const byId = useMemo(() => new Map(topology.nodes.map((node) => [node.id, node])), [topology])
  const interactive = Boolean(onToggleLink || onToggleNode)
  const labelSize = compact ? 11 : 12

  return (
    <svg
      viewBox={topology.viewBox}
      className="ova-diagram h-auto w-full touch-manipulation select-none"
      role={interactive ? 'group' : 'img'}
      aria-label={
        interactive
          ? `Diagrama da topologia ${topology.name}. Clique ou use Enter em um cabo ou nó para simular uma falha.`
          : `Diagrama da topologia ${topology.name}`
      }
    >
      {topology.links.map((link) => {
        const from = byId.get(link.from)
        const to = byId.get(link.to)
        if (!from || !to) return null
        const cut = cutLinks.has(link.id)
        const midX = (from.x + to.x) / 2
        const midY = (from.y + to.y) / 2
        const baseStroke = link.kind === 'backbone' ? 'stroke-amber-500' : 'stroke-slate-400'
        const action = onToggleLink ? () => onToggleLink(link.id) : undefined

        return (
          <g
            key={link.id}
            className={action ? 'ova-link group cursor-pointer' : undefined}
            tabIndex={action ? 0 : undefined}
            role={action ? 'button' : undefined}
            aria-label={`${link.label}${cut ? ' (cortado)' : ''}`}
            aria-pressed={action ? cut : undefined}
            onClick={action}
            onKeyDown={keyHandler(action)}
          >
            <title>{`${link.label}${cut ? ' — cortado' : ''}`}</title>
            {action ? (
              <circle className="ova-focus" cx={midX} cy={midY} r={16} fill="none" stroke="#4f46e5" strokeWidth={3} strokeDasharray="4 3" />
            ) : null}
            <line
              x1={from.x}
              y1={from.y}
              x2={to.x}
              y2={to.y}
              stroke="transparent"
              strokeWidth={compact ? 18 : 16}
              pointerEvents="stroke"
            />
            <line
              x1={from.x}
              y1={from.y}
              x2={to.x}
              y2={to.y}
              strokeWidth={cut ? 3 : link.kind === 'backbone' ? 6 : 4}
              strokeLinecap="round"
              strokeDasharray={cut ? '7 5' : undefined}
              className={`transition-colors ${cut ? 'stroke-rose-400' : `${baseStroke} group-hover:stroke-brand-500`}`}
              pointerEvents="none"
            />
            {cut ? <CutMark x={midX} y={midY} /> : null}
          </g>
        )
      })}

      {topology.nodes.map((node) => {
        if (node.kind === 'junction') {
          if (!node.terminator) return null
          return (
            <g key={node.id} aria-hidden="true">
              <rect x={node.x - 5} y={node.y - 10} width={10} height={20} rx={2} fill="#475569" />
              <title>Terminador do barramento</title>
            </g>
          )
        }

        const cut = cutNodes.has(node.id)
        const isOnline = online.has(node.id)
        const action = onToggleNode ? () => onToggleNode(node.id) : undefined
        const tone = !showStatus
          ? { fill: '#eef2ff', stroke: '#6366f1', icon: '#3730a3' }
          : cut
            ? { fill: '#f1f5f9', stroke: '#94a3b8', icon: '#94a3b8' }
            : isOnline
              ? { fill: '#d1fae5', stroke: '#059669', icon: '#065f46' }
              : { fill: '#ffe4e6', stroke: '#e11d48', icon: '#9f1239' }

        if (node.kind === 'switch') {
          return (
            <g
              key={node.id}
              className={action ? 'ova-node group cursor-pointer' : undefined}
              tabIndex={action ? 0 : undefined}
              role={action ? 'button' : undefined}
              aria-label={`Switch central${cut ? ' (desligado)' : ''}`}
              aria-pressed={action ? cut : undefined}
              onClick={action}
              onKeyDown={keyHandler(action)}
            >
              <title>{`Switch central${cut ? ' — desligado' : ''}`}</title>
              {action ? (
                <rect className="ova-focus" x={node.x - 49} y={node.y - 32} width={98} height={64} rx={16} fill="none" stroke="#4f46e5" strokeWidth={3} strokeDasharray="4 3" />
              ) : null}
              <rect
                x={node.x - 40}
                y={node.y - 23}
                width={80}
                height={46}
                rx={11}
                fill={cut ? '#f1f5f9' : '#eef2ff'}
                stroke={cut ? '#94a3b8' : '#4f46e5'}
                strokeWidth={2.5}
                className="transition-colors group-hover:stroke-brand-600"
              />
              <text x={node.x} y={node.y - 6} textAnchor="middle" fontSize={10} fontWeight={900} fill={cut ? '#94a3b8' : '#3730a3'}>
                SWITCH
              </text>
              {[0, 1, 2, 3, 4].map((port) => (
                <circle key={port} cx={node.x - 22 + port * 11} cy={node.y + 9} r={2.6} fill={cut ? '#cbd5e1' : '#6366f1'} />
              ))}
              {cut ? <CutMark x={node.x} y={node.y} size={7} /> : null}
            </g>
          )
        }

        return (
          <g
            key={node.id}
            className={action ? 'ova-node group cursor-pointer' : undefined}
            tabIndex={action ? 0 : undefined}
            role={action ? 'button' : undefined}
            aria-label={`${node.label}${cut ? ' (desligado)' : ''}`}
            aria-pressed={action ? cut : undefined}
            onClick={action}
            onKeyDown={keyHandler(action)}
          >
            <title>{`${node.label}${cut ? ' — desligado' : ''}`}</title>
            {action ? (
              <circle className="ova-focus" cx={node.x} cy={node.y} r={26} fill="none" stroke="#4f46e5" strokeWidth={3} strokeDasharray="4 3" />
            ) : null}
            <circle
              cx={node.x}
              cy={node.y}
              r={19}
              fill={tone.fill}
              stroke={tone.stroke}
              strokeWidth={2.5}
              className="transition-colors group-hover:stroke-brand-600"
            />
            <rect x={node.x - 8} y={node.y - 8.5} width={16} height={11} rx={2} fill="none" stroke={tone.icon} strokeWidth={1.7} />
            <line x1={node.x} y1={node.y + 2.5} x2={node.x} y2={node.y + 6} stroke={tone.icon} strokeWidth={1.7} />
            <line x1={node.x - 4.5} y1={node.y + 6} x2={node.x + 4.5} y2={node.y + 6} stroke={tone.icon} strokeWidth={1.7} strokeLinecap="round" />
            {cut ? <CutMark x={node.x} y={node.y} size={7} /> : null}
            <text
              x={node.labelX}
              y={node.labelY}
              textAnchor={node.anchor}
              fontSize={labelSize}
              fontWeight={800}
              fill={cut ? '#94a3b8' : showStatus && !isOnline ? '#be123c' : '#334155'}
              stroke="#ffffff"
              strokeWidth={3}
              paintOrder="stroke"
              strokeLinejoin="round"
            >
              {node.label}
            </text>
          </g>
        )
      })}
    </svg>
  )
}
