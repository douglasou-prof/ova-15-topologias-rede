import { getTopology, type TopologyId } from './topologies'

export type ChallengeMessage = { status: 'correct' | 'wrong' | 'info'; title: string; text: string }

export type ChallengeState = {
  cutNodes: string[]
  cutLinks: string[]
  answer: number | null
  attempts: number
  solved: boolean
  revealed: boolean
  message: ChallengeMessage | null
}

export type Scenario = {
  id: string
  topology: TopologyId
  title: string
  task: string
  targets: { nodes: string[]; links: string[] }
  targetLabels: string[]
  answer: number
  hint: string
  explanation: string
}

export const SCENARIOS: Scenario[] = [
  {
    id: 'estrela-cabo',
    topology: 'estrela',
    title: 'Cabo rompido na estrela',
    task: 'Corte o cabo que liga o PC 3 ao switch central.',
    targets: { nodes: [], links: ['s-p3'] },
    targetLabels: ['Cabo entre PC 3 e o switch'],
    answer: 1,
    hint: 'Na estrela cada PC tem um cabo só para ele. Quantos PCs dependem desse cabo?',
    explanation:
      'O corte derrubou só o PC 3: na estrela, cada PC tem um cabo dedicado ao switch, então os outros 4 continuam conectados normalmente.',
  },
  {
    id: 'estrela-switch',
    topology: 'estrela',
    title: 'O switch apagou',
    task: 'Desligue o switch central clicando nele.',
    targets: { nodes: ['sw'], links: [] },
    targetLabels: ['Switch central'],
    answer: 5,
    hint: 'Por onde passa todo o tráfego da estrela? Se ele parar, quem conversa com quem?',
    explanation:
      'O switch é o ponto único de falha da estrela: sem ele, nenhum PC encontra os outros. Os 5 PCs ficam sem rede, mesmo com todos os cabos intactos.',
  },
  {
    id: 'barramento-meio',
    topology: 'barramento',
    title: 'Corte no meio do barramento',
    task: 'Corte o trecho do backbone entre o PC 2 e o PC 3.',
    targets: { nodes: [], links: ['b-s2'] },
    targetLabels: ['Trecho do backbone entre PC 2 e PC 3'],
    answer: 2,
    hint: 'O corte divide o cabo em dois lados. Conte os PCs do lado menor: eles ficam sem o resto da rede.',
    explanation:
      'O barramento é um único cabo compartilhado. O corte separa {PC 1, PC 2} de {PC 3, PC 4, PC 5}: o trecho maior continua funcionando e os 2 PCs do trecho menor ficam sem rede.',
  },
  {
    id: 'barramento-derivacao',
    topology: 'barramento',
    title: 'Derivação rompida',
    task: 'Corte o cabo de derivação do PC 4.',
    targets: { nodes: [], links: ['b-d4'] },
    targetLabels: ['Cabo de derivação do PC 4'],
    answer: 1,
    hint: 'A derivação liga um único PC ao backbone. O resto do cabo continua inteiro?',
    explanation:
      'A derivação é exclusiva do PC 4: só ele perde a conexão. O backbone e os outros 4 PCs continuam se comunicando.',
  },
  {
    id: 'anel-um-corte',
    topology: 'anel',
    title: 'Um corte no anel',
    task: 'Corte o cabo entre o PC 1 e o PC 2.',
    targets: { nodes: [], links: ['r-l1'] },
    targetLabels: ['Cabo entre PC 1 e PC 2'],
    answer: 0,
    hint: 'O anel é fechado. Se um lado do cabo falhar, ainda existe o outro caminho até o vizinho?',
    explanation:
      'Com um único corte o anel vira uma linha, mas continua todo ligado: o PC 1 chega ao PC 2 pelo outro lado do círculo. Nenhum PC fica sem rede.',
  },
  {
    id: 'anel-dois-cortes',
    topology: 'anel',
    title: 'Dois cortes no anel',
    task: 'Corte os cabos entre PC 1–PC 2 e entre PC 3–PC 4.',
    targets: { nodes: [], links: ['r-l1', 'r-l3'] },
    targetLabels: ['Cabo entre PC 1 e PC 2', 'Cabo entre PC 3 e PC 4'],
    answer: 2,
    hint: 'Dois cortes criam dois trechos separados. Conte os PCs do trecho menor.',
    explanation:
      'Dois cortes partem o anel em dois trechos. O PC 2 e o PC 3 ficam isolados no trecho menor, sem caminho alternativo: 2 PCs sem rede.',
  },
  {
    id: 'malha-cabo',
    topology: 'malha',
    title: 'Cabo perdido na malha',
    task: 'Corte o cabo entre o PC 1 e o PC 2.',
    targets: { nodes: [], links: ['m-l1-2'] },
    targetLabels: ['Cabo entre PC 1 e PC 2'],
    answer: 0,
    hint: 'Na malha completa cada PC tem caminho direto para todos. O PC 1 ainda alcança o PC 2 por outros PCs?',
    explanation:
      'Na malha o PC 1 ainda chega ao PC 2 por caminhos alternativos (passando pelo PC 3, pelo PC 4 ou pelo PC 5). Ninguém fica sem rede.',
  },
  {
    id: 'malha-pc',
    topology: 'malha',
    title: 'PC desligado na malha',
    task: 'Desligue o PC 4 clicando nele.',
    targets: { nodes: ['p4'], links: [] },
    targetLabels: ['PC 4'],
    answer: 1,
    hint: 'O PC desligado conta como sem rede? E os outros, continuam ligados entre si?',
    explanation:
      'O PC 4 desligado sai da rede, mas os outros 4 PCs continuam conectados entre si pelas rotas alternativas da malha.',
  },
]

export function initialChallengeProgress(): Record<string, ChallengeState> {
  return Object.fromEntries(
    SCENARIOS.map((scenario) => [
      scenario.id,
      { cutNodes: [], cutLinks: [], answer: null, attempts: 0, solved: false, revealed: false, message: null },
    ]),
  )
}

export function describeCut(topologyId: TopologyId, nodes: string[], links: string[]): string {
  const topology = getTopology(topologyId)
  const parts = [
    ...links.map((id) => topology.links.find((link) => link.id === id)?.label ?? id),
    ...nodes.map((id) => topology.nodes.find((node) => node.id === id)?.label ?? id),
  ]
  return parts.join(' + ')
}
