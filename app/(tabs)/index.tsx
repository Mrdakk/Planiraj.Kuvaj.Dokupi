import { useEffect, useMemo, useRef, useState } from 'react';
import { Animated, AppState, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { Gesture, GestureDetector } from 'react-native-gesture-handler';
import { useRouter } from 'expo-router';
import { useQueryClient } from '@tanstack/react-query';
import Ionicons from '@expo/vector-icons/Ionicons';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Button } from '@/components/ui/Button';
import { EmojiBadge } from '@/components/ui/EmojiBadge';
import { ScreenHeader } from '@/components/ui/ScreenHeader';
import { SyncBadge } from '@/components/ui/SyncBadge';
import { SkeletonList } from '@/components/ui/SkeletonList';
import { StatusPill, StockPill } from '@/components/ui/StockPill';
import { useToast } from '@/components/ui/Toast';
import type { MealType } from '@/constants/categories';
import { getRecipeEmoji } from '@/constants/emojis';
import { colors, hit, iconSize, layout, radii, shadows, spacing, typography } from '@/constants/theme';
import { CookMealSheet } from '@/features/cooking/CookMealSheet';
import { AddMealSheet } from '@/features/planner/AddMealSheet';
import { missingCountByMeal } from '@/features/planner/mealStock';
import {
  addMeal,
  compareMealsByPlanOrder,
  copyMeal,
  ensureMealPlanForDate,
  formatDayParts,
  formatWeekNavRange,
  formatWeekRange,
  getWeekDates,
  getWeekStart,
  moveMeal,
  shiftPlanWeek,
} from '@/features/planner/service';
import { emptySlots, pickSuggestionsForSlots, planRepeatOfWeek } from '@/features/planner/weekTools';
import { invalidateAfterMealChange } from '@/hooks/invalidate';
import { useHousehold } from '@/hooks/useHousehold';
import { useIngredients } from '@/hooks/useIngredients';
import { useMealPlan, useMeals } from '@/hooks/useMealPlans';
import { useMissingCalculation } from '@/hooks/useMissing';
import { usePlanWeek } from '@/hooks/usePlanWeek';
import { useRecipeStock, useRecipes } from '@/hooks/useRecipes';
import { dateKey, formatShortDay, parseISODate, todayISO } from '@/lib/dates';
import { plural } from '@/lib/plural';
import { mealRepository } from '@/services/repositories';
import { useAppStore } from '@/store/appStore';
import { usePreferences } from '@/store/preferences';
import type { Meal, Recipe } from '@/types';

const OBROKA: [string, string, string] = ['obrok', 'obroka', 'obroka'];

export default function PlanScreen() {
  const router = useRouter();
  const queryClient = useQueryClient();
  const showToast = useToast();
  const { weekStart, isThisWeek, goPreviousWeek, goNextWeek, goThisWeek } = usePlanWeek();
  const today = todayISO();
  const weekDates = useMemo(() => getWeekDates(weekStart), [weekStart]);

  const { data: plan, isLoading: planLoading } = useMealPlan(weekStart);
  const { data: meals, isLoading: mealsLoading } = useMeals(plan?.id);
  const { data: previousPlan } = useMealPlan(shiftPlanWeek(weekStart, -1));
  const { data: previousMeals } = useMeals(previousPlan?.id);
  const { data: recipes, isLoading: recipesLoading } = useRecipes();
  const { data: ingredients } = useIngredients();
  const { data: calculation } = useMissingCalculation(weekStart);
  const stock = useRecipeStock();

  const [adding, setAdding] = useState<{ date: string; mealType: MealType } | null>(null);
  const [cooking, setCooking] = useState<Meal | null>(null);
  const [busy, setBusy] = useState(false);
  const { nameOf } = useHousehold();
  const familyServings = usePreferences((state) => state.servings);
  const plannedTypes = usePreferences((state) => state.plannedTypes);

  const weekMeals = useMemo(() => meals ?? [], [meals]);
  const recipeMap = useMemo(() => new Map(recipes?.map((recipe) => [recipe.id, recipe]) ?? []), [recipes]);
  const missingByMeal = useMemo(
    () => missingCountByMeal(calculation?.missing ?? [], weekMeals, recipes ?? []),
    [calculation, weekMeals, recipes]
  );
  const slots = useMemo(() => emptySlots(weekDates, weekMeals, today, plannedTypes), [weekDates, weekMeals, today, plannedTypes]);
  const repeatPlan = useMemo(
    () => planRepeatOfWeek(previousMeals ?? [], weekMeals, today),
    [previousMeals, weekMeals, today]
  );
  const isLoading = planLoading || (!!plan && mealsLoading) || recipesLoading;
  const weekIsOver = weekDates[weekDates.length - 1] < today;

  // Roll the plan forward when the app wakes up in a new week.
  const lastSeenToday = useRef(today);
  useEffect(() => {
    const subscription = AppState.addEventListener('change', (state) => {
      if (state !== 'active') return;
      const now = todayISO();
      if (now === lastSeenToday.current) return;
      const { planWeekStart, setPlanWeekStart } = useAppStore.getState();
      const previousWeek = getWeekStart(parseISODate(lastSeenToday.current) ?? new Date());
      lastSeenToday.current = now;
      if (planWeekStart === previousWeek) setPlanWeekStart(getWeekStart(new Date()));
    });
    return () => subscription.remove();
  }, []);

  const runBulk = async (label: string, work: () => Promise<Meal[]>) => {
    if (busy) return;
    setBusy(true);
    try {
      const created = await work();
      await invalidateAfterMealChange(queryClient);
      showToast({
        message: `${label}: ${plural(created.length, OBROKA)}`,
        actionLabel: 'Poništi',
        onAction: async () => {
          for (const meal of created) await mealRepository.delete(meal.id);
          await invalidateAfterMealChange(queryClient);
        },
      });
    } catch (err) {
      showToast({ message: err instanceof Error ? err.message : 'Nije uspelo. Pokušaj ponovo.' });
    } finally {
      setBusy(false);
    }
  };

  const repeatLastWeek = () =>
    runBulk('Ponovljeno', async () => {
      const created: Meal[] = [];
      for (const { meal, date } of repeatPlan) created.push(await copyMeal(meal, date));
      return created;
    });

  const suggestWeek = () =>
    runBulk('Predloženo', async () => {
      const lunches = slots.filter((slot) => slot.mealType === 'Ručak');
      const lunchSlots = (lunches.length > 0 ? lunches : slots).slice(0, 5);
      const planned = new Set(weekMeals.map((meal) => meal.recipeId).filter((id): id is string => !!id));
      const missingCounts = new Map([...stock].map(([id, value]) => [id, value.missingCount]));
      const picks = pickSuggestionsForSlots(lunchSlots, recipes ?? [], missingCounts, planned);
      const created: Meal[] = [];
      for (const { slot, recipe } of picks) {
        const target = await ensureMealPlanForDate(slot.date);
        created.push(await addMeal(target.id, slot.date, slot.mealType, recipe.id, familyServings));
      }
      return created;
    });

  // Dragging a meal to another day: day positions are kept in scroll-content coordinates,
  // so they stay valid while the list scrolls under the finger.
  const scrollRef = useRef<ScrollView>(null);
  const scrollOffset = useRef(0);
  const viewport = useRef({ top: 0, height: 0, content: 0 });
  const dayLayouts = useRef(new Map<string, { y: number; height: number }>());
  const edgeTimer = useRef<ReturnType<typeof setInterval> | null>(null);
  const [draggingDate, setDraggingDate] = useState<string | null>(null);
  const [dropDate, setDropDate] = useState<string | null>(null);

  const stopEdgeScroll = () => {
    if (edgeTimer.current) clearInterval(edgeTimer.current);
    edgeTimer.current = null;
  };
  useEffect(() => stopEdgeScroll, []);

  const dayAt = (windowY: number): string | null => {
    const y = windowY - viewport.current.top + scrollOffset.current;
    for (const [date, box] of dayLayouts.current) {
      if (weekDates.includes(date) && y >= box.y && y <= box.y + box.height) return date;
    }
    return null;
  };

  const drag: DragHandlers = {
    offset: () => scrollOffset.current,
    start: (meal) => {
      setDraggingDate(dateKey(meal.date));
      (scrollRef.current as unknown as View | null)?.measureInWindow?.((_x, y, _w, height) => {
        viewport.current = { ...viewport.current, top: y, height };
      });
    },
    move: (windowY, follow) => {
      setDropDate(dayAt(windowY));
      const { top, height, content } = viewport.current;
      const direction = windowY < top + 70 ? -1 : windowY > top + height - 70 ? 1 : 0;
      stopEdgeScroll();
      if (direction === 0 || height === 0) return;
      edgeTimer.current = setInterval(() => {
        const next = Math.min(Math.max(scrollOffset.current + direction * 8, 0), Math.max(content - height, 0));
        if (next === scrollOffset.current) return;
        scrollOffset.current = next;
        scrollRef.current?.scrollTo({ y: next, animated: false });
        setDropDate(dayAt(windowY));
        follow();
      }, 16);
    },
    end: (meal, windowY) => {
      stopEdgeScroll();
      const target = windowY === null ? null : dayAt(windowY);
      setDraggingDate(null);
      setDropDate(null);
      if (!target || target === dateKey(meal.date)) return;
      if (target < today) {
        showToast({ message: 'Taj dan je prošao.' });
        return;
      }
      void moveTo(meal, target);
    },
  };

  const moveTo = async (meal: Meal, date: string) => {
    try {
      const moved = await moveMeal(meal, date);
      await invalidateAfterMealChange(queryClient, meal.id);
      showToast({
        message: `Pomereno: ${formatShortDay(date)}`,
        actionLabel: 'Poništi',
        onAction: async () => {
          await moveMeal(moved, dateKey(meal.date), meal.mealType, { allowPast: true });
          await invalidateAfterMealChange(queryClient, meal.id);
        },
      });
    } catch (err) {
      showToast({ message: err instanceof Error ? err.message : 'Obrok nije pomeren.' });
    }
  };

  const cookingRecipe = cooking?.recipeId ? recipeMap.get(cooking.recipeId) ?? null : null;

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      <ScreenHeader
        title="Plan"
        accessory={<SyncBadge />}
        rightIcon="settings-outline"
        rightLabel="Podešavanja i porodica"
        onRightPress={() => router.push('/settings')}
      >
        <View style={styles.weekNav}>
          <View style={styles.weekRange}>
            <Pressable
              onPress={goPreviousWeek}
              accessibilityRole="button"
              accessibilityLabel="Prethodna nedelja"
              style={({ pressed }) => [styles.arrow, pressed && styles.pressed]}
            >
              <Ionicons name="chevron-back" size={iconSize.md} color={colors.text} />
            </Pressable>
            <Text style={styles.weekTitle} accessibilityHint={formatWeekRange(weekStart)}>
              {formatWeekNavRange(weekStart)}
            </Text>
            <Pressable
              onPress={goNextWeek}
              accessibilityRole="button"
              accessibilityLabel="Sledeća nedelja"
              style={({ pressed }) => [styles.arrow, pressed && styles.pressed]}
            >
              <Ionicons name="chevron-forward" size={iconSize.md} color={colors.text} />
            </Pressable>
          </View>
          {!isThisWeek ? (
            <Pressable onPress={goThisWeek} accessibilityRole="button" hitSlop={hit.slop}>
              <Text style={styles.todayLink}>Danas</Text>
            </Pressable>
          ) : null}
        </View>
      </ScreenHeader>

      {isLoading ? (
        <SkeletonList />
      ) : (
        <ScrollView
          ref={scrollRef}
          contentContainerStyle={styles.list}
          showsVerticalScrollIndicator={false}
          scrollEnabled={draggingDate === null}
          scrollEventThrottle={16}
          onScroll={(event) => {
            scrollOffset.current = event.nativeEvent.contentOffset.y;
          }}
          onContentSizeChange={(_width, height) => {
            viewport.current = { ...viewport.current, content: height };
          }}
        >
          {weekMeals.length === 0 && !weekIsOver ? (
            <View style={styles.emptyWeek}>
              <Text style={styles.emptyTitle}>Nedelja je prazna</Text>
              <Text style={styles.emptyText}>
                {repeatPlan.length > 0
                  ? 'Kreni od prošle nedelje ili neka aplikacija predloži ručkove.'
                  : 'Dodirni prazno polje ispod ili neka aplikacija predloži ručkove.'}
              </Text>
              {repeatPlan.length > 0 ? (
                <Button
                  title={`Ponovi prošlu nedelju (${repeatPlan.length})`}
                  onPress={() => void repeatLastWeek()}
                  loading={busy}
                />
              ) : null}
              {(recipes ?? []).length > 0 ? (
                <Button
                  title="Predloži ručkove"
                  variant="secondary"
                  onPress={() => void suggestWeek()}
                  disabled={busy}
                />
              ) : null}
            </View>
          ) : null}

          {weekDates.map((date) => {
            const dayMeals = weekMeals.filter((meal) => dateKey(meal.date) === date).sort(compareMealsByPlanOrder);
            const daySlots = slots.filter((slot) => slot.date === date);
            const isToday = date === today;
            const past = date < today;
            if (past && dayMeals.length === 0) return null;
            const parts = formatDayParts(date);
            return (
              <View
                key={date}
                onLayout={(event) => {
                  const { y, height } = event.nativeEvent.layout;
                  dayLayouts.current.set(date, { y, height });
                }}
                style={[
                  styles.day,
                  past && styles.pastDay,
                  draggingDate === date && styles.dayLifted,
                  dropDate === date && draggingDate !== date && styles.dayTarget,
                ]}
              >
                <View style={styles.dayLabel}>
                  <Text style={[styles.dayName, isToday && styles.todayText]}>{isToday ? 'Danas' : parts.day}</Text>
                  <Text style={[styles.dayNumber, isToday && styles.todayText]}>
                    {parseISODate(date)?.getDate() ?? ''}
                  </Text>
                </View>
                <View style={styles.dayMeals}>
                  {dayMeals.map((meal) => (
                    <MealCard
                      key={meal.id}
                      meal={meal}
                      recipe={meal.recipeId ? recipeMap.get(meal.recipeId) : undefined}
                      missingCount={
                        meal.recipeId && stock.get(meal.recipeId)?.total ? missingByMeal.get(meal.id) ?? 0 : null
                      }
                      cookName={nameOf(meal.cookMemberId)}
                      drag={drag}
                      onOpen={() => router.push(`/meals/${meal.id}`)}
                      onCook={() => setCooking(meal)}
                    />
                  ))}
                  {daySlots.map((slot) => (
                    <Pressable
                      key={slot.mealType}
                      onPress={() => setAdding(slot)}
                      accessibilityRole="button"
                      accessibilityLabel={`Dodaj ${slot.mealType.toLowerCase()} za ${parts.day}`}
                      style={({ pressed }) => [styles.slot, pressed && styles.pressed]}
                    >
                      <Ionicons name="add" size={18} color={colors.textMuted} />
                      <Text style={styles.slotText}>{slot.mealType}</Text>
                    </Pressable>
                  ))}
                  {!past && daySlots.length === 0 ? (
                    <Pressable
                      onPress={() => setAdding({ date, mealType: 'Užina' })}
                      accessibilityRole="button"
                      accessibilityLabel={`Dodaj još jedan obrok za ${parts.day}`}
                      style={({ pressed }) => [styles.more, pressed && styles.pressed]}
                    >
                      <Ionicons name="add" size={16} color={colors.textMuted} />
                      <Text style={styles.moreText}>Još obrok</Text>
                    </Pressable>
                  ) : null}
                </View>
              </View>
            );
          })}
          {weekIsOver && weekMeals.length === 0 ? (
            <Text style={styles.emptyText}>U ovoj nedelji nije bilo obroka.</Text>
          ) : null}
        </ScrollView>
      )}

      <AddMealSheet target={adding} weekMeals={weekMeals} onClose={() => setAdding(null)} />
      <CookMealSheet
        meal={cookingRecipe ? cooking : null}
        recipe={cookingRecipe}
        ingredients={ingredients ?? []}
        onClose={() => setCooking(null)}
      />
    </SafeAreaView>
  );
}

interface DragHandlers {
  offset: () => number;
  start: (meal: Meal) => void;
  /** `follow` re-applies the card position after the list scrolled under the finger. */
  move: (windowY: number, follow: () => void) => void;
  /** `null` when the drag was cancelled. */
  end: (meal: Meal, windowY: number | null) => void;
}

function MealCard({
  meal,
  recipe,
  missingCount,
  cookName,
  drag,
  onOpen,
  onCook,
}: {
  meal: Meal;
  recipe: Recipe | undefined;
  /** Null when the recipe has no ingredients, so there is nothing to say about stock. */
  missingCount: number | null;
  cookName: string | null;
  drag: DragHandlers;
  onOpen: () => void;
  onCook: () => void;
}) {
  const isNote = !meal.recipeId;
  const name = isNote ? meal.notes?.trim() || 'Beleška' : recipe?.name ?? 'Obrisan recept';
  const lift = useRef(new Animated.Value(0)).current;
  const [lifted, setLifted] = useState(false);
  const isLifted = useRef(false);
  // Letting go after a drag must not also count as a tap on the card.
  const droppedAt = useRef(0);
  const startOffset = useRef(0);
  const translation = useRef(0);
  const follow = () => lift.setValue(translation.current + drag.offset() - startOffset.current);

  // Long press lifts the card; a quicker move still scrolls the list.
  const pan = Gesture.Pan()
    .enabled(!meal.isCooked)
    .activateAfterLongPress(350)
    .runOnJS(true)
    .onStart(() => {
      startOffset.current = drag.offset();
      translation.current = 0;
      isLifted.current = true;
      setLifted(true);
      drag.start(meal);
    })
    .onUpdate((event) => {
      translation.current = event.translationY;
      follow();
      drag.move(event.absoluteY, follow);
    })
    .onFinalize((event, success) => {
      if (!isLifted.current) return;
      isLifted.current = false;
      setLifted(false);
      lift.setValue(0);
      droppedAt.current = Date.now();
      drag.end(meal, success ? event.absoluteY : null);
    });

  return (
    <GestureDetector gesture={pan}>
    <Animated.View
      style={[
        styles.meal,
        meal.isCooked && styles.mealCooked,
        { transform: [{ translateY: lift }] },
        lifted && styles.mealLifted,
      ]}
    >
    <Pressable
      onPress={() => {
        if (Date.now() - droppedAt.current > 400) onOpen();
      }}
      accessibilityRole="button"
      accessibilityHint={meal.isCooked ? undefined : 'Dugim pritiskom se pomera na drugi dan'}
      style={({ pressed }) => [styles.mealMain, pressed && styles.pressed]}
    >
      <EmojiBadge emoji={isNote ? '📝' : getRecipeEmoji(name, recipe?.emoji)} size={layout.listEmoji} name={name} />
      <View style={styles.mealText}>
        <Text style={styles.mealType}>
          {meal.mealType}
          {meal.isCooked ? ' · skuvano' : ''}
          {cookName ? ` · kuva ${cookName}` : ''}
        </Text>
        <Text style={styles.mealName} numberOfLines={1}>
          {name}
        </Text>
      </View>
      {isNote ? (
        <StatusPill label="Beleška" tone="neutral" />
      ) : meal.isCooked ? null : recipe && missingCount !== null ? (
        <StockPill missingCount={missingCount} />
      ) : null}
    </Pressable>
      {!isNote && recipe ? (
        <Pressable
          onPress={meal.isCooked ? onOpen : onCook}
          hitSlop={hit.slop}
          accessibilityRole="button"
          accessibilityLabel={meal.isCooked ? `${name} je skuvano` : `Označi ${name} kao skuvano`}
          style={[styles.cookCircle, meal.isCooked && styles.cookCircleDone]}
        >
          {meal.isCooked ? <Ionicons name="checkmark" size={18} color={colors.onPrimary} /> : null}
        </Pressable>
      ) : null}
    </Animated.View>
    </GestureDetector>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.background,
  },
  weekNav: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  weekRange: {
    flexDirection: 'row',
    alignItems: 'center',
    marginLeft: -spacing.md,
  },
  arrow: {
    width: hit.min,
    height: hit.min,
    alignItems: 'center',
    justifyContent: 'center',
  },
  weekTitle: {
    ...typography.body,
    fontWeight: '600',
    color: colors.text,
  },
  todayLink: {
    ...typography.body,
    fontWeight: '700',
    color: colors.primary,
  },
  pressed: {
    opacity: 0.7,
  },
  list: {
    paddingHorizontal: spacing.lg,
    paddingBottom: layout.fabClearance,
    gap: spacing.md,
  },
  emptyWeek: {
    gap: spacing.sm,
    padding: spacing.lg,
    borderRadius: radii.card,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surface,
  },
  emptyTitle: {
    ...typography.h2,
    color: colors.text,
  },
  emptyText: {
    ...typography.bodySmall,
    color: colors.textSecondary,
    marginBottom: spacing.xs,
  },
  day: {
    flexDirection: 'row',
    gap: spacing.sm,
  },
  dayLifted: {
    zIndex: 10,
  },
  dayTarget: {
    borderRadius: radii.card,
    backgroundColor: colors.primarySoft,
  },
  mealLifted: {
    zIndex: 10,
    opacity: 0.92,
    ...shadows.lg,
  },
  pastDay: {
    opacity: 0.6,
  },
  dayLabel: {
    width: layout.weekDayColumn,
    alignItems: 'center',
    paddingTop: spacing.sm,
  },
  dayName: {
    ...typography.label,
    color: colors.textMuted,
  },
  dayNumber: {
    ...typography.h2,
    color: colors.text,
  },
  todayText: {
    color: colors.primary,
  },
  dayMeals: {
    flex: 1,
    minWidth: 0,
    gap: spacing.sm,
  },
  mealMain: {
    flex: 1,
    minWidth: 0,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    minHeight: 60,
    paddingVertical: spacing.sm,
  },
  meal: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    paddingHorizontal: spacing.md,
    borderRadius: radii.card,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surface,
  },
  mealCooked: {
    backgroundColor: colors.cookedSurface,
  },
  mealText: {
    flex: 1,
    minWidth: 0,
  },
  mealType: {
    ...typography.caption,
    color: colors.textMuted,
  },
  mealName: {
    ...typography.body,
    fontWeight: '600',
    color: colors.text,
  },
  cookCircle: {
    width: 30,
    height: 30,
    borderRadius: 15,
    borderWidth: 2,
    borderColor: colors.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  cookCircleDone: {
    backgroundColor: colors.success,
    borderColor: colors.success,
  },
  slot: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
    minHeight: hit.min,
    paddingHorizontal: spacing.md,
    borderRadius: radii.card,
    borderWidth: 1.5,
    borderStyle: 'dashed',
    borderColor: colors.border,
  },
  slotText: {
    ...typography.bodySmall,
    fontWeight: '600',
    color: colors.textMuted,
  },
  more: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
    minHeight: hit.min - spacing.sm,
    alignSelf: 'flex-start',
    paddingHorizontal: spacing.sm,
  },
  moreText: {
    ...typography.caption,
    color: colors.textMuted,
  },
});
