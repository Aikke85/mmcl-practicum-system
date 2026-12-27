-- Rate your company follows the blank OVPAA-030K form aike supplied on 2026-12-13
-- ("Student Evaluation on Practicum Host Company and Training", Rev 00, May 13, 2016).
-- The form groups its statements in two parts, offers NA, and has a comment box after each part.

-- A heading for a group of statements (NULL = no heading).
alter table public.evaluation_criterion
  add column if not exists section text;

-- One comment per part: {"<section heading>": "<text>"}. `comments` keeps the joined text for every display.
alter table public.hte_evaluation
  add column if not exists section_comments jsonb;

-- The six host placeholders stop being asked. They stay (inactive) so earlier ratings keep their labels.
update public.evaluation_criterion
   set active = false
 where kind = 'host'
   and source = 'Placeholder until the current OVPAA-030K items are collected';

-- The 22 statements of OVPAA-030K, in the form's order. Skipped if they are already there.
insert into public.evaluation_criterion (kind, sort, section, label, source, active)
select 'host', s.sort, s.section, s.label, 'OVPAA-030K Rev 00 (May 13, 2016), blank form supplied by aike 2026-12-13', true
  from (values
    (100, 'Part I: Evaluation on practicum host company', 'I was given an orientation about the company rules, regulations, and enough explanation of my practicum assignment at the beginning of the training.'),
    (101, 'Part I: Evaluation on practicum host company', 'The employees I worked with served as resource persons, sharing ideas and materials.'),
    (102, 'Part I: Evaluation on practicum host company', 'The people I worked with were perceptive of my needs.'),
    (103, 'Part I: Evaluation on practicum host company', 'The practicum supervisor spent time observing my performance.'),
    (104, 'Part I: Evaluation on practicum host company', 'The practicum supervisor provided me with enough constructive criticism.'),
    (105, 'Part I: Evaluation on practicum host company', 'The practicum supervisor sufficiently answered my questions and clarifications.'),
    (106, 'Part I: Evaluation on practicum host company', 'The practicum supervisor was objective when critiquing my skills.'),
    (107, 'Part I: Evaluation on practicum host company', 'The demands placed upon me were realistic in this practicum experience.'),
    (108, 'Part I: Evaluation on practicum host company', 'I felt comfortable in my overall relationship with the people in the host company.'),
    (109, 'Part I: Evaluation on practicum host company', 'The practicum supervisor was fair in her/his judgment of my skills.'),
    (110, 'Part I: Evaluation on practicum host company', 'I benefited from the supervision provided by the practicum supervisor.'),
    (111, 'Part I: Evaluation on practicum host company', 'I was given sufficient opportunities for the development of my skills and abilities.'),
    (112, 'Part I: Evaluation on practicum host company', 'The practicum supervisor served a good professional model.'),
    (113, 'Part I: Evaluation on practicum host company', 'The company promotes a healthy working environment.'),
    (200, 'Part II: Evaluation on practicum training', 'The training permitted me to generate the minimum number of direct contact hours required within a specified timeframe.'),
    (201, 'Part II: Evaluation on practicum training', 'The training provided me with experiences that encouraged and developed my interpersonal skills.'),
    (202, 'Part II: Evaluation on practicum training', 'The training provided me with experiences that encouraged and developed my technical skills.'),
    (203, 'Part II: Evaluation on practicum training', 'The training provided me with experiences that encouraged and developed my analytical skills.'),
    (204, 'Part II: Evaluation on practicum training', 'The training provided me with experiences that encouraged and developed my management skills.'),
    (205, 'Part II: Evaluation on practicum training', 'The training provided me with experiences that encouraged and developed my customer relations skills.'),
    (206, 'Part II: Evaluation on practicum training', 'Facilities and equipment are adequate and made available for the training.'),
    (207, 'Part II: Evaluation on practicum training', 'Overall, the establishment provided me with a good on-the-job training.')
  ) as s(sort, section, label)
 where not exists (
   select 1 from public.evaluation_criterion c where c.kind = 'host' and c.label = s.label
 );
