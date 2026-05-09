import { useState, useEffect, useCallback } from 'react';
import { supabase } from '../lib/supabase';
import { addPendingOperation, cacheData, getCachedData, isOnline } from '../lib/offline';
import type { Coffee, CoffeeFormData } from '../types';

export function useCoffees(userId: string | undefined) {
  const [coffees, setCoffees] = useState<Coffee[]>([]);
  const [loading, setLoading] = useState(true);

  const fetchCoffees = useCallback(async () => {
    if (!userId) return;
    setLoading(true);

    if (await isOnline()) {
      const { data, error } = await supabase
        .from('coffees')
        .select('*')
        .eq('user_id', userId)
        .order('created_at', { ascending: false });

      if (!error && data) {
        setCoffees(data);
        await cacheData(`coffees_${userId}`, data);
      }
    } else {
      const cached = await getCachedData<Coffee[]>(`coffees_${userId}`);
      if (cached) setCoffees(cached);
    }

    setLoading(false);
  }, [userId]);

  useEffect(() => {
    fetchCoffees();
  }, [fetchCoffees]);

  const addCoffee = useCallback(async (form: CoffeeFormData): Promise<Coffee> => {
    if (!userId) throw new Error('Nicht eingeloggt');

    const newCoffee: Coffee = {
      id: crypto.randomUUID(),
      user_id: userId,
      roastery: form.roastery,
      name: form.name,
      roast_date: form.roast_date,
      variety: form.variety || null,
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
    };

    if (await isOnline()) {
      const { data, error } = await supabase.from('coffees').insert(newCoffee).select().single();
      if (error) throw error;
      setCoffees(prev => [data, ...prev]);
      return data;
    } else {
      await addPendingOperation({ type: 'insert', table: 'coffees', data: newCoffee as any });
      setCoffees(prev => [newCoffee, ...prev]);
      await cacheData(`coffees_${userId}`, [newCoffee, ...coffees]);
      return newCoffee;
    }
  }, [userId, coffees]);

  const updateCoffee = useCallback(async (id: string, form: CoffeeFormData) => {
    if (!userId) throw new Error('Nicht eingeloggt');

    const updates = {
      roastery: form.roastery,
      name: form.name,
      roast_date: form.roast_date,
      variety: form.variety || null,
      updated_at: new Date().toISOString(),
    };

    if (await isOnline()) {
      const { error } = await supabase.from('coffees').update(updates).eq('id', id);
      if (error) throw error;
    } else {
      await addPendingOperation({ type: 'update', table: 'coffees', data: { id, ...updates } });
    }

    setCoffees(prev => prev.map(c => c.id === id ? { ...c, ...updates } : c));
  }, [userId]);

  const deleteCoffee = useCallback(async (id: string) => {
    if (!userId) throw new Error('Nicht eingeloggt');

    // Check for linked shots
    if (await isOnline()) {
      const { count } = await supabase
        .from('shots')
        .select('*', { count: 'exact', head: true })
        .eq('coffee_id', id);

      if (count && count > 0) {
        throw new Error('Dieser Kaffee kann nicht gelöscht werden, da noch Shots damit verknüpft sind.');
      }

      const { error } = await supabase.from('coffees').delete().eq('id', id);
      if (error) throw error;
    } else {
      await addPendingOperation({ type: 'delete', table: 'coffees', data: { id } });
    }

    setCoffees(prev => prev.filter(c => c.id !== id));
  }, [userId]);

  return { coffees, loading, fetchCoffees, addCoffee, updateCoffee, deleteCoffee };
}
