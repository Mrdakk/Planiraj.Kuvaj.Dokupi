-- A planned meal may be a plain note ("Pica napolju", "Ostaci") with no recipe.
-- Its text lives in meals.notes; it does not touch shopping or the kitchen.
alter table public.meals alter column recipe_id drop not null;
