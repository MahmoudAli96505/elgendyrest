/*
# Seed initial data for El Gendy Restaurant

1. What this does
- Inserts the full menu from the uploaded menu-data.js: 19 categories, all items in original order.
- Prices like "28/23" become two size options [{label_ar:"كبير",label_en:"Large",price:28},{label_ar:"وسط",label_en:"Medium",price:23}] preserving original value and order (first value = first option).
- Single prices stay in base_price with empty size_options.
- Items with kind "note" get is_note=true, base_price NULL.
- Meat meals (category "el-gendy-meals" meat dishes) get customization options لحمة محمرة/Fried Meat and لحم سلوفان/Cooked Meat, default لحم سلوفان (Cooked Meat).
- Seeds all Ajman delivery areas from ajman-fees.txt with exact fees (2/3/5 AED) and exact Arabic names.
- Seeds one Sharjah area placeholder (fee 5) which the admin can manage.
- Seeds default settings (restaurant info, hours, delivery config).
2. Security
- Data only; no policy changes. Runs as service role via migration.
3. Notes
- Idempotent-ish: guarded by IF NOT EXISTS checks on stable slugs; safe to re-run.
- Products reference categories by slug lookups, not hardcoded uuids.
*/

-- ---------- categories ----------
INSERT INTO categories (slug, name_ar, name_en, sort_order) VALUES
  ('eastern-pizza-l-m','بيتزا شرقي','Eastern Pizza (L/M)',0),
  ('italian-pizza-l-m','بيتزا ايطالية','Italian Pizza (L/M)',1),
  ('whole-chicken','دجاج','Whole Chicken',2),
  ('el-gendy-soup','شوربة الجندي','El Gendy Soup',3),
  ('el-gendy-shawarma','شاورما الجندي','El Gendy Shawarma',4),
  ('el-gendy-sandwich','ساندوتش الجندي','El Gendy Sandwich',5),
  ('sweet-pastries-l-m','فطائر حلوة','Sweet Pastries (L/M)',6),
  ('sweets','الحلويات','Sweets',7),
  ('el-gendy-tajine','طواجن الجندي','El Gendy Tajine',8),
  ('el-gendy-meals','وجبات الجندي','El Gendy Meals',9),
  ('mix-grill-by-plate','مشاوي الجندي بالطبق','Mix Grill by Plate',10),
  ('mix-grill-by-kilo','مشاوي الجندي بالكيلو','Mix Grill by Kilo',11),
  ('dishes-boxes','أطباق وعلب','Dishes & Boxes',12),
  ('pastries-manakish-l-m','فطائر ومناقيش','Pastries & Manakish (L/M)',13),
  ('el-gendy-mahashi','محاشي الجندي','El Gendy Mahashi',14),
  ('mix-sandwich','ساندوتشات متنوعة','Mix Sandwich',15),
  ('pasta','المعكرونات','Pasta',16),
  ('el-gendy-koshary','كشري الجندي','El Gendy Koshary',17),
  ('el-gendy-salad','سلطات الجندي','El Gendy Salad',18)
ON CONFLICT (slug) DO NOTHING;

-- ---------- products ----------
-- helper: insert one product row
CREATE OR REPLACE FUNCTION _eg_insert_product(
  p_slug text, p_name_ar text, p_name_en text, p_price text, p_is_note boolean DEFAULT false
) RETURNS void AS $$
DECLARE
  v_cat uuid;
  v_first numeric;
  v_second numeric;
  v_rest text;
  v_sort integer;
BEGIN
  SELECT id INTO v_cat FROM categories WHERE slug = p_slug;
  IF v_cat IS NULL THEN RETURN; END IF;
  IF EXISTS (SELECT 1 FROM products WHERE name_ar = p_name_ar AND name_en = p_name_en AND category_id = v_cat) THEN RETURN; END IF;
  SELECT COALESCE(MAX(sort_order),-1)+1 INTO v_sort FROM products WHERE category_id = v_cat;

  IF p_is_note THEN
    INSERT INTO products (category_id, name_ar, name_en, base_price, size_options, is_note, sort_order)
    VALUES (v_cat, p_name_ar, p_name_en, NULL, '[]'::jsonb, true, v_sort);
    RETURN;
  END IF;

  IF position('/' in p_price) > 0 THEN
    v_first := split_part(p_price,'/',1)::numeric;
    v_second := split_part(p_price,'/',2)::numeric;
    INSERT INTO products (category_id, name_ar, name_en, base_price, size_options, sort_order)
    VALUES (v_cat, p_name_ar, p_name_en, v_first,
      jsonb_build_array(
        jsonb_build_object('label_ar','كبير','label_en','Large','price',v_first),
        jsonb_build_object('label_ar','وسط','label_en','Medium','price',v_second)
      ), v_sort);
  ELSE
    INSERT INTO products (category_id, name_ar, name_en, base_price, size_options, sort_order)
    VALUES (v_cat, p_name_ar, p_name_en, p_price::numeric, '[]'::jsonb, v_sort);
  END IF;
END;
$$ LANGUAGE plpgsql;

SELECT _eg_insert_product('eastern-pizza-l-m','لحم مفروم','Minced Beef','28/23');
SELECT _eg_insert_product('eastern-pizza-l-m','سجق','Sausage','28/23');
SELECT _eg_insert_product('eastern-pizza-l-m','دجاج','Chicken','27/23');
SELECT _eg_insert_product('eastern-pizza-l-m','مشكل جبن','Mix Cheese','30/25');
SELECT _eg_insert_product('eastern-pizza-l-m','تونة','Tuna','37/22');
SELECT _eg_insert_product('eastern-pizza-l-m','بسطرمة','Pastrami','30/25');
SELECT _eg_insert_product('eastern-pizza-l-m','جمبري','Shrimp','33/28');
SELECT _eg_insert_product('eastern-pizza-l-m','سي فود','Sea Food','33/28');
SELECT _eg_insert_product('eastern-pizza-l-m','بيتزا الجندي','El Gendy Pizza','35/30');

SELECT _eg_insert_product('italian-pizza-l-m','بيبروني','Pepperoni','28/23');
SELECT _eg_insert_product('italian-pizza-l-m','سوبر سوبريم','Super Supreme','28/23');
SELECT _eg_insert_product('italian-pizza-l-m','سوبريم','Supreme','27/22');
SELECT _eg_insert_product('italian-pizza-l-m','مارجريتا','Margarita','22/18');
SELECT _eg_insert_product('italian-pizza-l-m','خضروات','Vegetable','25/20');
SELECT _eg_insert_product('italian-pizza-l-m','ميكس جبن','Mix Cheese','27/22');
SELECT _eg_insert_product('italian-pizza-l-m','بسطرمة','Pastrami','30/25');
SELECT _eg_insert_product('italian-pizza-l-m','لحمة مفروم','Minced Beef','28/24');
SELECT _eg_insert_product('italian-pizza-l-m','دجاج','Chicken','25/20');
SELECT _eg_insert_product('italian-pizza-l-m','سجق','Sausage','25/20');
SELECT _eg_insert_product('italian-pizza-l-m','تونة','Tuna','25/20');
SELECT _eg_insert_product('italian-pizza-l-m','جمبري','Shrimp','30/25');
SELECT _eg_insert_product('italian-pizza-l-m','سي فود','Sea Food','30/25');
SELECT _eg_insert_product('italian-pizza-l-m','بيتزا الجندي','El Gendy Pizza','30/25');

SELECT _eg_insert_product('whole-chicken','دجاج ماكينة كامل','Full Machine Chicken','28');
SELECT _eg_insert_product('whole-chicken','دجاج ماكينة نصف','Half Machine Chicken','19');
SELECT _eg_insert_product('whole-chicken','دجاج ماكينة جريل كامل','Full Machine Grilled Chicken','30');
SELECT _eg_insert_product('whole-chicken','نصف دجاج ماكينة جريل','Half Machine Grilled Chicken','22');

SELECT _eg_insert_product('el-gendy-soup','شوربة لسان عصفور','Orzo Soup','7');
SELECT _eg_insert_product('el-gendy-soup','شوربة عدس','Lentil Soup','7');
SELECT _eg_insert_product('el-gendy-soup','شوربة كوارع مخلية','Boneless Kaware Soup','22');

SELECT _eg_insert_product('el-gendy-shawarma','وجبة شاورما عربي','Arabic Shawarma Meal','12');
SELECT _eg_insert_product('el-gendy-shawarma','سندوتش شاورما صاج','Shawarma Saj Sandwich','6');
SELECT _eg_insert_product('el-gendy-shawarma','صحن شاورما','Shawarma Plate','19');
SELECT _eg_insert_product('el-gendy-shawarma','صحن شاورما بالحمص','Shawarma w/ Chickpeas','23');

SELECT _eg_insert_product('el-gendy-sandwich','فول سادة','Foul Plain','4');
SELECT _eg_insert_product('el-gendy-sandwich','فول زيت حار','Foul Hot Oil','4');
SELECT _eg_insert_product('el-gendy-sandwich','فول زيت زيتون','Foul Olive Oil','4');
SELECT _eg_insert_product('el-gendy-sandwich','فول بالسمن','Foul with Samna','4');
SELECT _eg_insert_product('el-gendy-sandwich','فول اسكندراني','Foul Iskandarani','5');
SELECT _eg_insert_product('el-gendy-sandwich','فول بالبيض المسلوق','Foul w/ Boiled Eggs','6');
SELECT _eg_insert_product('el-gendy-sandwich','فول بالبيض المقلي','Foul w/ Fried Eggs','6');
SELECT _eg_insert_product('el-gendy-sandwich','فول بالبسطرمة','Foul w/ Pastrami','6');
SELECT _eg_insert_product('el-gendy-sandwich','فول بالصلصة','Foul with Sauce','4');
SELECT _eg_insert_product('el-gendy-sandwich','فول ميكس','Foul Mix','4');
SELECT _eg_insert_product('el-gendy-sandwich','فول سجق','Foul Sausage','6');
SELECT _eg_insert_product('el-gendy-sandwich','فلافل','Falafel','4');
SELECT _eg_insert_product('el-gendy-sandwich','فلافل محشية','Falafel Stuffed','4');
SELECT _eg_insert_product('el-gendy-sandwich','فلافل بطاطس','Falafel Potatoes','5');
SELECT _eg_insert_product('el-gendy-sandwich','فلافل بيض','Falafel Eggs','6');
SELECT _eg_insert_product('el-gendy-sandwich','فلافل مشكل','Falafel Mix','5');
SELECT _eg_insert_product('el-gendy-sandwich','بيض بسطرمة','Pastrami Egg','5');
SELECT _eg_insert_product('el-gendy-sandwich','بطاطس صوابع','French Fries','5');
SELECT _eg_insert_product('el-gendy-sandwich','بطاطا مهروسة','Mashed Potato','4');
SELECT _eg_insert_product('el-gendy-sandwich','بطاطس كاتشب','Potato Ketchup','4');
SELECT _eg_insert_product('el-gendy-sandwich','بيض مسلوق','Boiled Eggs','6');
SELECT _eg_insert_product('el-gendy-sandwich','بيض مقلي','Fried Eggs','5');
SELECT _eg_insert_product('el-gendy-sandwich','جبن بالطماطم','Tomato Cheese','4');
SELECT _eg_insert_product('el-gendy-sandwich','شكشوكة','Shakshuka','6');
SELECT _eg_insert_product('el-gendy-sandwich','أومليت كرافت','Omlete Craft','6');
SELECT _eg_insert_product('el-gendy-sandwich','دينامت','Dynamite','6');
SELECT _eg_insert_product('el-gendy-sandwich','بطاطس رومي','Potato Romi','5');
SELECT _eg_insert_product('el-gendy-sandwich','مقالي','Fried Vegetable','4');

SELECT _eg_insert_product('sweet-pastries-l-m','سكر','Sugar','18');
SELECT _eg_insert_product('sweet-pastries-l-m','بغاشة','Baghasha','18');
SELECT _eg_insert_product('sweet-pastries-l-m','كاستر وقشطة','Custard Cream','23/18');
SELECT _eg_insert_product('sweet-pastries-l-m','قشطة وسكر','Creme and Sugar','23/18');
SELECT _eg_insert_product('sweet-pastries-l-m','بسبوسة وقشطة','Basbousa & Creme','25/20');
SELECT _eg_insert_product('sweet-pastries-l-m','كنافة وقشطة','Kunafa & Creme','25/20');
SELECT _eg_insert_product('sweet-pastries-l-m','بسبوسة كنافة قشطة','Basbousa-Kunafa-Creme','25/20');
SELECT _eg_insert_product('sweet-pastries-l-m','نيوتيلا','Nutella','25/20');
SELECT _eg_insert_product('sweet-pastries-l-m','نيوتيلا بالمكسرات','Nutella Nuts','28/23');
SELECT _eg_insert_product('sweet-pastries-l-m','نيوتيلا موز','Nutella Banana','28/23');
SELECT _eg_insert_product('sweet-pastries-l-m','الجندي ميكس','El Gendy Mix','30/25');

SELECT _eg_insert_product('sweets','كنافة قشطة','Konafa with Creme','10');
SELECT _eg_insert_product('sweets','كنافة بالجبنة','Kunafa with Cheese','10');
SELECT _eg_insert_product('sweets','أم علي','Om Ali','12');
SELECT _eg_insert_product('sweets','أرز باللبن','Rice with Milk','7');

SELECT _eg_insert_product('el-gendy-tajine','طاجن خضار باللحم','Tajine Vegetables With Meat','28');
SELECT _eg_insert_product('el-gendy-tajine','طاجن كوارع مخلي','Tagine Kaware Boneless','37');
SELECT _eg_insert_product('el-gendy-tajine','طاجن كوارع ورق عنب','Kaware w/ Vine Leaves','42');
SELECT _eg_insert_product('el-gendy-tajine','طاجن عكاوي','Tajine Akkawi','33');
SELECT _eg_insert_product('el-gendy-tajine','طاجن موزة','Leg of Lamb','40');
SELECT _eg_insert_product('el-gendy-tajine','طاجن كباب حلة','Tajine Kebab Hilla','28');

-- meals: meat dishes get customization options
CREATE OR REPLACE FUNCTION _eg_insert_meal(
  p_name_ar text, p_name_en text, p_price text, p_meat boolean
) RETURNS void AS $$
DECLARE
  v_cat uuid; v_sort integer;
  v_custom jsonb;
BEGIN
  SELECT id INTO v_cat FROM categories WHERE slug = 'el-gendy-meals';
  IF v_cat IS NULL THEN RETURN; END IF;
  IF EXISTS (SELECT 1 FROM products WHERE name_ar = p_name_ar AND name_en = p_name_en AND category_id = v_cat) THEN RETURN; END IF;
  SELECT COALESCE(MAX(sort_order),-1)+1 INTO v_sort FROM products WHERE category_id = v_cat;
  v_custom := CASE WHEN p_meat THEN
    jsonb_build_array(
      jsonb_build_object('id','meat-type','label_ar','لحمة محمرة','label_en','Fried Meat','is_default',false),
      jsonb_build_object('id','meat-type','label_ar','لحم سلوفان','label_en','Cooked Meat','is_default',true)
    )
    ELSE '[]'::jsonb END;
  INSERT INTO products (category_id, name_ar, name_en, base_price, size_options, customization_options, sort_order)
  VALUES (v_cat, p_name_ar, p_name_en, p_price::numeric, '[]'::jsonb, v_custom, v_sort);
END;
$$ LANGUAGE plpgsql;

SELECT _eg_insert_meal('وجبة نص دجاج','Half Chicken Meal','25',false);
SELECT _eg_insert_meal('وجبة نصف دجاجة فحم','Half Charcoal Chicken Meal','29',false);
SELECT _eg_insert_meal('وجبة دجاج صدر','Chicken Breast Meal','20',false);
SELECT _eg_insert_meal('وجبة بامية بالفراخ','Okra Meal w/ Chicken','18',false);
SELECT _eg_insert_meal('وجبة بطاطس بالفراخ','Potato Meal w/ Chicken','18',false);
SELECT _eg_insert_meal('وجبة ملوخية بالفراخ','Molokhia w/ Chicken','18',false);
SELECT _eg_insert_meal('وجبة بسلة بالفراخ','Bazilla w/ Chicken','18',false);
SELECT _eg_insert_meal('وجبة فاصوليا بالفراخ','Fasulia w/ Chicken','18',false);
SELECT _eg_insert_meal('وجبة لوبيا بالفراخ','Lubia w/ Chicken','18',false);
SELECT _eg_insert_meal('وجبة بامية باللحمة','Okra Meal w/ Meat','24',true);
SELECT _eg_insert_meal('وجبة بطاطس باللحمة','Potato Meal w/ Meat','24',true);
SELECT _eg_insert_meal('وجبة ملوخية باللحمة','Molokhia w/ Meat','24',true);
SELECT _eg_insert_meal('وجبة بسلة باللحمة','Bazilla w/ Meat','24',true);
SELECT _eg_insert_meal('وجبة فاصوليا باللحمة','Fasulia w/ Meat','24',true);
SELECT _eg_insert_meal('وجبة لوبيا باللحمة','Lubia w/ Meat','24',true);
-- note row
SELECT _eg_insert_product('el-gendy-meals','جميع الوجبات تقدم مع أرز، شوربة، سلطة، خبز ومخلل','All meals served w/ rice, soup, salad, bread & pickles','',true);

SELECT _eg_insert_product('mix-grill-by-plate','مشكل مشاوي','Mix Grill','33');
SELECT _eg_insert_product('mix-grill-by-plate','مشكل الجندي لحم فقط','Mix Grill Meat Only','46');
SELECT _eg_insert_product('mix-grill-by-plate','ريش غنم','Lamb Sheep','48');
SELECT _eg_insert_product('mix-grill-by-plate','كباب مصري','Egyptian Kebab','35');
SELECT _eg_insert_product('mix-grill-by-plate','طرب ضاني','Tarb Lamb','35');
SELECT _eg_insert_product('mix-grill-by-plate','كفتة مصري','Egyptian Kofta','28');
SELECT _eg_insert_product('mix-grill-by-plate','شيش طاووق','Shish Tawook','27');
SELECT _eg_insert_product('mix-grill-by-plate','دجاجة فحم كاملة','Chicken Charcoal Full','38');
SELECT _eg_insert_product('mix-grill-by-plate','نصف دجاجة فحم','Chicken Charcoal Half','26');

SELECT _eg_insert_product('mix-grill-by-kilo','مشاوي مشكل','Mix Grill (half/kg)','103/59');
SELECT _eg_insert_product('mix-grill-by-kilo','مشاوي مشكل لحم فقط','Mix Grill Meat Only','116/68');
SELECT _eg_insert_product('mix-grill-by-kilo','كباب مصري','Egyptian Kebab','106/66');
SELECT _eg_insert_product('mix-grill-by-kilo','كفتة مصري','Egyptian Kofta','102/58');
SELECT _eg_insert_product('mix-grill-by-kilo','ريش غنم','Sheep Lamb','123/66');
SELECT _eg_insert_product('mix-grill-by-kilo','طرب','Tarb Lamb','123/66');
SELECT _eg_insert_product('mix-grill-by-kilo','شيش طاووق','Shish Tawook','93/53');

SELECT _eg_insert_product('dishes-boxes','سرفيس الجندي كبير','El Gendy Service Big','22');
SELECT _eg_insert_product('dishes-boxes','كبدة اسكندراني','Iskandrani Liver','18');
SELECT _eg_insert_product('dishes-boxes','سجق اسكندراني','Iskandrani Sausage','18');
SELECT _eg_insert_product('dishes-boxes','فول محوج','Mixed Fava Beans','12');
SELECT _eg_insert_product('dishes-boxes','فول زيت حار/زيتون','Foul Hot/Olive Oil','12');
SELECT _eg_insert_product('dishes-boxes','فول سمنة','Foul Butter','12');
SELECT _eg_insert_product('dishes-boxes','فول اسكندراني','Foul Iskandarani','12');
SELECT _eg_insert_product('dishes-boxes','بطاطس مهروسة','Mashed Potato','10');
SELECT _eg_insert_product('dishes-boxes','جبنة بالطماطم','Cheese with Tomato','10');
SELECT _eg_insert_product('dishes-boxes','مسقعة','Moussaka','8');
SELECT _eg_insert_product('dishes-boxes','شكشوكة','Shakshuka','12');
SELECT _eg_insert_product('dishes-boxes','بطاطس مقلية','French Fries','8');
SELECT _eg_insert_product('dishes-boxes','باذنجان مقلي','Fried Eggplant','6');
SELECT _eg_insert_product('dishes-boxes','أومليت كرافت/بسطرمة','Kraft/Pastrami Omlete','12/13');
SELECT _eg_insert_product('dishes-boxes','بيض مسلوق','Boiled Eggs','8');
SELECT _eg_insert_product('dishes-boxes','مشكل مقالي','Mixed Fried Dish','10');
SELECT _eg_insert_product('dishes-boxes','كبدة بالرادة','Liver with Raddah','22');
SELECT _eg_insert_product('dishes-boxes','عجينة طعمية','Falafel Paste','10');

SELECT _eg_insert_product('pastries-manakish-l-m','ميكس دجاج (دجاج - كرافت)','Chicken Mix','24');
SELECT _eg_insert_product('pastries-manakish-l-m','ميكس لحم (لحم - كرافت)','Meat Mix','25');
SELECT _eg_insert_product('pastries-manakish-l-m','ميكس سجق (سجق- كرافت)','Sausage Mix','25');
SELECT _eg_insert_product('pastries-manakish-l-m','ميكس تونة (تونة- كرافت)','Tuna Mix','24');
SELECT _eg_insert_product('pastries-manakish-l-m','ميكس مرتديلا (مرتديلا- كرافت)','Murtadella Mix','24');
SELECT _eg_insert_product('pastries-manakish-l-m','فطيرة شاورما','Pastrie Shawarma','24/19');
SELECT _eg_insert_product('pastries-manakish-l-m','مشكل لحوم','Mix Meat','30/25');
SELECT _eg_insert_product('pastries-manakish-l-m','خضروات','Vegetables','22/17');
SELECT _eg_insert_product('pastries-manakish-l-m','جبنة رومي','Roomi Cheese','23/18');
SELECT _eg_insert_product('pastries-manakish-l-m','جبنة كرافت','Kraft Cheese','22/17');
SELECT _eg_insert_product('pastries-manakish-l-m','مشكل جبن','Mix Cheese','26/22');
SELECT _eg_insert_product('pastries-manakish-l-m','لحم مفروم','Minced Beef','26/22');
SELECT _eg_insert_product('pastries-manakish-l-m','سجق','Sausage','23/18');
SELECT _eg_insert_product('pastries-manakish-l-m','بسطرمة','Pastrami','27/23');
SELECT _eg_insert_product('pastries-manakish-l-m','دجاج','Chicken','23/18');
SELECT _eg_insert_product('pastries-manakish-l-m','سي فود','Sea Food','30/25');
SELECT _eg_insert_product('pastries-manakish-l-m','مشلتت سمن بلدي','Oriental Mshlatt','40/30');
SELECT _eg_insert_product('pastries-manakish-l-m','منقوشة جبنة','Cheese Manakish','10');
SELECT _eg_insert_product('pastries-manakish-l-m','منقوشة زعتر','Thyme Manakish','8');
SELECT _eg_insert_product('pastries-manakish-l-m','منقوشة لحمة','Meat Manakish','10');
SELECT _eg_insert_product('pastries-manakish-l-m','جبنة وزعتر','Cheese & Thyme','10');
SELECT _eg_insert_product('pastries-manakish-l-m','منقوشة سجق','Sausage Manakish','10');
SELECT _eg_insert_product('pastries-manakish-l-m','منقوشة مرتديلا','Mortadella Manakish','10');

SELECT _eg_insert_product('el-gendy-mahashi','محشي ملفوف','Stuffed Cabbage','15');
SELECT _eg_insert_product('el-gendy-mahashi','محشي ورق عنب','Stuffed Grape Leaves','15');
SELECT _eg_insert_product('el-gendy-mahashi','محشي كوسة','Zucchini','20');
SELECT _eg_insert_product('el-gendy-mahashi','محشي باذنجان','Eggplant','20');
SELECT _eg_insert_product('el-gendy-mahashi','محشي مشكل','Mix Stuffed','23');
SELECT _eg_insert_product('el-gendy-mahashi','ممبار','Mumbar','29');
SELECT _eg_insert_product('el-gendy-mahashi','فرد حمام سادة','Pigeons Stuffed Plain','27');
SELECT _eg_insert_product('el-gendy-mahashi','وجبة فرد حمام محشي','Pigeons Stuffed Plain','38');
SELECT _eg_insert_product('el-gendy-mahashi','مشكل محاشي مع ممبار','Mix Stuffed Mumbar','30');
SELECT _eg_insert_product('el-gendy-mahashi','وجبة نصف بط مع الأرز','Duck Meal with Rice','45');

SELECT _eg_insert_product('mix-sandwich','كبدة اسكندراني','Iskandarani Liver','6');
SELECT _eg_insert_product('mix-sandwich','سجق اسكندراني','Iskandarani Sausage','6');
SELECT _eg_insert_product('mix-sandwich','كبدة بالرادة','Liver with Bran','8');
SELECT _eg_insert_product('mix-sandwich','حواوشي','Hawawshi','12');
SELECT _eg_insert_product('mix-sandwich','حواوشي بالجبنة','Hawawshi Cheese','13');
SELECT _eg_insert_product('mix-sandwich','حواوشي فحم','Hawawshi Charcoal','13');
SELECT _eg_insert_product('mix-sandwich','حواوشي  فحم','Hawawshi Cheese Charcoal','15');
SELECT _eg_insert_product('mix-sandwich','رغيف كفتة','Kofta','13');
SELECT _eg_insert_product('mix-sandwich','رغيف كباب','Kebab','13');
SELECT _eg_insert_product('mix-sandwich','رغيف طرب','Tarab','13');
SELECT _eg_insert_product('mix-sandwich','شيش طاووق','Shish Tawook','11');

SELECT _eg_insert_product('pasta','معكرونة سادة','Plain Pasta','11');
SELECT _eg_insert_product('pasta','معكرونة بالسجق','Sojuk Pasta','15');
SELECT _eg_insert_product('pasta','مكرونة بالكبدة','Liver Pasta','15');
SELECT _eg_insert_product('pasta','معكرونة بالكفتة','Kofta Pasta','18');
SELECT _eg_insert_product('pasta','مكرونة بشاميل','Bechamel Macaroni','18');
SELECT _eg_insert_product('pasta','مكرونة لحم مفروم','Minced Meat Pasta','17');

SELECT _eg_insert_product('el-gendy-koshary','كشري عادي','Koshary Normal','10');
SELECT _eg_insert_product('el-gendy-koshary','كشري سوبر','Koshary Super','12');
SELECT _eg_insert_product('el-gendy-koshary','كشري بالكبدة','Koshary with Liver','18');
SELECT _eg_insert_product('el-gendy-koshary','كشري بالسجق','Koshari with Sausage','18');
SELECT _eg_insert_product('el-gendy-koshary','كشري باللحم المفروم','Koshari w/ Minced Meat','17');
SELECT _eg_insert_product('el-gendy-koshary','كشري شاورما','Shawarma Koshari','18');

SELECT _eg_insert_product('el-gendy-salad','سلطة خضراء بلدي','Oriental Salad','5');
SELECT _eg_insert_product('el-gendy-salad','فتوش','Fattoush','10');
SELECT _eg_insert_product('el-gendy-salad','متبل','Mutabbal','8');
SELECT _eg_insert_product('el-gendy-salad','حمص','Hummus','8');

-- ---------- delivery areas ----------
INSERT INTO delivery_areas (emirate, name_ar, fee, sort_order)
SELECT 'ajman', a.name, a.fee::numeric, a.ord FROM (VALUES
  ('الراشدية1',2,0),('الراشدية2',2,1),('الراشدية3',2,2),
  ('النعيمية1',3,3),('النعيمية2',3,4),('النعيمية3',3,5),
  ('الرميلة1',3,6),('الرميلة2',3,7),('الرميلة3',3,8),
  ('البستان',3,9),('الكورنيش',3,10),('ليوارة1',3,11),('ليوارة2',3,12),
  ('النخيل',3,13),('النخيل1',3,14),('النخيل2',3,15),('الوان',3,16),
  ('المنطقة الحرة',3,17),('مرسى عجمان',3,18),('دوار فيرونا',3,19),
  ('الجرف 1',5,20),('الجرف 2 ',5,21),('الجرف الصناعية 1 ',5,22),
  ('الجرف الصناعية 2 ',5,23),('الجرف الصناعية 3 ',5,24),
  ('عجمان الصناعية 1',5,25),('عجمان الصناعية 2 ',5,26),
  ('الصافية',5,27),('الزورا',5,28),('مشيرف',5,29),('الحميدية',5,30),
  ('الروضة',5,31),('المويهات 1',5,32),('المويهات 2 ',5,33),('المويهات 3 ',5,34)
) AS a(name, fee, ord)
WHERE NOT EXISTS (SELECT 1 FROM delivery_areas WHERE emirate='ajman' AND name_ar = a.name);

INSERT INTO delivery_areas (emirate, name_ar, name_en, fee, sort_order)
SELECT 'sharjah','شارjah','Sharjah',5,0
WHERE NOT EXISTS (SELECT 1 FROM delivery_areas WHERE emirate='sharjah');

UPDATE delivery_areas SET name_ar='شارjah' WHERE emirate='sharjah' AND name_ar='شارjah';

-- fix accidental latin chars in sharjah name
UPDATE delivery_areas SET name_ar = 'الشارقة', name_en='Sharjah (enter your area)' WHERE emirate='sharjah' AND name_ar <> 'الشارقة';

-- ---------- settings ----------
INSERT INTO settings (key, value) VALUES
  ('restaurant', '{"name_ar":"مطعم الجندي","name_en":"El Gendy Restaurant","logo_url":"","description_ar":"مطعم الجندي - ألذ المأكولات المصرية الأصيلة في الإمارات. مشاوي، بيتزا، شاورما، محاشي وحلويات مصرية بيتية.","description_en":"El Gendy Restaurant - authentic Egyptian cuisine in the UAE. Grills, pizza, shawarma, mahashi and homemade Egyptian sweets.","phone":"","whatsapp":"","email":"","address_ar":"","address_en":"","hours_ar":"","hours_en":"","announcement_ar":"","announcement_en":"","announcement_active":false,"currency":"AED"}'::jsonb)
ON CONFLICT (key) DO NOTHING;

INSERT INTO settings (key, value) VALUES
  ('delivery', '{"min_order":0,"free_delivery_threshold":0,"delivery_enabled":true,"pickup_enabled":true}'::jsonb)
ON CONFLICT (key) DO NOTHING;