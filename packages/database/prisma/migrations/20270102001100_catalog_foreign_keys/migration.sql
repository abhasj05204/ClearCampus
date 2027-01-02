BEGIN;

ALTER TABLE college_groups ADD CONSTRAINT fk_college_groups_1 FOREIGN KEY (source_id) REFERENCES data_sources (id) ON DELETE RESTRICT ON UPDATE RESTRICT;

ALTER TABLE districts ADD CONSTRAINT fk_districts_1 FOREIGN KEY (state_id) REFERENCES states (id) ON DELETE RESTRICT ON UPDATE RESTRICT;

ALTER TABLE colleges ADD CONSTRAINT fk_colleges_1 FOREIGN KEY (group_id) REFERENCES college_groups (id) ON DELETE RESTRICT ON UPDATE RESTRICT;

ALTER TABLE colleges ADD CONSTRAINT fk_colleges_2 FOREIGN KEY (district_id) REFERENCES districts (id) ON DELETE RESTRICT ON UPDATE RESTRICT;

ALTER TABLE colleges ADD CONSTRAINT fk_colleges_3 FOREIGN KEY (source_id) REFERENCES data_sources (id) ON DELETE RESTRICT ON UPDATE RESTRICT;

ALTER TABLE colleges ADD CONSTRAINT fk_colleges_4 FOREIGN KEY (establishment_address_source_id) REFERENCES data_sources (id) ON DELETE RESTRICT ON UPDATE RESTRICT;

ALTER TABLE colleges ADD CONSTRAINT fk_colleges_5 FOREIGN KEY (dte_identity_source_id) REFERENCES data_sources (id) ON DELETE RESTRICT ON UPDATE RESTRICT;

ALTER TABLE universities ADD CONSTRAINT fk_universities_1 FOREIGN KEY (district_id) REFERENCES districts (id) ON DELETE RESTRICT ON UPDATE RESTRICT;

ALTER TABLE universities ADD CONSTRAINT fk_universities_2 FOREIGN KEY (source_id) REFERENCES data_sources (id) ON DELETE RESTRICT ON UPDATE RESTRICT;

ALTER TABLE universities ADD CONSTRAINT fk_universities_3 FOREIGN KEY (recognition_source_id) REFERENCES data_sources (id) ON DELETE RESTRICT ON UPDATE RESTRICT;

ALTER TABLE college_affiliations ADD CONSTRAINT fk_college_affiliations_1 FOREIGN KEY (college_id) REFERENCES colleges (id) ON DELETE RESTRICT ON UPDATE RESTRICT;

ALTER TABLE college_affiliations ADD CONSTRAINT fk_college_affiliations_2 FOREIGN KEY (university_id) REFERENCES universities (id) ON DELETE RESTRICT ON UPDATE RESTRICT;

ALTER TABLE college_affiliations ADD CONSTRAINT fk_college_affiliations_3 FOREIGN KEY (source_id) REFERENCES data_sources (id) ON DELETE RESTRICT ON UPDATE RESTRICT;

ALTER TABLE departments ADD CONSTRAINT fk_departments_1 FOREIGN KEY (college_id) REFERENCES colleges (id) ON DELETE RESTRICT ON UPDATE RESTRICT;

ALTER TABLE departments ADD CONSTRAINT fk_departments_2 FOREIGN KEY (source_id) REFERENCES data_sources (id) ON DELETE RESTRICT ON UPDATE RESTRICT;

ALTER TABLE institution_relationships ADD CONSTRAINT fk_institution_relationships_1 FOREIGN KEY (college_id) REFERENCES colleges (id) ON DELETE RESTRICT ON UPDATE RESTRICT;

ALTER TABLE institution_relationships ADD CONSTRAINT fk_institution_relationships_2 FOREIGN KEY (university_id) REFERENCES universities (id) ON DELETE RESTRICT ON UPDATE RESTRICT;

ALTER TABLE institution_relationships ADD CONSTRAINT fk_institution_relationships_3 FOREIGN KEY (parent_college_id) REFERENCES colleges (id) ON DELETE RESTRICT ON UPDATE RESTRICT;

ALTER TABLE institution_relationships ADD CONSTRAINT fk_institution_relationships_4 FOREIGN KEY (source_id) REFERENCES data_sources (id) ON DELETE RESTRICT ON UPDATE RESTRICT;

ALTER TABLE college_programs ADD CONSTRAINT fk_college_programs_1 FOREIGN KEY (college_id) REFERENCES colleges (id) ON DELETE RESTRICT ON UPDATE RESTRICT;

ALTER TABLE college_programs ADD CONSTRAINT fk_college_programs_2 FOREIGN KEY (university_id) REFERENCES universities (id) ON DELETE RESTRICT ON UPDATE RESTRICT;

ALTER TABLE college_programs ADD CONSTRAINT fk_college_programs_3 FOREIGN KEY (affiliation_id) REFERENCES college_affiliations (id) ON DELETE RESTRICT ON UPDATE RESTRICT;

ALTER TABLE college_programs ADD CONSTRAINT fk_college_programs_4 FOREIGN KEY (course_id) REFERENCES courses (id) ON DELETE RESTRICT ON UPDATE RESTRICT;

ALTER TABLE college_programs ADD CONSTRAINT fk_college_programs_5 FOREIGN KEY (department_id) REFERENCES departments (id) ON DELETE RESTRICT ON UPDATE RESTRICT;

ALTER TABLE college_programs ADD CONSTRAINT fk_college_programs_6 FOREIGN KEY (specialization_id) REFERENCES specializations (id) ON DELETE RESTRICT ON UPDATE RESTRICT;

ALTER TABLE college_programs ADD CONSTRAINT fk_college_programs_7 FOREIGN KEY (source_id) REFERENCES data_sources (id) ON DELETE RESTRICT ON UPDATE RESTRICT;

ALTER TABLE college_programs ADD CONSTRAINT fk_college_programs_8 FOREIGN KEY (affiliation_id, college_id, university_id) REFERENCES college_affiliations (id, college_id, university_id) ON DELETE RESTRICT ON UPDATE RESTRICT;

ALTER TABLE college_programs ADD CONSTRAINT fk_college_programs_9 FOREIGN KEY (department_id, college_id) REFERENCES departments (id, college_id) ON DELETE RESTRICT ON UPDATE RESTRICT;

COMMIT;
