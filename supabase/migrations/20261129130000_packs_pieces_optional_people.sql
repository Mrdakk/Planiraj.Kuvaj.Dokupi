-- Packs and piece weights per ingredient, optional recipe ingredients,
-- who cooks a meal and who put a shopping item in the cart.
alter table public.ingredients add column if not exists package_size numeric;
alter table public.ingredients add column if not exists package_unit text;
alter table public.ingredients add column if not exists piece_grams numeric;
alter table public.recipe_ingredients add column if not exists optional boolean not null default false;
alter table public.meals add column if not exists cook_member_id uuid;
alter table public.shopping_items add column if not exists checked_by uuid;
