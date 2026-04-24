const ANTHROPIC_API_KEY = import.meta.env.VITE_ANTHROPIC_API_KEY

export const CATEGORIES = [
  { id: 'regulacao_emocional', label: 'Regulação Emocional', color: '#f97316', emoji: '💛' },
  { id: 'atencao', label: 'Atenção', color: '#3b82f6', emoji: '🧠' },
  { id: 'linguagem', label: 'Linguagem', color: '#8b5cf6', emoji: '💬' },
  { id: 'interacao_social', label: 'Interação Social', color: '#10b981', emoji: '🤝' },
  { id: 'sono', label: 'Sono', color: '#6366f1', emoji: '🌙' },
]

export const INTENSITIES = [
  { id: 'leve', label: 'Leve', color: '#86efac' },
  { id: 'moderado', label: 'Moderado', color: '#fde68a' },
  { id: 'intenso', label: 'Intenso', color: '#fca5a5' },
]

export async function categorizeNote(text) {
  const response = await fetch('https://api.anthropic.com/v1/messages', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'x-api-key': ANTHROPIC_API_KEY,
      'anthropic-version': '2023-06-01',
      'anthropic-dangerous-direct-browser-access': 'true',
    },
    body: JSON.stringify({
      model: 'claude-haiku-4-5-20251001',
      max_tokens: 256,
      system: `Você é um especialista em desenvolvimento infantil e neuropsicologia.
Analise o relato de um pai/mãe sobre um episódio do filho e responda SOMENTE com JSON válido no formato:
{"category": "<categoria>", "intensity": "<intensidade>"}

Categorias possíveis (escolha a mais relevante):
- regulacao_emocional: birras, choros, frustração, impulsividade, dificuldade de se acalmar
- atencao: dificuldade de foco, hiperatividade, distração, persistência em tarefas
- linguagem: fala, vocabulário, compreensão, comunicação verbal/não verbal
- interacao_social: brincadeira com outras crianças, empatia, contato visual, socialização
- sono: dificuldade para dormir, acordar à noite, rotina de sono, agitação noturna

Intensidades:
- leve: episódio breve, pouco impacto na rotina
- moderado: impacto moderado, exigiu atenção dos pais
- intenso: episódio prolongado ou muito difícil de manejar`,
      messages: [{ role: 'user', content: text }],
    }),
  })

  if (!response.ok) {
    const err = await response.json().catch(() => ({}))
    throw new Error(err.error?.message || 'Erro ao categorizar')
  }

  const data = await response.json()
  const raw = data.content[0].text.trim()
  const jsonMatch = raw.match(/\{[\s\S]*\}/)
  if (!jsonMatch) throw new Error('Resposta inválida da IA')
  return JSON.parse(jsonMatch[0])
}

export async function generateInsight(notes, childName) {
  if (notes.length === 0) return null

  const summary = notes
    .slice(0, 60)
    .map(n => `[${n.category}/${n.intensity} - ${new Date(n.created_at).toLocaleDateString('pt-BR')}]: ${n.text}`)
    .join('\n')

  const response = await fetch('https://api.anthropic.com/v1/messages', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'x-api-key': ANTHROPIC_API_KEY,
      'anthropic-version': '2023-06-01',
      'anthropic-dangerous-direct-browser-access': 'true',
    },
    body: JSON.stringify({
      model: 'claude-haiku-4-5-20251001',
      max_tokens: 512,
      system: `Você é um especialista em desenvolvimento infantil. Analise os registros abaixo sobre ${childName} e identifique padrões, correlações e insights relevantes para os pais. Seja empático, claro e objetivo. Responda em português, em até 4 parágrafos curtos. Não use markdown.`,
      messages: [{ role: 'user', content: summary }],
    }),
  })

  if (!response.ok) throw new Error('Erro ao gerar insight')
  const data = await response.json()
  return data.content[0].text.trim()
}

export async function generateClinicalReport(notes, child, period) {
  const summary = notes
    .slice(0, 80)
    .map(n => `[${n.category}/${n.intensity} - ${new Date(n.created_at).toLocaleDateString('pt-BR')}]: ${n.text}`)
    .join('\n')

  const age = child.birthdate
    ? Math.floor((Date.now() - new Date(child.birthdate)) / (365.25 * 24 * 3600 * 1000))
    : null

  const response = await fetch('https://api.anthropic.com/v1/messages', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'x-api-key': ANTHROPIC_API_KEY,
      'anthropic-version': '2023-06-01',
      'anthropic-dangerous-direct-browser-access': 'true',
    },
    body: JSON.stringify({
      model: 'claude-sonnet-4-6',
      max_tokens: 1024,
      system: `Você é um especialista em neuropsicologia do desenvolvimento infantil. Elabore um relatório pré-consulta em linguagem clínica e objetiva, adequado para ser lido por profissionais de saúde (neuropediatra, psicólogo, fonoaudiólogo). O relatório deve conter: 1) Identificação (nome, idade), 2) Período observado, 3) Áreas de desenvolvimento monitoradas, 4) Síntese das observações por área, 5) Frequência e intensidade dos episódios, 6) Padrões identificados. Use linguagem técnica apropriada. Responda em português.`,
      messages: [
        {
          role: 'user',
          content: `Criança: ${child.name}${age ? `, ${age} anos` : ''}\nPeríodo: ${period}\n\nRegistros:\n${summary}`,
        },
      ],
    }),
  })

  if (!response.ok) throw new Error('Erro ao gerar relatório')
  const data = await response.json()
  return data.content[0].text.trim()
}
