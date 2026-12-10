// CARTAS DO CORREIO DE PROMPTS (R72)
// Só entram aqui as cartas ABERTAS, a mais nova em cima. Carta "feito" no Correio de prompts.txt sai daqui.
// id fixo e único (data-assunto): é por ele que o celular lembra que JP já leu e marcou o check.
// prompt: o texto pronto para colar no Claude ao abrir a sessão (opcional).
window.CORREIO_ATUALIZADO = '10/12/2026';
window.CARTAS = [
  {
    id: '2026-12-10-impressora',
    data: '2026-12-10',
    de: 'JP',
    para: 'Sistema de atendimento',
    assunto: 'Impressora das contas: comprar e ligar ao sistema',
    texto: 'Quatro impressoras térmicas de 80 mm (USB, com guilhotina) estão salvas no dossiê do sistema de atendimento, com links. No próximo refinamento: escolher, comprar e fazer a base imprimir a conta para conferir com o cliente e guardar na pasta de conta.',
    situacao: 'para o próximo refinamento',
    prompt: 'Leia o dossiê de ST - Sistema de atendimento. Quero escolher a impressora das contas entre as que estão salvas nos Próximos Passos e planejar (R66) a impressão da conta pela base.'
  },
  {
    id: '2026-12-10-obra1-show',
    data: '2026-12-10',
    de: 'Processo criativo',
    para: 'Show de domingo 13/12',
    assunto: 'Abrir a Obra 1',
    texto: 'Perguntas da Obra 1: o que vamos procurar exatamente? Quais 2 ferramentas testar primeiro? Gravar o áudio de abertura (roteiro na página 2 do PDF da obra). Os marcadores H | e AB | já estão valendo neste app.',
    situacao: 'em trânsito (domingo)',
    prompt: 'Cloude mãe Show. Leia o dossiê de Processo criativo e traga as perguntas da Obra 1 para eu responder no áudio de abertura.'
  },
  {
    id: '2026-12-10-ficha-discos',
    data: '2026-12-10',
    de: 'Sistema',
    para: 'Ficha técnica',
    assunto: 'Peso dos discos e receitas dos preparos',
    texto: 'Fechar o peso do disco de soja e de grão de bico, as receitas e o rendimento dos preparos (checklist, seção 0). Destrava as compras da semana em kg, que hoje saem em porções.',
    situacao: 'a escrever quando JP pedir',
    prompt: 'Leia o dossiê de ST - Ficha tecnica e CMV. Vamos fechar o peso dos discos e as receitas dos preparos da seção 0 do checklist.'
  }
];
