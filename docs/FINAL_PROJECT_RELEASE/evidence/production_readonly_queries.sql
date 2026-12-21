SELECT status, COUNT(*) AS n FROM SurveyResponse GROUP BY status;
SELECT
  SUM(JSON_SEARCH(questions, 'one', 'jump_to_page',      NULL, '$[*].logic.actions[*].type') IS NOT NULL) AS with_jump_to_page,
  SUM(JSON_SEARCH(questions, 'one', 'jump_to_block',     NULL, '$[*].logic.actions[*].type') IS NOT NULL) AS with_jump_to_block,
  SUM(JSON_SEARCH(questions, 'one', 'terminate_survey',  NULL, '$[*].logic.actions[*].type') IS NOT NULL) AS with_terminate,
  SUM(JSON_SEARCH(questions, 'one', 'disable_completion',NULL, '$[*].logic.actions[*].type') IS NOT NULL) AS with_disable_completion,
  SUM(JSON_SEARCH(questions, 'one', 'nps',               NULL, '$[*].type') IS NOT NULL) AS with_nps,
  COUNT(*) AS surveys
FROM Survey;
SELECT COUNT(*) AS legacy_conditional_logic FROM Survey WHERE JSON_SEARCH(questions, 'one', 'dependsOn', NULL, '$[*].conditionalLogic.*') IS NOT NULL;
SELECT COUNT(*) AS non_array_answers FROM SurveyResponse WHERE JSON_TYPE(answers) <> 'ARRAY';
