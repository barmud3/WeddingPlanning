import { useCallback, useEffect, useState } from 'react'
import { supabase } from '../lib/supabase'
import type { Guest, GuestFormValues } from '../types/guest'

export function useGuests(includeDeleted: boolean) {
  const [guests, setGuests] = useState<Guest[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  const refresh = useCallback(async () => {
    setLoading(true)
    setError(null)

    let query = supabase
      .from('guests')
      .select('*')
      .order('created_at', { ascending: false })

    if (!includeDeleted) {
      query = query.is('deleted_at', null)
    }

    const { data, error: fetchError } = await query

    if (fetchError) {
      setError(fetchError.message)
      setGuests([])
    } else {
      setGuests((data as Guest[]) ?? [])
    }
    setLoading(false)
  }, [includeDeleted])

  useEffect(() => {
    void refresh()
  }, [refresh])

  const createGuest = useCallback(
    async (values: GuestFormValues, userId: string) => {
      const { error: insertError } = await supabase.from('guests').insert({
        first_name: values.first_name.trim(),
        last_name: values.last_name.trim(),
        side: values.side,
        phone: values.phone.trim(),
        party_size: values.party_size,
        kids_count: values.kids_count,
        rsvp_status: values.rsvp_status,
        notes: values.notes.trim(),
        created_by: userId,
        updated_by: userId,
      })
      if (insertError) throw insertError
      await refresh()
    },
    [refresh],
  )

  const updateGuest = useCallback(
    async (id: string, values: GuestFormValues, userId: string) => {
      const { error: updateError } = await supabase
        .from('guests')
        .update({
          first_name: values.first_name.trim(),
          last_name: values.last_name.trim(),
          side: values.side,
          phone: values.phone.trim(),
          party_size: values.party_size,
          kids_count: values.kids_count,
          rsvp_status: values.rsvp_status,
          notes: values.notes.trim(),
          updated_by: userId,
        })
        .eq('id', id)
      if (updateError) throw updateError
      await refresh()
    },
    [refresh],
  )

  const deleteGuest = useCallback(
    async (id: string, userId: string) => {
      const { error: deleteError } = await supabase
        .from('guests')
        .update({
          deleted_at: new Date().toISOString(),
          updated_by: userId,
        })
        .eq('id', id)
      if (deleteError) throw deleteError
      await refresh()
    },
    [refresh],
  )

  const restoreGuest = useCallback(
    async (id: string, userId: string) => {
      const { error: restoreError } = await supabase
        .from('guests')
        .update({
          deleted_at: null,
          updated_by: userId,
        })
        .eq('id', id)
      if (restoreError) throw restoreError
      await refresh()
    },
    [refresh],
  )

  return {
    guests,
    loading,
    error,
    refresh,
    createGuest,
    updateGuest,
    deleteGuest,
    restoreGuest,
  }
}
