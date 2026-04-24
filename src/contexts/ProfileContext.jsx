import { createContext, useContext, useEffect, useState } from 'react'
import { supabase } from '../lib/supabase'
import { useAuth } from './AuthContext'

const ProfileContext = createContext(null)

export function ProfileProvider({ children }) {
  const { user } = useAuth()
  const [profiles, setProfiles] = useState([])
  const [activeProfile, setActiveProfile] = useState(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    if (!user) {
      setProfiles([])
      setActiveProfile(null)
      setLoading(false)
      return
    }
    fetchProfiles()
  }, [user])

  async function fetchProfiles() {
    setLoading(true)
    const { data, error } = await supabase
      .from('profiles')
      .select('*')
      .eq('user_id', user.id)
      .order('name')

    if (!error && data) {
      setProfiles(data)
      setActiveProfile(prev => {
        const stillExists = data.find(p => p.id === prev?.id)
        return stillExists ?? data[0] ?? null
      })
    }
    setLoading(false)
  }

  async function addProfile(profile) {
    const { data, error } = await supabase
      .from('profiles')
      .insert({ ...profile, user_id: user.id })
      .select()
      .single()
    if (error) throw error
    await fetchProfiles()
    setActiveProfile(data)
    return data
  }

  async function updateProfile(id, updates) {
    const { error } = await supabase.from('profiles').update(updates).eq('id', id)
    if (error) throw error
    await fetchProfiles()
  }

  async function deleteProfile(id) {
    const { error } = await supabase.from('profiles').delete().eq('id', id)
    if (error) throw error
    await fetchProfiles()
  }

  return (
    <ProfileContext.Provider value={{ profiles, activeProfile, setActiveProfile, loading, addProfile, updateProfile, deleteProfile, fetchProfiles }}>
      {children}
    </ProfileContext.Provider>
  )
}

export function useProfiles() {
  return useContext(ProfileContext)
}
