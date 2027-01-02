BEGIN;

ALTER TABLE catalog_releases ADD CONSTRAINT fk_catalog_releases_1 FOREIGN KEY (approved_by) REFERENCES users (id) ON DELETE RESTRICT ON UPDATE RESTRICT;

ALTER TABLE catalog_release_records ADD CONSTRAINT fk_catalog_release_records_1 FOREIGN KEY (release_id) REFERENCES catalog_releases (id) ON DELETE RESTRICT ON UPDATE RESTRICT;

ALTER TABLE catalog_review_items ADD CONSTRAINT fk_catalog_review_items_1 FOREIGN KEY (release_id) REFERENCES catalog_releases (id) ON DELETE RESTRICT ON UPDATE RESTRICT;

ALTER TABLE catalog_review_events ADD CONSTRAINT fk_catalog_review_events_1 FOREIGN KEY (item_id) REFERENCES catalog_review_items (id) ON DELETE RESTRICT ON UPDATE RESTRICT;

ALTER TABLE catalog_review_events ADD CONSTRAINT fk_catalog_review_events_2 FOREIGN KEY (actor_id) REFERENCES users (id) ON DELETE RESTRICT ON UPDATE RESTRICT;

COMMIT;
