import { useState } from 'react'
import { useProfiles } from '../contexts/ProfileContext'
import { Pencil, Trash2, Plus, X, Check } from 'lucide-react'

const AVATARS = ['👶', '🧒', '👦', '👧', '🐣', '🌟', '🦁', '🐻', '🦊', '🐬', '🌈', '🦋']

function ProfileForm({ initial, onSave, onCancel }) {
  const [name, setName] = useState(initial?.name || '')
  const [birthdate, setBirthdate] = useState(initial?.birthdate || '')
  const [avatar, setAvatar] = useState(initial?.avatar || '👶')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  async function handleSubmit(e) {
    e.preventDefault()
    if (!name.trim()) return
    setLoading(true)
    setError('')
    try {
      await onSave({ name: name.trim(), birthdate: birthdate || null, avatar })
    } catch (err) {
      setError(err.message)
    } finally {
      setLoading(false)
    }
  }

  return (
    <form onSubmit={handleSubmit} className="bg-violet-50 border border-violet-200 rounded-2xl p-5 space-y-4">
      <div>
        <label className="block text-xs font-semibold text-slate-600 mb-2">Avatar</label>
        <div className="flex flex-wrap gap-2">
          {AVATARS.map(a => (
            <button
              key={a}
              type="button"
              onClick={() => setAvatar(a)}
              className={`text-2xl p-1.5 rounded-xl transition ${avatar === a ? 'bg-violet-200 ring-2 ring-violet-500' : 'hover:bg-white'}`}
            >
              {a}
            </button>
          ))}
        </div>
      </div>

      <div>
        <label className="block text-xs font-semibold text-slate-600 mb-1">Nome *</label>
        <input
          value={name}
          onChange={e => setName(e.target.value)}
          required
          placeholder="Nome da criança"
          className="w-full border border-slate-200 rounded-xl px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-violet-400"
        />
      </div>

      <div>
        <label className="block text-xs font-semibold text-slate-600 mb-1">Data de nascimento</label>
        <input
          type="date"
          value={birthdate}
          onChange={e => setBirthdate(e.target.value)}
          className="w-full border border-slate-200 rounded-xl px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-violet-400"
        />
      </div>

      {error && <p className="text-red-600 text-xs">{error}</p>}

      <div className="flex gap-2">
        <button
          type="submit"
          disabled={loading}
          className="flex items-center gap-1.5 bg-violet-600 hover:bg-violet-700 text-white text-sm font-semibold px-4 py-2 rounded-xl transition disabled:opacity-60"
        >
          <Check size={15} /> {loading ? 'Salvando...' : 'Salvar'}
        </button>
        <button type="button" onClick={onCancel} className="flex items-center gap-1.5 text-sm text-slate-500 px-4 py-2 rounded-xl hover:bg-white transition">
          <X size={15} /> Cancelar
        </button>
      </div>
    </form>
  )
}

export default function Profiles() {
  const { profiles, addProfile, updateProfile, deleteProfile } = useProfiles()
  const [creating, setCreating] = useState(false)
  const [editing, setEditing] = useState(null)

  function getAge(birthdate) {
    if (!birthdate) return null
    const diff = Date.now() - new Date(birthdate)
    const years = Math.floor(diff / (365.25 * 24 * 3600 * 1000))
    const months = Math.floor((diff % (365.25 * 24 * 3600 * 1000)) / (30.44 * 24 * 3600 * 1000))
    if (years > 0) return `${years} ano${years > 1 ? 's' : ''}`
    return `${months} mês${months !== 1 ? 'es' : ''}`
  }

  return (
    <div className="sm:ml-56 max-w-2xl mx-auto p-4 sm:p-6 space-y-5">
      <div className="flex items-center justify-between">
        <h2 className="text-xl font-bold text-slate-800">Perfis das crianças</h2>
        {!creating && (
          <button
            onClick={() => setCreating(true)}
            className="flex items-center gap-2 bg-violet-600 hover:bg-violet-700 text-white text-sm font-semibold px-4 py-2 rounded-xl transition"
          >
            <Plus size={16} /> Novo perfil
          </button>
        )}
      </div>

      {creating && (
        <ProfileForm
          onSave={async data => { await addProfile(data); setCreating(false) }}
          onCancel={() => setCreating(false)}
        />
      )}

      <div className="space-y-3">
        {profiles.length === 0 && !creating && (
          <div className="text-center py-16 text-slate-400">
            <span className="text-5xl">👶</span>
            <p className="mt-3 text-sm">Nenhum perfil cadastrado ainda.</p>
            <button onClick={() => setCreating(true)} className="mt-4 text-violet-600 text-sm font-semibold underline">
              Criar primeiro perfil
            </button>
          </div>
        )}

        {profiles.map(profile => (
          <div key={profile.id} className="bg-white rounded-2xl border border-slate-200 p-4">
            {editing === profile.id ? (
              <ProfileForm
                initial={profile}
                onSave={async data => { await updateProfile(profile.id, data); setEditing(null) }}
                onCancel={() => setEditing(null)}
              />
            ) : (
              <div className="flex items-center gap-4">
                <span className="text-4xl">{profile.avatar || '👶'}</span>
                <div className="flex-1 min-w-0">
                  <p className="font-semibold text-slate-800">{profile.name}</p>
                  {profile.birthdate && (
                    <p className="text-xs text-slate-500">
                      {new Date(profile.birthdate).toLocaleDateString('pt-BR')} · {getAge(profile.birthdate)}
                    </p>
                  )}
                </div>
                <div className="flex gap-1">
                  <button
                    onClick={() => setEditing(profile.id)}
                    className="p-2 rounded-lg text-slate-400 hover:text-violet-600 hover:bg-violet-50 transition"
                  >
                    <Pencil size={16} />
                  </button>
                  <button
                    onClick={() => {
                      if (confirm(`Excluir o perfil de ${profile.name}? Todos os registros serão apagados.`)) {
                        deleteProfile(profile.id)
                      }
                    }}
                    className="p-2 rounded-lg text-slate-400 hover:text-red-500 hover:bg-red-50 transition"
                  >
                    <Trash2 size={16} />
                  </button>
                </div>
              </div>
            )}
          </div>
        ))}
      </div>
    </div>
  )
}
