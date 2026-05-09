import { useState, useEffect, useCallback } from 'react';
import { supabase } from '../lib/supabase';
import { addPendingOperation, cacheData, getCachedData, isOnline } from '../lib/offline';
import type { Shot, ShotFormData } from '../types';

export function useShots(userId: string | undefined) {
  const [shots, setShots] = useState<Shot[]>([]);
  const [loading, setLoading] = useState(true);

  const fetchShots = useCallback(async () => {
    if (!userId) return;
    setLoading(true);

    if (await isOnline()) {
      const { data, error } = await supabase
        .from('shots')
        .select('*, coffee:coffees(*)')
        .eq('user_id', userId)
        .order('timestamp', { ascending: false });

      if (!error && data) {
        setShots(data);
        await cacheData(`shots_${userId}`, data);
      }
    } else {
      const cached = await getCachedData<Shot[]>(`shots_${userId}`);
      if (cached) setShots(cached);
    }

    setLoading(false);
  }, [userId]);

  useEffect(() => {
    fetchShots();
  }, [fetchShots]);

  const addShot = useCallback(async (form: ShotFormData): Promise<Shot> => {
    if (!userId) throw new Error('Nicht eingeloggt');

    const brewRatio = form.yield_grams && form.dose
      ? Math.round((form.yield_grams / form.dose) * 100) / 100
      : 0;

    const newShot = {
      id: crypto.randomUUID(),
      user_id: userId,
      coffee_id: form.coffee_id,
      timestamp: form.timestamp,
      grind_size: form.grind_size!,
      dose: form.dose!,
      duration: form.duration!,
      yield_grams: form.yield_grams!,
      brew_ratio: brewRatio,
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
    };

    if (await isOnline()) {
      const { data, error } = await supabase
        .from('shots')
        .insert(newShot)
        .select('*, coffee:coffees(*)')
        .single();
      if (error) throw error;
      setShots(prev => [data, ...prev]);
      return data;
    } else {
      await addPendingOperation({ type: 'insert', table: 'shots', data: newShot });
      const shot = newShot as Shot;
      setShots(prev => [shot, ...prev]);
      return shot;
    }
  }, [userId]);

  const updateShot = useCallback(async (id: string, form: ShotFormData) => {
    if (!userId) throw new Error('Nicht eingeloggt');

    const brewRatio = form.yield_grams && form.dose
      ? Math.round((form.yield_grams / form.dose) * 100) / 100
      : 0;

    const updates = {
      coffee_id: form.coffee_id,
      timestamp: form.timestamp,
      grind_size: form.grind_size!,
      dose: form.dose!,
      duration: form.duration!,
      yield_grams: form.yield_grams!,
      brew_ratio: brewRatio,
      updated_at: new Date().toISOString(),
    };

    if (await isOnline()) {
      const { error } = await supabase.from('shots').update(updates).eq('id', id);
      if (error) throw error;
    } else {
      await addPendingOperation({ type: 'update', table: 'shots', data: { id, ...updates } });
    }

    setShots(prev => prev.map(s => s.id === id ? { ...s, ...updates } : s));
    await fetchShots();
  }, [userId, fetchShots]);

  const deleteShot = useCallback(async (id: string) => {
    if (!userId) throw new Error('Nicht eingeloggt');

    if (await isOnline()) {
      const { error } = await supabase.from('shots').delete().eq('id', id);
      if (error) throw error;
    } else {
      await addPendingOperation({ type: 'delete', table: 'shots', data: { id } });
    }

    setShots(prev => prev.filter(s => s.id !== id));
  }, [userId]);

  return { shots, loading, fetchShots, addShot, updateShot, deleteShot };
}
