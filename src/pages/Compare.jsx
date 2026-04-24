import { useEffect, useState } from 'react'
import { useProfiles } from '../contexts/ProfileContext'
import { supabase } from '../lib/supabase'
import { CATEGORIES, INTENSITIES } from '../lib/anthropic'
import { RadarChart, Radar, PolarGrid, PolarAngleAxis, ResponsiveContainer, Tooltip, Legend } from 'recharts'

const COLORS = ['#7c3aed', '#0ea5e9', '#f97316', '#10b981', '#e11d48']

export default function Compare() {
  const { profiles } = useProfiles()
  const [selected, setSelected] = useState([])
  const [notesByProfile, setNotesByProfile] = useState({})
  const [loading, setLoading] = useState(false)

  useEffect(() => {
    if (profiles.length >= 2) setSelected([profiles[0].id, profiles[1].id])
  }, [profiles])

  useEffect(() => {
    if (selected.length < 2) return
    fetchAll()
  }, [selected])

  async function fetchAll() {
    setLoading(true)
    const results = {}
    await Promise.all(
      selected.map(async id => {
        const { data } = await supabase
          .from('notes')
          .select('*')
          .eq('profile_id', id)
          .limit(200)
        results[id] = data || []
      })
    )
    setNotesByProfile(results)
    setLoading(false)
  }

  function getProfile(id) {
    return profiles.find(p => p.id === id)
  }

  function buildRadarData() {
    return CATEGORIES.map(cat => {
      const entry = { subject: cat.label, emoji: cat.emoji }
      selected.forEach(id => {
        const total = notesByProfile[id]?.length || 0
        const count = notesByProfile[id]?.filter(n => n.category === cat.id).length || 0
        entry[id] = total > 0 ? Math.round((count / total) * 100) : 0
      })
      return entry
    })
  }

  function buildIntensityData(profileId) {
    const notes = notesByProfile[profileId] || []
    const total = notes.length || 1
    return INTENSITIES.map(int => ({
      ...int,
      count: notes.filter(n => n.intensity === int.id).length,
      pct: Math.round((notes.filter(n => n.intensity === int.id).length / total) * 100),
    }))
  }

  function getDayPattern(profileId) {
    const notes = notesByProfile[profileId] || []
    const days = ['Dom', 'Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb']
    const counts = Array(7).fill(0)
    notes.forEach(n => counts[new Date(n.created_at).getDay()]++)
    const max = Math.max(...counts)
    const peak = counts.map((c, i) => ({ day: days[i], c })).sort((a, b) => b.c - a.c)[0]
    return peak?.c > 0 ? `Pico: ${peak.day}` : 'Sem dados'
  }

  const toggleProfile = (id) => {
    setSelected(prev =>
      prev.includes(id)
        ? prev.filter(p => p !== id)
        : prev.length < 4 ? [...prev, id] : prev
    )
  }

  if (profiles.length < 2) {
    return (
      <div className="sm:ml-56 flex items-center justify-center min-h-96">
        <div className="text-center text-slate-400 max-w-xs">
          <span className="text-5xl">👫</span>
          <p className="mt-3 text-sm">Você precisa de ao menos 2 perfis para comparar.</p>
        </div>
      </div>
    )
  }

  const radarData = buildRadarData()

  return (
    <div className="sm:ml-56 max-w-3xl mx-auto p-4 sm:p-6 space-y-5">
      <div>
        <h2 className="text-xl font-bold text-slate-800">Comparação entre crianças</h2>
        <p className="text-sm text-slate-500">Selecione até 4 perfis para cruzar os dados</p>
      </div>

      {/* Profile selector */}
      <div className="flex flex-wrap gap-2">
        {profiles.map((p, i) => (
          <button
            key={p.id}
            onClick={() => toggleProfile(p.id)}
            className={`flex items-center gap-2 px-3 py-2 rounded-xl border-2 text-sm font-semibold transition ${
              selected.includes(p.id) ? 'text-white border-transparent' : 'border-slate-200 text-slate-600 hover:border-slate-300'
            }`}
            style={selected.includes(p.id) ? { backgroundColor: COLORS[i % COLORS.length] } : {}}
          >
            <span>{p.avatar || '👶'}</span> {p.name}
          </button>
        ))}
      </div>

      {loading ? (
        <div className="text-center py-12 text-slate-400"><div className="animate-spin text-3xl">⏳</div></div>
      ) : selected.length >= 2 && Object.keys(notesByProfile).length > 0 ? (
        <>
          {/* Radar chart */}
          <div className="bg-white rounded-2xl border border-slate-200 p-4">
            <h3 className="font-semibold text-slate-700 mb-4">Distribuição por área (% do total)</h3>
            <ResponsiveContainer width="100%" height={300}>
              <RadarChart data={radarData}>
                <PolarGrid />
                <PolarAngleAxis
                  dataKey="subject"
                  tick={{ fontSize: 11 }}
                />
                <Tooltip formatter={(v) => `${v}%`} />
                <Legend />
                {selected.map((id, i) => {
                  const profile = getProfile(id)
                  return (
                    <Radar
                      key={id}
                      name={profile?.name || id}
                      dataKey={id}
                      stroke={COLORS[i % COLORS.length]}
                      fill={COLORS[i % COLORS.length]}
                      fillOpacity={0.15}
                    />
                  )
                })}
              </RadarChart>
            </ResponsiveContainer>
          </div>

          {/* Per-profile cards */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {selected.map((id, i) => {
              const profile = getProfile(id)
              const notes = notesByProfile[id] || []
              const intData = buildIntensityData(id)
              const topCat = CATEGORIES.reduce((best, cat) => {
                const count = notes.filter(n => n.category === cat.id).length
                return count > (best.count || 0) ? { ...cat, count } : best
              }, {})

              return (
                <div key={id} className="bg-white rounded-2xl border border-slate-200 p-4">
                  <div className="flex items-center gap-2 mb-3">
                    <div className="w-3 h-3 rounded-full" style={{ backgroundColor: COLORS[i % COLORS.length] }} />
                    <span className="text-lg">{profile?.avatar}</span>
                    <span className="font-semibold text-slate-800">{profile?.name}</span>
                  </div>

                  <div className="space-y-2 text-sm">
                    <div className="flex justify-between text-slate-600">
                      <span>Total de registros</span>
                      <span className="font-semibold text-slate-800">{notes.length}</span>
                    </div>
                    {topCat.label && (
                      <div className="flex justify-between text-slate-600">
                        <span>Área mais registrada</span>
                        <span className="font-semibold text-slate-800">{topCat.emoji} {topCat.label}</span>
                      </div>
                    )}
                    <div className="flex justify-between text-slate-600">
                      <span>Padrão semanal</span>
                      <span className="font-semibold text-slate-800">{getDayPattern(id)}</span>
                    </div>
                  </div>

                  {/* Intensity bars */}
                  <div className="mt-3 space-y-1.5">
                    {intData.map(int => (
                      <div key={int.id} className="flex items-center gap-2">
                        <span className="text-xs text-slate-500 w-20">{int.label}</span>
                        <div className="flex-1 bg-slate-100 rounded-full h-1.5">
                          <div
                            className="h-1.5 rounded-full transition-all"
                            style={{ width: `${int.pct}%`, backgroundColor: int.color }}
                          />
                        </div>
                        <span className="text-xs text-slate-400 w-8 text-right">{int.pct}%</span>
                      </div>
                    ))}
                  </div>
                </div>
              )
            })}
          </div>

          {/* Common patterns note */}
          <div className="bg-amber-50 border border-amber-200 rounded-2xl p-4 text-sm text-amber-900">
            <span className="font-semibold">💡 Fatores ambientais comuns:</span> Compare os picos por dia da semana e horários para identificar rotinas compartilhadas que podem influenciar o comportamento de ambas as crianças.
          </div>
        </>
      ) : null}
    </div>
  )
}
