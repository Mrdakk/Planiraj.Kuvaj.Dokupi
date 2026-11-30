import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { queryKeys } from './queryKeys';
import { invalidateAfterShoppingChange } from './invalidate';
import { shoppingItemRepository } from '@/services/repositories';
import type { ShoppingItem } from '@/types';

/** Every item of the family's list, including ones left from older weekly lists. */
export function useShoppingItems() {
  return useQuery({
    queryKey: queryKeys.shoppingItems,
    queryFn: () => shoppingItemRepository.findAll('created_at ASC'),
  });
}

export function useShoppingItem(id: string) {
  return useQuery({
    queryKey: queryKeys.shoppingItem(id),
    queryFn: () => shoppingItemRepository.findById(id),
    enabled: !!id,
  });
}

export function useUpdateShoppingItem() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (item: ShoppingItem) => shoppingItemRepository.update(item),
    onSuccess: () => invalidateAfterShoppingChange(queryClient),
  });
}

export function useDeleteShoppingItem() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (item: ShoppingItem) => shoppingItemRepository.delete(item.id),
    onSuccess: () => invalidateAfterShoppingChange(queryClient),
  });
}
