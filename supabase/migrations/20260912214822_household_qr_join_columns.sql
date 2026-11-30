do $$
declare
  tbl text;
  tables text[] := array[
    'ingredients', 'ingredient_aliases', 'recipes', 'recipe_ingredients',
    'meal_plans', 'meals', 'pantry_items', 'shopping_lists', 'shopping_items',
    'consumption_logs', 'favorites'
  ];
begin
  foreach tbl in array tables loop
    execute format(
      'alter table public.%I add column if not exists household_id uuid references public.households(id) on delete cascade',
      tbl
    );
    execute format('alter table public.%I alter column user_id drop not null', tbl);
    execute format('alter table public.%I alter column household_id set not null', tbl);
  end loop;
end;
$$;

do $$
declare r record;
begin
  for r in
    select distinct c.conname, c.conrelid::regclass as tbl
    from pg_constraint c
    join pg_attribute a on a.attrelid = c.conrelid and a.attnum = any (c.conkey)
    where c.contype = 'u'
      and c.conrelid::regclass::text in ('meal_plans', 'favorites', 'public.meal_plans', 'public.favorites')
      and a.attname = 'user_id'
  loop
    execute format('alter table %s drop constraint if exists %I', r.tbl, r.conname);
  end loop;
end;
$$;

drop index if exists public.idx_ingredients_user_name;
drop index if exists public.idx_recipes_user_id;
drop index if exists public.idx_pantry_items_user_ingredient;

create unique index if not exists idx_ingredients_household_name
  on public.ingredients (household_id, lower(name));
create index if not exists idx_recipes_household_id on public.recipes (household_id);
create unique index if not exists meal_plans_household_week_start_key
  on public.meal_plans (household_id, week_start);
create unique index if not exists favorites_household_recipe_key
  on public.favorites (household_id, recipe_id);
create index if not exists idx_pantry_items_household_ingredient
  on public.pantry_items (household_id, ingredient_id);
