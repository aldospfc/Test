import { useState } from 'react'
import { useProfiles } from '../contexts/ProfileContext'
import { useAuth } from '../contexts/AuthContext'
import { supabase } from '../lib/supabase'
import { categorizeNote, CATEGORIES, INTENSITIES } from '../lib/anthropic'
import { Sparkles, Send, Check } from 'lucide-react'

export default function Register() {
  const { activeProfile } = useProfiles()
  const { user } = useAuth()
  const [text, setText] = useState('')
  const [category, setCategory] = useState('')
  const [intensity, setIntensity] = useState('')
  const [categorizing, setCategorizing] = useState(false)
  const [saving, setSaving] = useState(false)
  const [saved, setSaved] = useState(false)
  const [aiSuggestion, setAiSuggestion] = useState(null)
  const [error, setError] = useState('')

  async function handleCategorize() {
    if (!text.trim()) return
    setCategorizing(true)
    setError('')
    setAiSuggestion(null)
    try {
      const result = await categorizeNote(text)
      setAiSuggestion(result)
      setCategory(result.category)
      setIntensity(result.intensity)
    } catch (err) {
      setError('Erro ao categorizar: ' + err.message)
    } finally {
      setCategorizing(false)
    }
  }

  async function handleSave() {
    if (!text.trim() || !category || !intensity || !activeProfile) return
    setSaving(true)
    setError('')
    try {
      const { error: dbError } = await supabase.from('notes').insert({
        profile_id: activeProfile.id,
        user_id: user.id,
        text: text.trim(),
        category,
        intensity,
      })
      if (dbError) throw dbError
      setSaved(true)
      setText('')
      setCategory('')
      setIntensity('')
      setAiSuggestion(null)
      setTimeout(() => setSaved(false), 3000)
    } catch (err) {
      setError('Erro ao salvar: ' + err.message)
    } finally {
      setSaving(false)
    }
  }

  if (!activeProfile) {
    return (
      <div className="sm:ml-56 flex items-center justify-center min-h-96">
        <div className="text-center text-slate-400">
          <span className="text-5xl">👶</span>
          <p className="mt-3">Selecione ou crie um perfil para continuar.</p>
        </div>
      </div>
    )
  }

  return (
    <div className="sm:ml-56 max-w-2xl mx-auto p-4 sm:p-6 space-y-5">
      <div className="flex items-center gap-3">
        <span className="text-3xl">{activeProfile.avatar || '👶'}</span>
        <div>
          <h2 className="text-xl font-bold text-slate-800">Novo registro</h2>
          <p className="text-sm text-slate-500">{activeProfile.name}</p>
        </div>
      </div>

      {saved && (
        <div className="bg-green-50 border border-green-200 rounded-xl px-4 py-3 flex items-center gap-2 text-green-700 text-sm font-medium">
          <Check size={16} /> Registro salvo com sucesso!
        </div>
      )}

      {/* Text input */}
      <div className="bg-white rounded-2xl border border-slate-200 p-4 space-y-3">
        <label className="block text-sm font-semibold text-slate-700">
          Descreva o episódio com suas próprias palavras
        </label>
        <textarea
          value={text}
          onChange={e => { setText(e.target.value); setSaved(false) }}
          placeholder="Ex: Hoje ao chegar da escola, João teve uma crise intensa de choro por mais de 20 minutos quando lhe pedi para guardar os brinquedos. Não consegui acalmá-lo com palavras..."
          rows={5}
          className="w-full border border-slate-200 rounded-xl px-4 py-3 text-sm resize-none focus:outline-none focus:ring-2 focus:ring-violet-400"
        />
        <button
          onClick={handleCategorize}
          disabled={!text.trim() || categorizing}
          className="flex items-center gap-2 bg-indigo-50 hover:bg-indigo-100 border border-indigo-200 text-indigo-700 text-sm font-semibold px-4 py-2 rounded-xl transition disabled:opacity-50"
        >
          <Sparkles size={15} className={categorizing ? 'animate-spin' : ''} />
          {categorizing ? 'Analisando com IA...' : 'Categorizar com IA'}
        </button>

        {aiSuggestion && (
          <div className="bg-indigo-50 border border-indigo-200 rounded-xl px-4 py-3 text-sm text-indigo-800">
            <span className="font-semibold">✨ IA sugeriu:</span>{' '}
            {CATEGORIES.find(c => c.id === aiSuggestion.category)?.label} ·{' '}
            {INTENSITIES.find(i => i.id === aiSuggestion.intensity)?.label}
          </div>
        )}
      </div>

      {/* Category selector */}
      <div className="bg-white rounded-2xl border border-slate-200 p-4 space-y-3">
        <label className="block text-sm font-semibold text-slate-700">Área de desenvolvimento</label>
        <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
          {CATEGORIES.map(cat => (
            <button
              key={cat.id}
              onClick={() => setCategory(cat.id)}
              className={`flex items-center gap-2 px-3 py-2.5 rounded-xl border-2 text-sm font-medium transition ${
                category === cat.id
                  ? 'border-transparent text-white shadow-sm'
                  : 'border-slate-200 text-slate-600 hover:border-slate-300'
              }`}
              style={category === cat.id ? { backgroundColor: cat.color } : {}}
            >
              <span>{cat.emoji}</span> {cat.label}
            </button>
          ))}
        </div>
      </div>

      {/* Intensity selector */}
      <div className="bg-white rounded-2xl border border-slate-200 p-4 space-y-3">
        <label className="block text-sm font-semibold text-slate-700">Intensidade</label>
        <div className="flex gap-2">
          {INTENSITIES.map(int => (
            <button
              key={int.id}
              onClick={() => setIntensity(int.id)}
              className={`flex-1 py-2.5 rounded-xl border-2 text-sm font-semibold transition ${
                intensity === int.id ? 'border-current' : 'border-slate-200 text-slate-500 hover:border-slate-300'
              }`}
              style={intensity === int.id ? { backgroundColor: int.color, borderColor: int.color, color: '#1e293b' } : {}}
            >
              {int.label}
            </button>
          ))}
        </div>
      </div>

      {error && (
        <div className="bg-red-50 border border-red-200 rounded-xl px-4 py-3 text-sm text-red-700">{error}</div>
      )}

      <button
        onClick={handleSave}
        disabled={!text.trim() || !category || !intensity || saving}
        className="w-full flex items-center justify-center gap-2 bg-violet-600 hover:bg-violet-700 text-white font-semibold py-3.5 rounded-xl transition disabled:opacity-50"
      >
        <Send size={16} /> {saving ? 'Salvando...' : 'Salvar registro'}
      </button>
    </div>
  )
}
