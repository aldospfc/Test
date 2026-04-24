import { useEffect, useState } from 'react'
import { useProfiles } from '../contexts/ProfileContext'
import { supabase } from '../lib/supabase'
import { CATEGORIES, INTENSITIES } from '../lib/anthropic'
import { Trash2, Filter, X } from 'lucide-react'

function CategoryBadge({ categoryId }) {
  const cat = CATEGORIES.find(c => c.id === categoryId)
  if (!cat) return null
  return (
    <span
      className="inline-flex items-center gap-1 text-xs font-semibold px-2 py-0.5 rounded-full text-white"
      style={{ backgroundColor: cat.color }}
    >
      {cat.emoji} {cat.label}
    </span>
  )
}

function IntensityBadge({ intensityId }) {
  const int = INTENSITIES.find(i => i.id === intensityId)
  if (!int) return null
  return (
    <span
      className="inline-flex items-center text-xs font-semibold px-2 py-0.5 rounded-full text-slate-700"
      style={{ backgroundColor: int.color }}
    >
      {int.label}
    </span>
  )
}

export default function History() {
  const { activeProfile } = useProfiles()
  const [notes, setNotes] = useState([])
  const [loading, setLoading] = useState(false)
  const [filterCategory, setFilterCategory] = useState('')
  const [filterIntensity, setFilterIntensity] = useState('')
  const [showFilters, setShowFilters] = useState(false)

  useEffect(() => {
    if (!activeProfile) return
    fetchNotes()
  }, [activeProfile, filterCategory, filterIntensity])

  async function fetchNotes() {
    setLoading(true)
    let query = supabase
      .from('notes')
      .select('*')
      .eq('profile_id', activeProfile.id)
      .order('created_at', { ascending: false })
      .limit(100)

    if (filterCategory) query = query.eq('category', filterCategory)
    if (filterIntensity) query = query.eq('intensity', filterIntensity)

    const { data, error } = await query
    if (!error) setNotes(data || [])
    setLoading(false)
  }

  async function deleteNote(id) {
    if (!confirm('Excluir este registro?')) return
    await supabase.from('notes').delete().eq('id', id)
    setNotes(prev => prev.filter(n => n.id !== id))
  }

  function formatDate(dateStr) {
    const d = new Date(dateStr)
    return d.toLocaleDateString('pt-BR', { day: '2-digit', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' })
  }

  const hasFilters = filterCategory || filterIntensity

  if (!activeProfile) {
    return (
      <div className="sm:ml-56 flex items-center justify-center min-h-96">
        <div className="text-center text-slate-400">
          <span className="text-5xl">👶</span>
          <p className="mt-3">Selecione um perfil para ver o histórico.</p>
        </div>
      </div>
    )
  }

  return (
    <div className="sm:ml-56 max-w-2xl mx-auto p-4 sm:p-6 space-y-5">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-xl font-bold text-slate-800">Histórico</h2>
          <p className="text-sm text-slate-500">{activeProfile.name} · {notes.length} registros</p>
        </div>
        <button
          onClick={() => setShowFilters(o => !o)}
          className={`flex items-center gap-2 text-sm font-semibold px-3 py-2 rounded-xl border transition ${hasFilters ? 'bg-violet-100 border-violet-300 text-violet-700' : 'bg-white border-slate-200 text-slate-600 hover:bg-slate-50'}`}
        >
          <Filter size={15} /> Filtros {hasFilters && `(${[filterCategory, filterIntensity].filter(Boolean).length})`}
        </button>
      </div>

      {showFilters && (
        <div className="bg-white rounded-2xl border border-slate-200 p-4 space-y-4">
          <div>
            <label className="block text-xs font-semibold text-slate-600 mb-2">Categoria</label>
            <div className="flex flex-wrap gap-2">
              {CATEGORIES.map(cat => (
                <button
                  key={cat.id}
                  onClick={() => setFilterCategory(filterCategory === cat.id ? '' : cat.id)}
                  className={`flex items-center gap-1 text-xs font-semibold px-3 py-1.5 rounded-full border-2 transition ${
                    filterCategory === cat.id ? 'text-white border-transparent' : 'border-slate-200 text-slate-600 hover:border-slate-300'
                  }`}
                  style={filterCategory === cat.id ? { backgroundColor: cat.color } : {}}
                >
                  {cat.emoji} {cat.label}
                </button>
              ))}
            </div>
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-600 mb-2">Intensidade</label>
            <div className="flex gap-2">
              {INTENSITIES.map(int => (
                <button
                  key={int.id}
                  onClick={() => setFilterIntensity(filterIntensity === int.id ? '' : int.id)}
                  className={`text-xs font-semibold px-3 py-1.5 rounded-full border-2 transition ${
                    filterIntensity === int.id ? 'border-current' : 'border-slate-200 text-slate-500'
                  }`}
                  style={filterIntensity === int.id ? { backgroundColor: int.color, borderColor: int.color, color: '#1e293b' } : {}}
                >
                  {int.label}
                </button>
              ))}
            </div>
          </div>
          {hasFilters && (
            <button
              onClick={() => { setFilterCategory(''); setFilterIntensity('') }}
              className="flex items-center gap-1 text-xs text-slate-400 hover:text-red-500"
            >
              <X size={12} /> Limpar filtros
            </button>
          )}
        </div>
      )}

      {loading && (
        <div className="text-center py-12 text-slate-400">
          <div className="animate-spin text-3xl">⏳</div>
          <p className="mt-2 text-sm">Carregando...</p>
        </div>
      )}

      {!loading && notes.length === 0 && (
        <div className="text-center py-16 text-slate-400">
          <span className="text-5xl">📝</span>
          <p className="mt-3 text-sm">Nenhum registro encontrado.</p>
        </div>
      )}

      <div className="space-y-3">
        {notes.map(note => (
          <div key={note.id} className="bg-white rounded-2xl border border-slate-200 p-4 group">
            <div className="flex items-start justify-between gap-3">
              <div className="flex-1 min-w-0">
                <div className="flex flex-wrap gap-1.5 mb-2">
                  <CategoryBadge categoryId={note.category} />
                  <IntensityBadge intensityId={note.intensity} />
                </div>
                <p className="text-sm text-slate-700 leading-relaxed">{note.text}</p>
                <p className="text-xs text-slate-400 mt-2">{formatDate(note.created_at)}</p>
              </div>
              <button
                onClick={() => deleteNote(note.id)}
                className="p-1.5 rounded-lg text-slate-300 hover:text-red-400 hover:bg-red-50 opacity-0 group-hover:opacity-100 transition"
              >
                <Trash2 size={15} />
              </button>
            </div>
          </div>
        ))}
      </div>
    </div>
  )
}
