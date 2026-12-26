const clock = (date, language) =>
  date.toLocaleTimeString(language, { hour: '2-digit', minute: '2-digit' })

export const texts = {
  pt: {
    title: 'Ache um dev descrevendo o que ele faz',
    intro:
      'Escreva uma frase. A busca compara o sentido dela com o perfil e os projetos de cada pessoa, e não só as palavras.',
    otherLanguage: 'English',
    how: 'Como procurar',
    bySentence: 'Por frase',
    byUser: 'Por usuário',
    sentenceLabel: 'Quem você procura?',
    sentenceHint: 'Em inglês funciona melhor: o modelo aprendeu nesse idioma.',
    userLabel: 'Usuário do GitHub',
    search: 'Buscar',
    try: 'Experimente:',
    searching: 'Procurando…',
    waking: 'O servidor estava dormindo e está acordando. Na primeira busca pode levar um ou dois minutos.',
    found: (total) =>
      total === 1 ? '1 perfil chegou perto' : `${total} perfis, do mais próximo ao mais distante`,
    nothing: 'Nenhum perfil da amostra chegou perto dessa frase. Tente descrever de outro jeito.',
    foundUser: (name) => `Perfil de ${name}`,
    closeness: (part) => `Proximidade: ${part}% do primeiro resultado`,
    closest: 'mais próximo',
    projects: 'Projetos:',
    latestProjects: 'Últimos projetos',
    noProjects: 'Nenhum projeto público.',
    openOnGitHub: 'Abrir no GitHub',
    tryAgain: 'Tentar de novo',
    limit: (retryAt) =>
      `O GitHub limitou as consultas da sua internet. Tente de novo ${retryAt ? `às ${clock(retryAt, 'pt-BR')}` : 'daqui a pouco'}.`,
    errors: {
      tooShort: 'Escreva pelo menos três letras.',
      notFound: 'Esse usuário não existe no GitHub.',
      offline: 'Não deu para falar com o servidor. Confira a sua internet.',
      unavailable: 'O servidor não respondeu direito. Tente de novo em um minuto.',
    },
    sample:
      'A busca por frase olha uma amostra de dez perfis públicos. É a demonstração de uma ideia, e não um banco de talentos.',
    madeBy: 'Feito por',
    code: 'Código:',
    codeOfApi: 'API',
    codeOfScreen: 'tela',
  },
  en: {
    title: 'Find a developer by describing what they do',
    intro:
      "Write a sentence. The search compares its meaning with each person's profile and projects, and not only the words.",
    otherLanguage: 'Português',
    how: 'How to search',
    bySentence: 'By sentence',
    byUser: 'By username',
    sentenceLabel: 'Who are you looking for?',
    sentenceHint: 'Works best in English, the language the model learned from.',
    userLabel: 'GitHub username',
    search: 'Search',
    try: 'Try:',
    searching: 'Searching…',
    waking: 'The server was asleep and is waking up. The first search can take a minute or two.',
    found: (total) =>
      total === 1 ? '1 profile came close' : `${total} profiles, from the closest to the farthest`,
    nothing: 'No profile in the sample came close to this sentence. Try describing it another way.',
    foundUser: (name) => `Profile of ${name}`,
    closeness: (part) => `Closeness: ${part}% of the first result`,
    closest: 'closest',
    projects: 'Projects:',
    latestProjects: 'Latest projects',
    noProjects: 'No public projects.',
    openOnGitHub: 'Open on GitHub',
    tryAgain: 'Try again',
    limit: (retryAt) =>
      `GitHub is limiting requests from your network. Try again ${retryAt ? `at ${clock(retryAt, 'en-US')}` : 'in a while'}.`,
    errors: {
      tooShort: 'Write at least three letters.',
      notFound: 'This user does not exist on GitHub.',
      offline: "Couldn't reach the server. Check your connection.",
      unavailable: "The server didn't answer properly. Try again in a minute.",
    },
    sample:
      'The search by sentence looks at a sample of ten public profiles. It demonstrates an idea, and it is not a talent database.',
    madeBy: 'Made by',
    code: 'Code:',
    codeOfApi: 'API',
    codeOfScreen: 'screen',
  },
}

// The ones that show the idea best with the current sample.
export const examples = [
  'deep learning and neural networks',
  'someone who teaches React and CSS',
  'PHP framework maintainer',
]
