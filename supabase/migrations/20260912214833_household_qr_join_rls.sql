drop policy if exists "Users can manage own ingredients" on public.ingredients;
drop policy if exists "Users can manage own ingredient aliases" on public.ingredient_aliases;
drop policy if exists "Users can manage own recipes" on public.recipes;
drop policy if exists "Users can manage own recipe ingredients" on public.recipe_ingredients;
drop policy if exists "Users can manage own meal plans" on public.meal_plans;
drop policy if exists "Users can manage own meals" on public.meals;
drop policy if exists "Users can manage own pantry items" on public.pantry_items;
drop policy if exists "Users can manage own shopping lists" on public.shopping_lists;
drop policy if exists "Users can manage own shopping items" on public.shopping_items;
drop policy if exists "Users can manage own consumption logs" on public.consumption_logs;
drop policy if exists "Users can manage own favorites" on public.favorites;

create policy "Members can view own household"
  on public.households for select
  to authenticated
  using (id = (select private.current_household_id()));

create policy "Members can view household members"
  on public.household_members for select
  to authenticated
  using (household_id = (select private.current_household_id()));

create policy "Household members can manage ingredients"
  on public.ingredients for all to authenticated
  using (household_id = (select private.current_household_id()))
  with check (household_id = (select private.current_household_id()));

create policy "Household members can manage ingredient aliases"
  on public.ingredient_aliases for all to authenticated
  using (household_id = (select private.current_household_id()))
  with check (household_id = (select private.current_household_id()));

create policy "Household members can manage recipes"
  on public.recipes for all to authenticated
  using (household_id = (select private.current_household_id()))
  with check (household_id = (select private.current_household_id()));

create policy "Household members can manage recipe ingredients"
  on public.recipe_ingredients for all to authenticated
  using (household_id = (select private.current_household_id()))
  with check (household_id = (select private.current_household_id()));

create policy "Household members can manage meal plans"
  on public.meal_plans for all to authenticated
  using (household_id = (select private.current_household_id()))
  with check (household_id = (select private.current_household_id()));

create policy "Household members can manage meals"
  on public.meals for all to authenticated
  using (household_id = (select private.current_household_id()))
  with check (household_id = (select private.current_household_id()));

create policy "Household members can manage pantry items"
  on public.pantry_items for all to authenticated
  using (household_id = (select private.current_household_id()))
  with check (household_id = (select private.current_household_id()));

create policy "Household members can manage shopping lists"
  on public.shopping_lists for all to authenticated
  using (household_id = (select private.current_household_id()))
  with check (household_id = (select private.current_household_id()));

create policy "Household members can manage shopping items"
  on public.shopping_items for all to authenticated
  using (household_id = (select private.current_household_id()))
  with check (household_id = (select private.current_household_id()));

create policy "Household members can manage consumption logs"
  on public.consumption_logs for all to authenticated
  using (household_id = (select private.current_household_id()))
  with check (household_id = (select private.current_household_id()));

create policy "Household members can manage favorites"
  on public.favorites for all to authenticated
  using (household_id = (select private.current_household_id()))
  with check (household_id = (select private.current_household_id()));

drop function if exists public.set_user_id() cascade;

do $$
declare
  tbl text;
begin
  for tbl in
    select unnest(array[
      'ingredients', 'ingredient_aliases', 'recipes', 'recipe_ingredients',
      'meal_plans', 'meals', 'pantry_items', 'shopping_lists', 'shopping_items',
      'consumption_logs', 'favorites'
    ])
  loop
    execute format(
      'create or replace trigger set_household_id_%I
       before insert on public.%I
       for each row execute function private.set_household_id()',
      tbl, tbl
    );
  end loop;

  for tbl in
    select unnest(array[
      'households', 'household_members', 'profiles', 'ingredients', 'ingredient_aliases',
      'recipes', 'recipe_ingredients', 'meal_plans', 'meals', 'pantry_items',
      'shopping_lists', 'shopping_items', 'consumption_logs', 'favorites'
    ])
  loop
    execute format(
      'create or replace trigger set_updated_at_%I
       before update on public.%I
       for each row execute function public.set_updated_at()',
      tbl, tbl
    );
  end loop;
end;
$$;
