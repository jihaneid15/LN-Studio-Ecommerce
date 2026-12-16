-- L&N Studio: one-time initial catalog only, after 001_initial_schema.sql.
-- DEMO ONLY. 118 variants x 10 units = 1,180 demo units.
-- Physical stock is unverified. Browser inventory adjustments are excluded.
-- Confirm target, approval, grants and policies per IMPORT_PLAN.md before use.
-- Run the whole file as the SQL Editor owner. New rows become publicly active.
-- Any existing catalog data, including hidden rows, aborts the entire import.
begin;
set local lock_timeout = '5s';
-- Require unfiltered owner access without changing any RLS setting.
set local standard_conforming_strings = on;

lock table public.categories, public.products, public.product_variants, public.product_images
  in share row exclusive mode;

do $guard$
begin
  if row_security_active('public.categories') or row_security_active('public.products')
    or row_security_active('public.product_variants') or row_security_active('public.product_images') then
    raise exception 'Use the trusted SQL Editor owner for the empty-catalog check.';
  end if;
  if (select count(*) from pg_class
      where relnamespace = 'public'::regnamespace and relkind = 'r' and relrowsecurity
        and relname in ('categories','products','product_variants','product_images',
                        'orders','order_items','admin_users')) <> 7 then
    raise exception 'Expected seven tables with RLS enabled. Check verify_initial_schema.sql.';
  end if;
  if exists (select from public.categories) or exists (select from public.products)
    or exists (select from public.product_variants) or exists (select from public.product_images) then
    raise exception 'Catalog already contains data. No merge or stock reset is permitted.';
  end if;
end;
$guard$;

-- First appearance in products.json. Arabic labels come from src/utils/copy.js.
insert into public.categories (name_en, name_ar, display_order, is_active) values
  ('Dresses', 'فساتين', 0, true),
  ('Suits', 'بدلات', 1, true),
  ('Bags', 'حقائب', 2, true),
  ('Clothing', 'ملابس', 3, true);

insert into public.products (
  id, category_id, name_en, name_ar, description_en, description_ar, gender, tags,
  rating, price, old_price, legacy_stock_color, display_order, is_active
)
select s.id, c.id, s.name_en, s.name_ar, s.description_en, s.description_ar, s.gender,
       s.tags, s.rating, s.price, s.old_price, s.legacy_stock_color, s.display_order, true
from (values
  ('d1', 'Dresses', 'Satin Maxi Dress', 'فستان ساتان طويل', 'Soft folds frame the neckline of this floor-length satin dress. A low, draped back catches the light as you turn.', 'فستان ساتان طويل ينساب حتى الأرض، بثنيات ناعمة عند الصدر وظهر مفتوح تلتقط طيّاته الضوء مع كل حركة.', 'women', array[]::text[], 4.9, 1850, null, null, 0),
  ('d2', 'Dresses', 'Soft Knit Bodycon Dress (H&M insp.)', 'فستان سيمبل تريكو', 'This fitted beige dress pairs easily with a relaxed blazer. Wear it with flats by day or add heels and a small bag for dinner.', 'فستان بيج بقصّة محدّدة للقوام، ينسجم مع بليزر واسع. نسّقيه مع حذاء مسطّح نهارًا، أو اختاري كعبًا عاليًا وحقيبة صغيرة لإطلالة مسائية.', 'women', array['Trending']::text[], 4.6, 1950, null, null, 1),
  ('d3', 'Dresses', 'Mini Dress', 'فستان قصير', 'A short, softly layered dress with a skirt that moves with every step. Pair it with simple flats for a sunlit afternoon.', 'فستان قصير بطبقات ناعمة وتنورة تنساب مع كل خطوة. نسّقيه مع حذاء مسطّح بسيط لإطلالة نهارية خفيفة.', 'women', array[]::text[], 4.8, 1450, null, null, 2),
  ('sA', 'Suits', 'Oversized Blazer Set (Zara style)', 'طقم بليزر اوفر سايز', 'An oversized blazer sets the tone for this taupe set. Layer it over a white tee for a clean contrast, or pair it with similar shades for a softer look.', 'يمنح البليزر الواسع هذا الطقم بلونه البني المائل إلى الرمادي طابعًا عصريًا. ارتديه فوق تيشيرت أبيض لإبراز التباين، أو اختاري درجات متقاربة لإطلالة هادئة.', 'women', array['Best Seller']::text[], 4.8, 2700, null, null, 3),
  ('sB', 'Suits', 'Dark Utility Denim Set (Zara denim vibe)', 'طقم جينز غامق عملي', 'Dark denim gives this utility-inspired set a bold look. Keep the focus on the matching pieces with simple trainers and a neutral bag.', 'يجمع هذا الطقم بين لون الدنيم الداكن والطابع العملي. نسّقيه مع حذاء رياضي بسيط وحقيبة بلون محايد لتبرزي تناغم القطعتين.', 'women', array['Denim', 'Offer']::text[], 4.7, 2000, 2500, null, 4),
  ('bNew1', 'Bags', 'Structured Handbag', 'حقيبة يد بهيكل محدّد', 'A sculpted top handle and a gold-tone clasp accent the clean lines of this structured bag. Carry it by hand or over the shoulder.', 'حقيبة يد بخطوط محدّدة ومقبض علوي مقوّس، يزيّنها قفل ذهبي اللون. احمليها باليد أو على الكتف.', 'women', array[]::text[], 4.6, 1350, null, 'Black', 5),
  ('bNew2', 'Bags', 'Soft Everyday Tote (Shein insp.)', 'شنطة كتف يومي', 'Choose cream for a light accent or chocolate brown for a richer contrast. This everyday tote pairs just as easily with jeans as it does with tailored trousers.', 'اختاري اللون الكريمي للمسة فاتحة أو البني الشوكولاتة لتباين أعمق. تنسجم حقيبة التوت اليومية مع الجينز والبنطلون الكلاسيكي على حدّ سواء.', 'women', array['New Color']::text[], 4.5, 900, null, null, 6),
  ('c1', 'Clothing', 'Classic White Tee (Basic)', 'تيشيرت أبيض كلاسيك', 'A classic white tee that works on its own or under a blazer. Tuck it into wide-leg trousers to define the waist, or wear it loose with jeans.', 'تيشيرت أبيض كلاسيكي يمكنكِ ارتداؤه بمفرده أو تحت بليزر. أدخليه في خصر بنطلون واسع الساقين لإبراز الخصر، أو اتركيه منسدلًا مع الجينز.', 'women', array['Essential']::text[], 4.5, 650, null, null, 7),
  ('c2', 'Clothing', 'Tailored Wide-Leg Pants', 'بنطال واسع الساق بقصّة كلاسيكية', 'A defined high waist opens into soft front pleats and a wide leg. Wear with a tucked-in shirt to show the tailoring.', 'بنطال بخصر مرتفع وثنيات أمامية تنسدل في قصّة واسعة الساق. ارتديه مع قميص داخل الخصر لإبراز تفاصيل القصّة.', 'women', array[]::text[], 4.7, 1200, null, 'Beige', 8),
  ('ivory-double-breasted-suit', 'Suits', 'Ivory Double-Breasted Suit', 'بدلة عاجية مزدوجة الصدر', 'An elegant double-breasted blazer paired with tailored wide-leg trousers, designed for timeless sophistication and effortless style.', 'بليزر أنيق مزدوج الصدر مع بنطال واسع الساق بقصّة متقنة، لإطلالة راقية خالدة وأناقة بلا تكلّف.', 'women', array[]::text[], null, 2850, null, null, 9),
  ('satin-elegance-shirt', 'Clothing', 'Satin Elegance Shirt', 'قميص إليغانس من الساتان', 'A pointed collar gives structure to the fluid drape of satin. Leave the neckline open and turn back the cuffs for a relaxed finish.', 'قميص ساتان انسيابي بياقة مدبّبة تضفي على القصّة لمسة كلاسيكية. اتركي الزرّ العلوي مفتوحاً واطوي الأكمام لإطلالة مريحة.', 'women', array[]::text[], null, 950, null, null, 10)
) as s(id, category, name_en, name_ar, description_en, description_ar, gender, tags,
       rating, price, old_price, legacy_stock_color, display_order)
join public.categories c on c.name_en = s.category;

-- Stock uses the exact (product_id, size, color) key, with zero-based option order.
insert into public.product_variants (product_id, size, color, size_order, color_order, stock_quantity, is_active)
select v.*, true from (values
  ('d1', 'XS', 'Champagne', 0, 0, 10),
  ('d1', 'S', 'Champagne', 1, 0, 10),
  ('d1', 'M', 'Champagne', 2, 0, 10),
  ('d1', 'L', 'Champagne', 3, 0, 10),
  ('d1', 'XL', 'Champagne', 4, 0, 10),
  ('d1', 'XS', 'Black', 0, 1, 10),
  ('d1', 'S', 'Black', 1, 1, 10),
  ('d1', 'M', 'Black', 2, 1, 10),
  ('d1', 'L', 'Black', 3, 1, 10),
  ('d1', 'XL', 'Black', 4, 1, 10),
  ('d1', 'XS', 'Olive', 0, 2, 10),
  ('d1', 'S', 'Olive', 1, 2, 10),
  ('d1', 'M', 'Olive', 2, 2, 10),
  ('d1', 'L', 'Olive', 3, 2, 10),
  ('d1', 'XL', 'Olive', 4, 2, 10),
  ('d2', 'XS', 'Beige', 0, 0, 10),
  ('d2', 'S', 'Beige', 1, 0, 10),
  ('d2', 'M', 'Beige', 2, 0, 10),
  ('d2', 'L', 'Beige', 3, 0, 10),
  ('d2', 'XL', 'Beige', 4, 0, 10),
  ('d2', '2XL', 'Beige', 5, 0, 10),
  ('d2', '3XL', 'Beige', 6, 0, 10),
  ('d3', 'XS', 'Yellow', 0, 0, 10),
  ('d3', 'S', 'Yellow', 1, 0, 10),
  ('d3', 'M', 'Yellow', 2, 0, 10),
  ('d3', 'L', 'Yellow', 3, 0, 10),
  ('d3', 'XL', 'Yellow', 4, 0, 10),
  ('d3', 'XS', 'Black', 0, 1, 10),
  ('d3', 'S', 'Black', 1, 1, 10),
  ('d3', 'M', 'Black', 2, 1, 10),
  ('d3', 'L', 'Black', 3, 1, 10),
  ('d3', 'XL', 'Black', 4, 1, 10),
  ('d3', 'XS', 'Blue', 0, 2, 10),
  ('d3', 'S', 'Blue', 1, 2, 10),
  ('d3', 'M', 'Blue', 2, 2, 10),
  ('d3', 'L', 'Blue', 3, 2, 10),
  ('d3', 'XL', 'Blue', 4, 2, 10),
  ('d3', 'XS', 'Baby Blue', 0, 3, 10),
  ('d3', 'S', 'Baby Blue', 1, 3, 10),
  ('d3', 'M', 'Baby Blue', 2, 3, 10),
  ('d3', 'L', 'Baby Blue', 3, 3, 10),
  ('d3', 'XL', 'Baby Blue', 4, 3, 10),
  ('d3', 'XS', 'Brown', 0, 4, 10),
  ('d3', 'S', 'Brown', 1, 4, 10),
  ('d3', 'M', 'Brown', 2, 4, 10),
  ('d3', 'L', 'Brown', 3, 4, 10),
  ('d3', 'XL', 'Brown', 4, 4, 10),
  ('sA', 'XS', 'Taupe', 0, 0, 10),
  ('sA', 'S', 'Taupe', 1, 0, 10),
  ('sA', 'M', 'Taupe', 2, 0, 10),
  ('sA', 'L', 'Taupe', 3, 0, 10),
  ('sA', 'XL', 'Taupe', 4, 0, 10),
  ('sA', '2XL', 'Taupe', 5, 0, 10),
  ('sA', '3XL', 'Taupe', 6, 0, 10),
  ('sB', 'XS', 'Dark Denim', 0, 0, 10),
  ('sB', 'S', 'Dark Denim', 1, 0, 10),
  ('sB', 'M', 'Dark Denim', 2, 0, 10),
  ('sB', 'L', 'Dark Denim', 3, 0, 10),
  ('sB', 'XL', 'Dark Denim', 4, 0, 10),
  ('sB', '2XL', 'Dark Denim', 5, 0, 10),
  ('sB', '3XL', 'Dark Denim', 6, 0, 10),
  ('bNew1', 'One Size', 'Cream', 0, 0, 10),
  ('bNew1', 'One Size', 'Black', 0, 1, 10),
  ('bNew1', 'One Size', 'Brown', 0, 2, 10),
  ('bNew2', 'One Size', 'Cream', 0, 0, 10),
  ('bNew2', 'One Size', 'Chocolate', 0, 1, 10),
  ('c1', 'XS', 'White', 0, 0, 10),
  ('c1', 'S', 'White', 1, 0, 10),
  ('c1', 'M', 'White', 2, 0, 10),
  ('c1', 'L', 'White', 3, 0, 10),
  ('c1', 'XL', 'White', 4, 0, 10),
  ('c1', '2XL', 'White', 5, 0, 10),
  ('c1', '3XL', 'White', 6, 0, 10),
  ('c2', 'XS', 'Cream', 0, 0, 10),
  ('c2', 'S', 'Cream', 1, 0, 10),
  ('c2', 'M', 'Cream', 2, 0, 10),
  ('c2', 'L', 'Cream', 3, 0, 10),
  ('c2', 'XL', 'Cream', 4, 0, 10),
  ('c2', 'XS', 'Black', 0, 1, 10),
  ('c2', 'S', 'Black', 1, 1, 10),
  ('c2', 'M', 'Black', 2, 1, 10),
  ('c2', 'L', 'Black', 3, 1, 10),
  ('c2', 'XL', 'Black', 4, 1, 10),
  ('c2', 'XS', 'Brown', 0, 2, 10),
  ('c2', 'S', 'Brown', 1, 2, 10),
  ('c2', 'M', 'Brown', 2, 2, 10),
  ('c2', 'L', 'Brown', 3, 2, 10),
  ('c2', 'XL', 'Brown', 4, 2, 10),
  ('ivory-double-breasted-suit', 'XS', 'Ivory', 0, 0, 10),
  ('ivory-double-breasted-suit', 'S', 'Ivory', 1, 0, 10),
  ('ivory-double-breasted-suit', 'M', 'Ivory', 2, 0, 10),
  ('ivory-double-breasted-suit', 'L', 'Ivory', 3, 0, 10),
  ('ivory-double-breasted-suit', 'XL', 'Ivory', 4, 0, 10),
  ('ivory-double-breasted-suit', 'XS', 'Baby Blue', 0, 1, 10),
  ('ivory-double-breasted-suit', 'S', 'Baby Blue', 1, 1, 10),
  ('ivory-double-breasted-suit', 'M', 'Baby Blue', 2, 1, 10),
  ('ivory-double-breasted-suit', 'L', 'Baby Blue', 3, 1, 10),
  ('ivory-double-breasted-suit', 'XL', 'Baby Blue', 4, 1, 10),
  ('ivory-double-breasted-suit', 'XS', 'Burgundy', 0, 2, 10),
  ('ivory-double-breasted-suit', 'S', 'Burgundy', 1, 2, 10),
  ('ivory-double-breasted-suit', 'M', 'Burgundy', 2, 2, 10),
  ('ivory-double-breasted-suit', 'L', 'Burgundy', 3, 2, 10),
  ('ivory-double-breasted-suit', 'XL', 'Burgundy', 4, 2, 10),
  ('satin-elegance-shirt', 'XS', 'Brown', 0, 0, 10),
  ('satin-elegance-shirt', 'S', 'Brown', 1, 0, 10),
  ('satin-elegance-shirt', 'M', 'Brown', 2, 0, 10),
  ('satin-elegance-shirt', 'L', 'Brown', 3, 0, 10),
  ('satin-elegance-shirt', 'XL', 'Brown', 4, 0, 10),
  ('satin-elegance-shirt', 'XS', 'Navy', 0, 1, 10),
  ('satin-elegance-shirt', 'S', 'Navy', 1, 1, 10),
  ('satin-elegance-shirt', 'M', 'Navy', 2, 1, 10),
  ('satin-elegance-shirt', 'L', 'Navy', 3, 1, 10),
  ('satin-elegance-shirt', 'XL', 'Navy', 4, 1, 10),
  ('satin-elegance-shirt', 'XS', 'Olive', 0, 2, 10),
  ('satin-elegance-shirt', 'S', 'Olive', 1, 2, 10),
  ('satin-elegance-shirt', 'M', 'Olive', 2, 2, 10),
  ('satin-elegance-shirt', 'L', 'Olive', 3, 2, 10),
  ('satin-elegance-shirt', 'XL', 'Olive', 4, 2, 10)
) as v(product_id, size, color, size_order, color_order, stock_quantity);

-- NULL color means shared gallery. Paths are relative to public/ exactly as in the store.
insert into public.product_images (product_id, color, image_path, display_order, is_active)
select g.*, true from (values
  ('d1', 'Champagne', 'images/satin-champagne-front.png', 0),
  ('d1', 'Champagne', 'images/satin-champagne-side.png', 1),
  ('d1', 'Champagne', 'images/satin-champagne-detail.png', 2),
  ('d1', 'Champagne', 'images/satin-champagne-back.png', 3),
  ('d1', 'Black', 'images/satin-black-front.png', 0),
  ('d1', 'Olive', 'images/satin-olive-front.png', 0),
  ('d2', null, 'images/Soft Knit Bodycon Dress.png', 0),
  ('d3', 'Yellow', 'images/yellow_dress_1.webp', 0),
  ('d3', 'Yellow', 'images/yellow_dress_2.webp', 1),
  ('d3', 'Yellow', 'images/yellow_dress_3.webp', 2),
  ('d3', 'Yellow', 'images/yellow_dress_4.webp', 3),
  ('d3', 'Yellow', 'images/yellow_dress_5.webp', 4),
  ('d3', 'Yellow', 'images/yellow_dress_6.webp', 5),
  ('d3', 'Yellow', 'images/yellow_dress_7.webp', 6),
  ('d3', 'Black', 'images/black_dress_1.webp', 0),
  ('d3', 'Blue', 'images/blue_dress_1.webp', 0),
  ('d3', 'Baby Blue', 'images/babyblue_dress_1.webp', 0),
  ('d3', 'Brown', 'images/brown_dress_1.webp', 0),
  ('sA', null, 'images/Oversized Blazer Set.png', 0),
  ('sB', null, 'images/Dark Utility Denim Set.png', 0),
  ('bNew1', 'Cream', 'images/structured-bag-cream-front.png', 0),
  ('bNew1', 'Black', 'images/structured-bag-black-front.png', 0),
  ('bNew1', 'Brown', 'images/structured-bag-brown-front.png', 0),
  ('bNew2', null, 'images/Soft Everyday Tote.png', 0),
  ('c1', null, 'images/Classic White Tee.png', 0),
  ('c2', 'Cream', 'images/pants-cream-front.png', 0),
  ('c2', 'Black', 'images/pants-black-front.png', 0),
  ('c2', 'Brown', 'images/pants-brown-front.png', 0),
  ('ivory-double-breasted-suit', 'Ivory', 'images/ivory-suit-front.png', 0),
  ('ivory-double-breasted-suit', 'Ivory', 'images/ivory-suit-back.png', 1),
  ('ivory-double-breasted-suit', 'Ivory', 'images/ivory-suit-detail.png', 2),
  ('ivory-double-breasted-suit', 'Baby Blue', 'images/babyblue-suit-front.png', 0),
  ('ivory-double-breasted-suit', 'Burgundy', 'images/burgundy-suit-front.png', 0),
  ('satin-elegance-shirt', 'Brown', 'images/satin-shirt-brown-front.png', 0),
  ('satin-elegance-shirt', 'Navy', 'images/satin-shirt-navy-front.png', 0),
  ('satin-elegance-shirt', 'Olive', 'images/satin-shirt-olive-front.png', 0)
) as g(product_id, color, image_path, display_order);

do $validate$
begin
  if (select count(*) from public.categories where is_active) <> 4
    or (select count(*) from public.products where is_active) <> 11
    or (select count(*) from public.product_variants where is_active) <> 118
    or (select count(*) from public.product_images where is_active) <> 36 then
    raise exception 'Unexpected active catalog counts. Rolling back.';
  end if;
  if exists (
    select from public.products
    where nullif(btrim(description_en), '') is null
       or nullif(btrim(description_ar), '') is null
  ) then
    raise exception 'Incomplete bilingual product descriptions.';
  end if;
  if exists (select from public.product_variants where stock_quantity <> 10)
    or (select sum(stock_quantity) from public.product_variants) <> 1180 then
    raise exception 'Expected 10 demo units per variant and 1180 total.';
  end if;
  if (select count(distinct image_path) from public.product_images) <> 36 then
    raise exception 'Expected 36 distinct demo image paths.';
  end if;
  if exists (
    select from public.product_variants v where not exists (
      select from public.product_images i
      where i.product_id = v.product_id and (i.color = v.color or i.color is null)
        and i.display_order = 0 and i.is_active
    )
  ) or exists (
    select from public.product_images i where not exists (
      select from public.product_variants v
      where v.product_id = i.product_id and (i.color = v.color or i.color is null)
    )
  ) then
    raise exception 'Unmatched image or missing gallery cover. Rolling back.';
  end if;
end;
$validate$;

commit;
