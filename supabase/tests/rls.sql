\set ON_ERROR_STOP on
insert into auth.users (id, email) values ('11111111-1111-1111-1111-111111111111','a@x'), ('22222222-2222-2222-2222-222222222222','b@x');
select count(*) as profiles_auto from user_data.profiles;
-- catalogue écrit par le serveur
insert into catalog.brands (name, name_norm) values ('Creed','creed');
insert into catalog.fragrances (slug, name, brand_id, dedupe_key, search_text) select 'creed-aventus','Aventus', id, 'creed|aventus|', 'creed aventus' from catalog.brands;
-- utilisateur A
set role authenticated; set request.jwt.claim.sub = '11111111-1111-1111-1111-111111111111';
insert into user_data.journal_entries (fragrance_id, overall_rating) select id, 8.5 from catalog.fragrances;
insert into user_data.journal_ratings (entry_id, criterion, value) select id, 'sillage', 7 from user_data.journal_entries;
select count(*) as a_voit_ses_entrees from user_data.journal_entries;
select count(*) as a_lit_catalogue from catalog.fragrances;
-- A ne peut pas écrire le catalogue
do $$ begin insert into catalog.brands (name, name_norm) values ('X','x'); raise exception 'ECHEC: écriture catalogue permise'; exception when insufficient_privilege then raise notice 'OK: écriture catalogue refusée'; end $$;
-- utilisateur B
set request.jwt.claim.sub = '22222222-2222-2222-2222-222222222222';
select count(*) as b_voit_entrees_de_a from user_data.journal_entries;
do $$ begin insert into user_data.collection_items (user_id, fragrance_id) select '11111111-1111-1111-1111-111111111111', id from catalog.fragrances; raise exception 'ECHEC: B écrit pour A'; exception when insufficient_privilege then raise notice 'OK: B ne peut pas écrire chez A'; end $$;
-- contraintes
do $$ begin insert into user_data.journal_entries (overall_rating) values (5); raise exception 'ECHEC'; exception when check_violation then raise notice 'OK: parfum obligatoire (catalogue ou manuel)'; end $$;
do $$ begin insert into user_data.journal_entries (fragrance_id, overall_rating) select id, 11 from catalog.fragrances; raise exception 'ECHEC'; exception when check_violation then raise notice 'OK: note > 10 refusée'; end $$;
reset role;
