import { useEffect, useState, useCallback } from 'react'
import { useProfiles } from '../contexts/ProfileContext'
import { supabase } from '../lib/supabase'
import { CATEGORIES, generateInsight } from '../lib/anthropic'
import { BarChart, Bar, XAxis, YAxis, Tooltip, Legend, ResponsiveContainer } from 'recharts'
import { Sparkles, RefreshCw } from 'lucide-react'

const DAYS = ['Dom', 'Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb']

function buildChartData(notes) {
  const map = {}
  DAYS.forEach(d => { map[d] = { day: d } })
  CATEGORIES.forEach(cat => DAYS.forEach(d => { map[d][cat.id] = 0 }))

  notes.forEach(note => {
    const day = DAYS[new Date(note.created_at).getDay()]
    if (map[day] && note.category) map[day][note.category]++
  })

  return DAYS.map(d => map[d])
}

export default function Patterns() {
  const { activeProfile } = useProfiles()
  const [notes, setNotes] = useState([])
  const [loading, setLoading] = useState(false)
  const [insight, setInsight] = useState('')
  const [insightLoading, setInsightLoading] = useState(false)
  const [insightError, setInsightError] = useState('')
  const [activeCategories, setActiveCategories] = useState(CATEGORIES.map(c => c.id))

  useEffect(() => {
    if (!activeProfile) return
    fetchNotes()
  }, [activeProfile])

  async function fetchNotes() {
    setLoading(true)
    const { data } = await supabase
      .from('notes')
      .select('*')
      .eq('profile_id', activeProfile.id)
      .order('created_at', { ascending: false })
      .limit(200)
    setNotes(data || [])
    setLoading(false)
  }

  const handleGenerateInsight = useCallback(async () => {
    if (!notes.length) return
    setInsightLoading(true)
    setInsightError('')
    try {
      const text = await generateInsight(notes, activeProfile.name)
      setInsight(text)

      // Cache insight in DB
      await supabase.from('insights').upsert({
        profile_id: activeProfile.id,
        text,
        generated_at: new Date().toISOString(),
      }, { onConflict: 'profile_id' })
    } catch (err) {
      setInsightError('Erro ao gerar insight: ' + err.message)
    } finally {
      setInsightLoading(false)
    }
  }, [notes, activeProfile])

  useEffect(() => {
    if (!activeProfile) return
    // Load cached insight
    supabase
      .from('insights')
      .select('text')
      .eq('profile_id', activeProfile.id)
      .maybeSingle()
      .then(({ data }) => { if (data?.text) setInsight(data.text) })
  }, [activeProfile])

  const toggleCategory = (id) => {
    setActiveCategories(prev =>
      prev.includes(id) ? prev.filter(c => c !== id) : [...prev, id]
    )
  }

  const chartData = buildChartData(notes)
  const totalByCategory = CATEGORIES.map(cat => ({
    ...cat,
    total: notes.filter(n => n.category === cat.id).length,
  })).sort((a, b) => b.total - a.total)

  if (!activeProfile) {
    return (
      <div className="sm:ml-56 flex items-center justify-center min-h-96">
        <div className="text-center text-slate-400">
          <span className="text-5xl">📊</span>
          <p className="mt-3">Selecione um perfil para ver os padrões.</p>
        </div>
      </div>
    )
  }

  return (
    <div className="sm:ml-56 max-w-3xl mx-auto p-4 sm:p-6 space-y-5">
      <div>
        <h2 className="text-xl font-bold text-slate-800">Padrões</h2>
        <p className="text-sm text-slate-500">{activeProfile.name} · {notes.length} registros analisados</p>
      </div>

      {loading ? (
        <div className="text-center py-12 text-slate-400">
          <div className="animate-spin text-3xl">⏳</div>
        </div>
      ) : notes.length === 0 ? (
        <div className="text-center py-16 text-slate-400">
          <span className="text-5xl">📊</span>
          <p className="mt-3 text-sm">Sem registros suficientes para exibir padrões.</p>
        </div>
      ) : (
        <>
          {/* Totals */}
          <div className="grid grid-cols-2 sm:grid-cols-5 gap-2">
            {totalByCategory.map(cat => (
              <div key={cat.id} className="bg-white rounded-2xl border border-slate-200 p-3 text-center">
                <span className="text-2xl">{cat.emoji}</span>
                <p className="text-xl font-bold text-slate-800 mt-1">{cat.total}</p>
                <p className="text-xs text-slate-500 leading-tight">{cat.label}</p>
              </div>
            ))}
          </div>

          {/* Chart */}
          <div className="bg-white rounded-2xl border border-slate-200 p-4">
            <div className="flex items-center justify-between mb-4">
              <h3 className="font-semibold text-slate-700">Episódios por dia da semana</h3>
            </div>

            {/* Category filter */}
            <div className="flex flex-wrap gap-1.5 mb-4">
              {CATEGORIES.map(cat => (
                <button
                  key={cat.id}
                  onClick={() => toggleCategory(cat.id)}
                  className={`flex items-center gap-1 text-xs font-semibold px-2.5 py-1 rounded-full transition ${
                    activeCategories.includes(cat.id) ? 'text-white' : 'bg-slate-100 text-slate-400'
                  }`}
                  style={activeCategories.includes(cat.id) ? { backgroundColor: cat.color } : {}}
                >
                  {cat.emoji} {cat.label}
                </button>
              ))}
            </div>

            <ResponsiveContainer width="100%" height={260}>
              <BarChart data={chartData} margin={{ top: 0, right: 0, left: -20, bottom: 0 }}>
                <XAxis dataKey="day" tick={{ fontSize: 12 }} />
                <YAxis tick={{ fontSize: 12 }} allowDecimals={false} />
                <Tooltip
                  formatter={(value, name) => {
                    const cat = CATEGORIES.find(c => c.id === name)
                    return [value, cat ? `${cat.emoji} ${cat.label}` : name]
                  }}
                />
                {CATEGORIES.filter(c => activeCategories.includes(c.id)).map(cat => (
                  <Bar key={cat.id} dataKey={cat.id} stackId="a" fill={cat.color} radius={[0, 0, 0, 0]} />
                ))}
              </BarChart>
            </ResponsiveContainer>
          </div>

          {/* AI Insight */}
          <div className="bg-indigo-50 border border-indigo-200 rounded-2xl p-5">
            <div className="flex items-center justify-between mb-3">
              <div className="flex items-center gap-2">
                <Sparkles size={18} className="text-indigo-600" />
                <h3 className="font-semibold text-indigo-900">Insight da IA</h3>
              </div>
              <button
                onClick={handleGenerateInsight}
                disabled={insightLoading}
                className="flex items-center gap-1.5 text-xs font-semibold text-indigo-600 hover:text-indigo-800 px-3 py-1.5 rounded-lg hover:bg-indigo-100 transition disabled:opacity-50"
              >
                <RefreshCw size={13} className={insightLoading ? 'animate-spin' : ''} />
                {insightLoading ? 'Analisando...' : insight ? 'Atualizar' : 'Gerar insight'}
              </button>
            </div>

            {insightError && <p className="text-red-600 text-sm">{insightError}</p>}

            {insight ? (
              <p className="text-sm text-indigo-900 leading-relaxed whitespace-pre-line">{insight}</p>
            ) : (
              <p className="text-sm text-indigo-600 italic">
                Clique em "Gerar insight" para que a IA analise os padrões dos registros de {activeProfile.name}.
              </p>
            )}
          </div>
        </>
      )}
    </div>
  )
}
