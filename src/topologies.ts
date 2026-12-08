export type TopologyId = 'estrela' | 'barramento' | 'anel' | 'malha'

export type NodeKind = 'pc' | 'switch' | 'junction'

export type NetNode = {
  id: string
  label: string
  kind: NodeKind
  x: number
  y: number
  labelX: number
  labelY: number
  anchor: 'start' | 'middle' | 'end'
  terminator?: boolean
}

export type NetLink = {
  id: string
  from: string
  to: string
  label: string
  kind: 'cabo' | 'backbone' | 'derivacao'
}

export type Accent = {
  chip: string
  badge: string
  soft: string
  stroke: string
  text: string
}

export type Topology = {
  id: TopologyId
  name: string
  tagline: string
  description: string
  accent: Accent
  nodes: NetNode[]
  links: NetLink[]
  referenceId?: string
  viewBox: string
  cables: string
  cableCount: number
  tolerance: string
  toleranceTone: 'baixa' | 'media' | 'alta' | 'muito-alta'
  singlePoint: string
  singlePointBad: boolean
  pros: string[]
  cons: string[]
  when: string
}

export type NetworkState = {
  online: Set<string>
  offline: string[]
  components: Map<string, number>
  mainComponent: number | null
}

const CX = 200
const CY = 160
const RADIUS = 96

const round1 = (value: number) => Math.round(value * 10) / 10

type Polar = { x: number; y: number; deg: number }

function polygon(count: number, radius: number): Polar[] {
  return Array.from({ length: count }, (_, index) => {
    const deg = -90 + (360 / count) * index
    const rad = (deg * Math.PI) / 180
    return { x: round1(CX + radius * Math.cos(rad)), y: round1(CY + radius * Math.sin(rad)), deg }
  })
}

function pcRing(radius: number, labelRadius: number): NetNode[] {
  return polygon(5, radius).map((point, index) => {
    const rad = (point.deg * Math.PI) / 180
    const cos = Math.cos(rad)
    const anchor: NetNode['anchor'] = Math.abs(cos) < 0.25 ? 'middle' : cos > 0 ? 'start' : 'end'
    return {
      id: `p${index + 1}`,
      label: `PC ${index + 1}`,
      kind: 'pc',
      x: point.x,
      y: point.y,
      labelX: round1(CX + labelRadius * cos),
      labelY: round1(CY + labelRadius * Math.sin(rad) + 4),
      anchor,
    }
  })
}

const starPcs = pcRing(RADIUS, 126)
const ringPcs = pcRing(RADIUS, 130)

const starLinks: NetLink[] = starPcs.map((pc, index) => ({
  id: `s-p${index + 1}`,
  from: 'sw',
  to: pc.id,
  label: `Cabo entre ${pc.label} e o switch`,
  kind: 'cabo',
}))

const ringLinks: NetLink[] = ringPcs.map((pc, index) => {
  const next = ringPcs[(index + 1) % ringPcs.length]
  return {
    id: `r-l${index + 1}`,
    from: pc.id,
    to: next.id,
    label: `Cabo entre ${pc.label} e ${next.label}`,
    kind: 'cabo',
  }
})

const meshLinks: NetLink[] = []
for (let i = 0; i < ringPcs.length; i++) {
  for (let j = i + 1; j < ringPcs.length; j++) {
    meshLinks.push({
      id: `m-l${i + 1}-${j + 1}`,
      from: ringPcs[i].id,
      to: ringPcs[j].id,
      label: `Cabo entre ${ringPcs[i].label} e ${ringPcs[j].label}`,
      kind: 'cabo',
    })
  }
}

const busTaps = [60, 130, 200, 270, 340]
const busJunctionX = [40, ...busTaps, 360]
const BUS_Y = 205
const BUS_PC_Y = 100

const busPcs: NetNode[] = busTaps.map((x, index) => ({
  id: `p${index + 1}`,
  label: `PC ${index + 1}`,
  kind: 'pc',
  x,
  y: BUS_PC_Y,
  labelX: x,
  labelY: 70,
  anchor: 'middle',
}))

const busJunctions: NetNode[] = busJunctionX.map((x, index) => ({
  id: `j${index}`,
  label: index === 0 || index === busJunctionX.length - 1 ? 'Terminador' : `Ponto de derivação ${index}`,
  kind: 'junction',
  x,
  y: BUS_Y,
  labelX: x,
  labelY: BUS_Y + 26,
  anchor: 'middle',
  terminator: index === 0 || index === busJunctionX.length - 1,
}))

const busLinkLabels = [
  'Trecho inicial do barramento (terminador até o PC 1)',
  'Trecho do barramento entre o PC 1 e o PC 2',
  'Trecho do barramento entre o PC 2 e o PC 3',
  'Trecho do barramento entre o PC 3 e o PC 4',
  'Trecho do barramento entre o PC 4 e o PC 5',
  'Trecho final do barramento (PC 5 até o terminador)',
]

const busLinks: NetLink[] = busJunctionX.slice(0, -1).map((_, index) => ({
  id: `b-s${index}`,
  from: `j${index}`,
  to: `j${index + 1}`,
  label: busLinkLabels[index],
  kind: 'backbone',
}))

const busDrops: NetLink[] = busPcs.map((pc, index) => ({
  id: `b-d${index + 1}`,
  from: `j${index + 1}`,
  to: pc.id,
  label: `Cabo de derivação do ${pc.label}`,
  kind: 'derivacao',
}))

export const TOPOLOGIES: Topology[] = [
  {
    id: 'estrela',
    name: 'Estrela',
    tagline: 'Todos os PCs ligados a um switch central',
    description:
      'Cada PC tem um cabo exclusivo até o switch. O switch recebe e encaminha todos os pacotes, por isso é ele quem mantém a rede unida.',
    accent: {
      chip: 'bg-brand-100 text-brand-700',
      badge: 'bg-brand-50 text-brand-700 border-brand-200',
      soft: '#eef2ff',
      stroke: '#4f46e5',
      text: '#3730a3',
    },
    nodes: [...starPcs, { id: 'sw', label: 'Switch central', kind: 'switch', x: CX, y: CY, labelX: CX, labelY: 212, anchor: 'middle' }],
    links: starLinks,
    referenceId: 'sw',
    viewBox: '0 10 400 280',
    cables: '5 cabos (um por PC)',
    cableCount: 5,
    tolerance: 'Média: um cabo derruba só 1 PC, mas o switch derruba todos',
    toleranceTone: 'media',
    singlePoint: 'Sim: o switch central',
    singlePointBad: true,
    pros: ['Fácil de expandir: basta puxar um cabo novo', 'Um cabo rompido afeta apenas o seu PC', 'Falhas ficam fáceis de localizar no switch'],
    cons: ['O switch é ponto único de falha', 'Gasta mais cabo que o barramento', 'Se o switch travar, a rede inteira para'],
    when: 'É a topologia mais usada hoje em escritórios e laboratórios, com switches no lugar dos hubs.',
  },
  {
    id: 'barramento',
    name: 'Barramento',
    tagline: 'Um único cabo compartilhado com derivações',
    description:
      'Todos os PCs se conectam ao mesmo cabo central (backbone) por meio de derivações. As pontas precisam de terminadores para evitar reflexão do sinal.',
    accent: {
      chip: 'bg-amber-100 text-amber-800',
      badge: 'bg-amber-50 text-amber-800 border-amber-200',
      soft: '#fffbeb',
      stroke: '#d97706',
      text: '#92400e',
    },
    nodes: [...busPcs, ...busJunctions],
    links: [...busLinks, ...busDrops],
    viewBox: '0 30 400 230',
    cables: '1 backbone + 5 derivações + 2 terminadores',
    cableCount: 6,
    tolerance: 'Baixa: um corte no backbone divide a rede',
    toleranceTone: 'baixa',
    singlePoint: 'Sim: o cabo backbone',
    singlePointBad: true,
    pros: ['Usa pouco cabo: bom custo-benefício', 'Simples de instalar em linha', 'Fácil acrescentar um PC com um conector T'],
    cons: ['Um corte no cabo principal divide a rede', 'Muitas colisões e baixo desempenho', 'Falhas são difíceis de localizar'],
    when: 'Foi comum nas redes Ethernet antigas com cabo coaxial; hoje aparece em pequenos laboratórios e redes legadas.',
  },
  {
    id: 'anel',
    name: 'Anel',
    tagline: 'PCs em círculo, cada um ligado a dois vizinhos',
    description:
      'Cada PC se conecta ao próximo, formando um círculo fechado. O sinal percorre o anel em uma direção e, se um cabo falhar, ainda existe um caminho pelo outro lado.',
    accent: {
      chip: 'bg-sky-100 text-sky-800',
      badge: 'bg-sky-50 text-sky-800 border-sky-200',
      soft: '#f0f9ff',
      stroke: '#0284c7',
      text: '#075985',
    },
    nodes: ringPcs,
    links: ringLinks,
    viewBox: '0 10 400 280',
    cables: '5 cabos (anel fechado)',
    cableCount: 5,
    tolerance: 'Alta: um corte não derruba ninguém',
    toleranceTone: 'alta',
    singlePoint: 'Não',
    singlePointBad: false,
    pros: ['Não tem ponto único de falha', 'Um cabo rompido não interrompe a rede', 'Bom desempenho em anéis token/FDDI'],
    cons: ['Dois cortes dividem o anel', 'Incluir um PC exige abrir o anel', 'Um PC com problema pode atrapalhar o tráfego'],
    when: 'Usada em redes metropolitanas (SONET/FDDI) e em anéis de fibra com proteção.',
  },
  {
    id: 'malha',
    name: 'Malha',
    tagline: 'Todos os PCs ligados diretamente entre si',
    description:
      'Na malha completa, cada PC tem um cabo direto para cada um dos outros. Qualquer falha de cabo tem várias rotas alternativas.',
    accent: {
      chip: 'bg-emerald-100 text-emerald-800',
      badge: 'bg-emerald-50 text-emerald-800 border-emerald-200',
      soft: '#ecfdf5',
      stroke: '#059669',
      text: '#065f46',
    },
    nodes: ringPcs,
    links: meshLinks,
    viewBox: '0 10 400 280',
    cables: '10 cabos (todos os pares)',
    cableCount: 10,
    tolerance: 'Muito alta: rotas alternativas para todos',
    toleranceTone: 'muito-alta',
    singlePoint: 'Não',
    singlePointBad: false,
    pros: ['Máxima tolerância a falhas', 'Vários caminhos entre dois pontos', 'Alta disponibilidade'],
    cons: ['Custo alto de cabos e portas', 'Cabeamento complexo de organizar', 'Difícil de gerenciar com muitos nós'],
    when: 'Aparece em backbones críticos, data centers e na própria internet (malha parcial).',
  },
]

export function getTopology(id: TopologyId): Topology {
  return TOPOLOGIES.find((topology) => topology.id === id) ?? TOPOLOGIES[0]
}

export function computeState(
  topology: Topology,
  cutNodes: ReadonlySet<string>,
  cutLinks: ReadonlySet<string>,
): NetworkState {
  const active = new Set(
    topology.nodes.filter((node) => node.kind === 'junction' || !cutNodes.has(node.id)).map((node) => node.id),
  )

  const adjacency = new Map<string, string[]>()
  active.forEach((id) => adjacency.set(id, []))

  for (const link of topology.links) {
    if (cutLinks.has(link.id)) continue
    if (!adjacency.has(link.from) || !adjacency.has(link.to)) continue
    adjacency.get(link.from)!.push(link.to)
    adjacency.get(link.to)!.push(link.from)
  }

  const components = new Map<string, number>()
  let componentId = 0

  for (const start of active) {
    if (components.has(start)) continue
    const queue = [start]
    components.set(start, componentId)
    while (queue.length > 0) {
      const current = queue.shift()!
      for (const neighbor of adjacency.get(current) ?? []) {
        if (!components.has(neighbor)) {
          components.set(neighbor, componentId)
          queue.push(neighbor)
        }
      }
    }
    componentId += 1
  }

  const pcs = topology.nodes.filter((node) => node.kind === 'pc')
  const online = new Set<string>()
  let mainComponent: number | null = null

  if (topology.referenceId) {
    const ref = topology.referenceId
    if (active.has(ref)) {
      mainComponent = components.get(ref) ?? null
      if (mainComponent !== null) {
        pcs.forEach((pc) => {
          if (components.get(pc.id) === mainComponent) online.add(pc.id)
        })
      }
    }
  } else {
    const sizes = new Map<number, number>()
    pcs.forEach((pc) => {
      const component = components.get(pc.id)
      if (component === undefined) return
      sizes.set(component, (sizes.get(component) ?? 0) + 1)
    })
    let bestSize = -1
    pcs.forEach((pc) => {
      const component = components.get(pc.id)
      if (component === undefined) return
      const size = sizes.get(component) ?? 0
      if (size > bestSize) {
        bestSize = size
        mainComponent = component
      }
    })
    if (mainComponent !== null) {
      pcs.forEach((pc) => {
        if (components.get(pc.id) === mainComponent) online.add(pc.id)
      })
    }
  }

  const offline = pcs.filter((pc) => !online.has(pc.id)).map((pc) => pc.id)

  return { online, offline, components, mainComponent }
}

export function pcLabel(topology: Topology, id: string): string {
  return topology.nodes.find((node) => node.id === id)?.label ?? id
}

export function formatList(items: string[]): string {
  if (items.length === 0) return ''
  if (items.length === 1) return items[0]
  return `${items.slice(0, -1).join(', ')} e ${items[items.length - 1]}`
}

export type SpofItem = { id: string; label: string; affected: number; kind: 'node' | 'link' }

export type SpofReport = {
  nodes: SpofItem[]
  links: SpofItem[]
  worst: number
  critical: SpofItem[]
  worstCut: { nodes: string[]; links: string[] } | null
  tone: 'good' | 'warn' | 'bad'
  headline: string
  detail: string
}

export function spofReport(topology: Topology): SpofReport {
  const nodes: SpofItem[] = []
  const links: SpofItem[] = []
  const pcs = topology.nodes.filter((node) => node.kind === 'pc')

  for (const node of topology.nodes) {
    if (node.kind === 'junction') continue
    const state = computeState(topology, new Set([node.id]), new Set())
    const affected = state.offline.filter((id) => id !== node.id).length
    if (affected > 0) {
      nodes.push({ id: node.id, label: node.kind === 'switch' ? 'Switch central' : node.label, affected, kind: 'node' })
    }
  }

  for (const link of topology.links) {
    const state = computeState(topology, new Set(), new Set([link.id]))
    if (state.offline.length > 0) {
      links.push({ id: link.id, label: link.label, affected: state.offline.length, kind: 'link' })
    }
  }

  const worstNode = nodes.reduce<SpofItem | null>((best, item) => (!best || item.affected > best.affected ? item : best), null)
  const worstLink = links.reduce<SpofItem | null>((best, item) => (!best || item.affected > best.affected ? item : best), null)
  const worst = Math.max(worstNode?.affected ?? 0, worstLink?.affected ?? 0)

  let worstCut: SpofReport['worstCut'] = null
  if (worstNode && worstNode.affected === worst) worstCut = { nodes: [worstNode.id], links: [] }
  else if (worstLink && worstLink.affected === worst && worst > 0) worstCut = { nodes: [], links: [worstLink.id] }

  const critical = [...nodes, ...links].filter((item) => item.affected >= 2)

  let tone: SpofReport['tone'] = 'good'
  let headline = 'Nenhum ponto único de falha'
  let detail = 'Qualquer cabo ou PC pode falhar sozinho sem deixar os outros sem rede.'

  if (topology.id === 'estrela') {
    tone = 'bad'
    headline = 'O switch central é ponto único de falha'
    detail = `Se o switch parar, os ${pcs.length} PCs ficam sem rede. Já um cabo rompido derruba apenas o PC ligado a ele.`
  } else if (topology.id === 'barramento') {
    tone = 'warn'
    headline = 'O cabo backbone é ponto único de falha'
    detail = `Cortar o meio do barramento divide a rede em dois trechos: até ${worst} PCs ficam sem rede. Todo o tráfego passa por um único cabo.`
  } else if (topology.id === 'anel') {
    detail = 'Com um único corte o anel vira uma linha e os 5 PCs continuam conectados. Só dois cortes simultâneos dividem a rede.'
  } else {
    detail = 'Cada PC tem caminho direto para os outros: um cabo perdido sempre tem rota alternativa.'
  }

  return { nodes, links, worst, critical, worstCut, tone, headline, detail }
}

export type Explanation = { status: 'info' | 'correct' | 'wrong'; title: string; text: string }

export function explainState(
  topology: Topology,
  cutNodes: ReadonlySet<string>,
  cutLinks: ReadonlySet<string>,
  state: NetworkState,
): Explanation {
  const totalCuts = cutNodes.size + cutLinks.size
  const pcs = topology.nodes.filter((node) => node.kind === 'pc')
  const offlineLabels = state.offline.map((id) => pcLabel(topology, id))

  if (totalCuts === 0) {
    return {
      status: 'info',
      title: 'Rede íntegra',
      text: 'Todos os PCs se comunicam. Clique em um cabo ou em um PC para simular uma falha e observe o que acontece.',
    }
  }

  if (state.offline.length === 0) {
    if (topology.id === 'anel') {
      return {
        status: 'correct',
        title: 'Corte sem vítimas!',
        text: 'O anel tem caminho alternativo: com um único corte ele vira uma linha, mas os 5 PCs continuam conectados. Tente cortar um segundo cabo para dividir o anel.',
      }
    }
    if (topology.id === 'malha') {
      return {
        status: 'correct',
        title: 'Corte sem vítimas!',
        text: 'Na malha cada PC alcança os outros por vários caminhos. Um cabo a menos não deixa ninguém sem rede.',
      }
    }
    return {
      status: 'correct',
      title: 'Corte sem vítimas!',
      text: 'Você cortou um trecho da ponta do barramento. Nenhum PC dependia dele, então os 5 continuam conectados. Mesmo assim, o backbone segue sendo um ponto único de falha.',
    }
  }

  if (topology.id === 'estrela') {
    if (cutNodes.has('sw')) {
      return {
        status: 'wrong',
        title: `${state.offline.length} PCs sem rede`,
        text: `Você derrubou o switch central. Como todo PC se conecta a ele, ${formatList(offlineLabels)} ficaram sem rede. Na estrela, o switch é o ponto único de falha.`,
      }
    }
    return {
      status: 'wrong',
      title: `${state.offline.length} PC${state.offline.length > 1 ? 's' : ''} sem rede`,
      text: `Na estrela cada PC tem um cabo dedicado ao switch. ${formatList(offlineLabels)} ${state.offline.length > 1 ? 'ficaram' : 'ficou'} sem conexão; os outros ${state.online.size} continuam online.`,
    }
  }

  if (topology.id === 'barramento') {
    const backboneCut = topology.links.some((link) => link.kind === 'backbone' && cutLinks.has(link.id))
    if (!backboneCut) {
      return {
        status: 'wrong',
        title: `${state.offline.length} PC${state.offline.length > 1 ? 's' : ''} sem rede`,
        text: `O cabo de derivação é exclusivo de um PC. Apenas ${formatList(offlineLabels)} perdeu a conexão; o backbone e os outros ${state.online.size} PCs seguem funcionando.`,
      }
    }
    return {
      status: 'wrong',
      title: `${state.offline.length} PCs sem rede`,
      text: `O barramento é um único cabo compartilhado: o corte dividiu a rede em dois trechos separados. ${formatList(offlineLabels)} ficaram sem caminho até o restante da rede.`,
    }
  }

  if (topology.id === 'anel') {
    return {
      status: 'wrong',
      title: `${state.offline.length} PCs sem rede`,
      text: `Com dois ou mais cortes o anel se parte em trechos separados. ${formatList(offlineLabels)} ficaram no trecho menor e não têm caminho alternativo para o resto da rede.`,
    }
  }

  if (state.offline.length === 1) {
    return {
      status: 'wrong',
      title: '1 PC sem rede',
      text: `Na malha, derrubar um PC tira apenas ele da rede: ${formatList(offlineLabels)}. Os outros ${state.online.size} continuam conversando por rotas alternativas.`,
    }
  }

  return {
    status: 'wrong',
    title: `${state.offline.length} PCs sem rede`,
    text: `Você derrubou ${formatList(offlineLabels)}. Mesmo na malha, um PC desligado fica fora da rede; os outros ${state.online.size} continuam conectados entre si por caminhos alternativos.`,
  }
}
