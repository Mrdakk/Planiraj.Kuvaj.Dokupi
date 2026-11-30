import AsyncStorage from '@react-native-async-storage/async-storage';
import { useQuery } from '@tanstack/react-query';
import { getHouseholdState } from '@/features/household/state';
import { supabase } from '@/lib/supabase';

export interface HouseholdMember {
  id: string;
  name: string;
}

const CACHE_KEY = 'pkd-household-members';

async function loadMembers(): Promise<{ selfId: string | null; members: HouseholdMember[] }> {
  const state = await getHouseholdState();
  const selfId = state?.memberId ?? null;
  const self = state ? [{ id: state.memberId, name: state.displayName }] : [];
  try {
    if (supabase) {
      const { data, error } = await supabase
        .from('household_members')
        .select('id, display_name')
        .order('display_name');
      if (!error && data && data.length > 0) {
        const members = data.map((row) => ({ id: String(row.id), name: String(row.display_name) }));
        await AsyncStorage.setItem(CACHE_KEY, JSON.stringify(members));
        return { selfId, members };
      }
    }
    const cached = await AsyncStorage.getItem(CACHE_KEY);
    if (cached) return { selfId, members: JSON.parse(cached) as HouseholdMember[] };
  } catch {
    // Offline: at least this person.
  }
  return { selfId, members: self };
}

/** Family members by name; the last known list is used offline. */
export function useHousehold() {
  const { data } = useQuery({ queryKey: ['household-members'], queryFn: loadMembers });
  const members = data?.members ?? [];
  return {
    selfId: data?.selfId ?? null,
    members,
    nameOf: (id: string | null | undefined) =>
      members.find((member) => member.id === id)?.name ?? null,
  };
}
