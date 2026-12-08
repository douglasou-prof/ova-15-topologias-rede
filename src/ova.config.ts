export type OvaConfig = {
  numero: number
  slug: string
  titulo: string
  tituloCurto: string
  subtitulo: string
  disciplina: string
  disciplinasVinculadas: string[]
  descricao: string
  objetivos: string[]
  publico: string
  categoria: string
  autor: {
    nome: string
    cargo: string
    instituicao: string
    campus: string
  }
  ano: number
  licencaConteudo: string
  licencaCodigo: string
  repoUrl: string
}

export const ovaConfig: OvaConfig = {
  numero: 15,
  slug: "ova-15-topologias-rede",
  titulo: "Simulador Interativo de Topologias de Rede",
  tituloCurto: "Topologias de Rede",
  subtitulo: "Corte cabos e nós para descobrir quem perde a conexão.",
  disciplina: "Redes de Computadores",
  disciplinasVinculadas: ["Redes de Computadores", "Infraestrutura de Redes"],
  descricao:
    "Comparador visual entre topologias estrela, barramento, anel e malha em que o estudante clica para cortar cabos ou nós e observa quais máquinas perdem comunicação.",
  objetivos: [
    "Comparar vantagens e desvantagens das topologias de rede.",
    "Relacionar topologia a tolerância a falhas.",
    "Identificar pontos únicos de falha.",
    "Justificar a escolha de topologia em cenários reais.",
  ],
  publico: 'Estudantes de 14 a 17 anos (Ensino Médio Técnico)',
  categoria: 'Produção Didático-Tecnológica / Objeto Virtual de Aprendizagem (OVA)',
  autor: {
    nome: "Douglas Barbosa Sousa",
    cargo: "Docente EBTT",
    instituicao: "Instituto Federal do Paraná (IFPR)",
    campus: "Campus Assis Chateaubriand",
  },
  ano: 2026,
  licencaConteudo: 'Creative Commons CC BY-NC-SA 4.0',
  licencaCodigo: 'MIT',
  repoUrl: "https://github.com/douglasou-prof/ova-15-topologias-rede",
}
