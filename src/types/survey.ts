export type QuestionType =
  | 'text'
  | 'multipleChoice'
  | 'checkboxes'
  | 'likert5'
  | 'likert7'
  | 'likert10'
  | 'matrix'
  | 'ranking'
  | 'fileUpload'
  | 'signature'
  | 'payment'
  | 'recaptcha'
  | 'content'
  | 'hiddenField'
  | 'calculatedField'
  | 'nps';

export type QuestionBlockType =
  | 'shortText'
  | 'longText'
  | 'number'
  | 'email'
  | 'phoneNumber'
  | 'link'
  | 'date'
  | 'time'
  | 'dateRange'
  | 'multipleChoice'
  | 'dropdown'
  | 'checkboxes'
  | 'multiSelect'
  | 'rating'
  | 'linearScale'
  | 'nps'
  | 'ranking'
  | 'matrix'
  | 'fileUpload'
  | 'signature'
  | 'hiddenField'
  | 'calculatedField'
  | 'payment'
  | 'recaptcha'
  | 'title'
  | 'heading'
  | 'heading1'
  | 'heading2'
  | 'heading3'
  | 'textBlock'
  | 'label'
  | 'divider'
  | 'pageBreak'
  | 'image'
  | 'video'
  | 'audio'
  | 'embed';

export type QuestionInputType =
  | 'text'
  | 'textarea'
  | 'number'
  | 'email'
  | 'tel'
  | 'url'
  | 'date'
  | 'time'
  | 'dateRange';

export type MediaType = 'image' | 'video' | 'gif';

export interface Media {
  type: MediaType;
  url: string;
}

export interface QuestionOption {
  id: string;
  text: string;
  media?: Media;
  value?: string;
  /** When the question randomizes its options this option keeps its position (e.g. "None of the above"). */
  fixed?: boolean;
  /** Optional jump destination (question id) used when this option is selected. */
  jumpToQuestionId?: string;
}

export interface ConditionalLogic {
  dependsOn: string;
  operator: 'equals' | 'notEquals' | 'isAnswered' | 'isNotAnswered';
  value?: string;
}

export type LogicConditionOperator =
  | 'is'
  | 'isNot'
  | 'isEmpty'
  | 'isNotEmpty'
  | 'isAnyOf'
  | 'isNotAnyOf'
  | 'greaterThan'
  | 'greaterThanOrEqual'
  | 'lessThan'
  | 'lessThanOrEqual';

export interface LogicCondition {
  id: string;
  questionId: string;
  operator: LogicConditionOperator;
  values: string[];
}

export interface LogicActionShowBlock {
  id: string;
  type: 'show_block' | 'hide_block';
  targetId: string;
}

export interface LogicActionEnableBlock {
  id: string;
  type: 'enable_block' | 'disable_block';
  targetId: string;
}

export interface LogicActionJumpToPage {
  id: string;
  type: 'jump_to_page';
  page: number;
}

/** Skip to the page that contains the target question (forward only). */
export interface LogicActionJumpToBlock {
  id: string;
  type: 'jump_to_block';
  targetId: string;
}

/** Skip every later question and go straight to submission. */
export interface LogicActionJumpToSubmit {
  id: string;
  type: 'jump_to_submit';
}

/** Why a survey ended early; selects the end screen the respondent sees. */
export type TerminationOutcome = 'terminated' | 'over_quota' | 'quality';

/** Ends the survey: the respondent sees a termination screen and cannot continue or submit. */
export interface LogicActionTerminate {
  id: string;
  type: 'terminate_survey';
  title?: string;
  message?: string;
  /** Which end screen the respondent sees. Defaults to a plain screen-out ('terminated'). */
  outcome?: TerminationOutcome;
}

export interface LogicActionCalculate {
  id: string;
  type: 'calculate';
  fieldName: string;
  operator: 'assign' | 'add' | 'subtract' | 'multiply' | 'divide';
  value: string | number;
}

export interface LogicActionRequireAnswer {
  id: string;
  type: 'require_answer';
  targetId: string;
}

export interface LogicActionDisableCompletion {
  id: string;
  type: 'disable_completion';
}

export type LogicAction =
  | LogicActionShowBlock
  | LogicActionEnableBlock
  | LogicActionJumpToPage
  | LogicActionJumpToBlock
  | LogicActionJumpToSubmit
  | LogicActionTerminate
  | LogicActionCalculate
  | LogicActionRequireAnswer
  | LogicActionDisableCompletion;

/** A nested condition group with its own AND / OR, combined with the rule's other conditions by `match`. */
export interface LogicConditionGroup {
  id: string;
  match: 'all' | 'any';
  conditions: LogicCondition[];
}

export interface QuestionLogic {
  enabled?: boolean;
  match?: 'all' | 'any';
  conditions: LogicCondition[];
  groups?: LogicConditionGroup[];
  actions: LogicAction[];
}

export interface NpsFollowUpConfig {
  enabled?: boolean;
  required?: boolean;
  promoterPrompt?: string;
  passivePrompt?: string;
  detractorPrompt?: string;
}

export interface Question {
  id: string;
  type: QuestionType;
  text: string;
  description?: string;
  isRequired: boolean;
  options: QuestionOption[];
  maxSelections?: number;
  /** Text validation: minimum / maximum number of characters. */
  minLength?: number;
  maxLength?: number;
  /** Number validation: minimum / maximum numeric value. */
  minValue?: number;
  maxValue?: number;
  /** Date and date-range validation: earliest / latest `yyyy-MM-dd`. */
  minDate?: string;
  maxDate?: string;
  /** Time validation: earliest / latest `HH:mm`. */
  minTime?: string;
  maxTime?: string;
  media?: Media;
  figmaPrototypeUrl?: string;
  figmaScreenshot?: string;
  conditionalLogic?: ConditionalLogic;
  customLikertLabels?: boolean;
  isVisible?: boolean;
  blockType?: QuestionBlockType;
  inputType?: QuestionInputType;
  placeholder?: string;
  badgeType?: 'off' | 'letters' | 'numbers';
  allowOther?: boolean;
  scale?: number;
  scaleStart?: number;
  scaleEnd?: number;
  scaleStep?: number;
  scaleLeftLabel?: string;
  scaleCenterLabel?: string;
  scaleRightLabel?: string;
  matrixColumns?: QuestionOption[];
  mediaUrl?: string;
  embedUrl?: string;
  contentKind?: 'text' | 'title' | 'heading' | 'heading1' | 'heading2' | 'heading3' | 'label' | 'image' | 'video' | 'audio' | 'embed' | 'divider' | 'pageBreak';
  fieldKey?: string;
  fieldDefaultValue?: string;
  fieldName?: string;
  fieldValueType?: 'number' | 'string' | 'boolean' | 'text';
  fieldInitialValue?: string | number | boolean;
  logic?: QuestionLogic;
  /** Randomize the order of the options (choice / ranking blocks). Options with `fixed` keep their position. */
  randomizeOptions?: boolean;
  /** Questions with the same key on the same page are shuffled among themselves. Empty = fixed position. */
  randomizationGroup?: string;
  /** NPS blocks: optional follow-up question shown after a score is selected. */
  npsFollowUp?: NpsFollowUpConfig;
  recordingEnabled?: boolean;
  recordingRequired?: boolean;
}

export interface RankingAnswerValue {
  kind: 'ranking';
  orderedOptionIds: string[];
}

export interface MatrixAnswerValue {
  kind: 'matrix';
  selections: Record<string, string>;
}

export interface UploadedFileValue {
  name: string;
  type: string;
  size: number;
  lastModified: number;
  dataUrl: string;
}

export interface FileUploadAnswerValue {
  kind: 'fileUpload';
  files: UploadedFileValue[];
}

export interface SignatureAnswerValue {
  kind: 'signature';
  dataUrl: string;
  signedAt?: string;
}

export interface VerificationAnswerValue {
  kind: 'verification';
  verified: boolean;
  provider?: string;
}

export interface PaymentAnswerValue {
  kind: 'payment';
  confirmed: boolean;
  confirmedAt?: string;
  checkoutUrl?: string;
}

export type AnswerValue =
  | string
  | string[]
  | RankingAnswerValue
  | MatrixAnswerValue
  | FileUploadAnswerValue
  | SignatureAnswerValue
  | VerificationAnswerValue
  | PaymentAnswerValue;

export interface SurveyAppearance {
  themeMode?: 'custom' | 'system' | 'light' | 'dark';
  colors?: {
    background?: string;
    cardBackground?: string;
    text?: string;
    primary?: string;
    primaryForeground?: string;
    border?: string;
    progress?: string;
  };
  fonts?: {
    heading?: string;
    body?: string;
    source?: 'system' | 'google' | 'custom';
  };
  layout?: {
    width?: 'narrow' | 'compact' | 'standard' | 'wide' | 'full';
    cardStyle?: 'soft' | 'flat' | 'outlined' | 'sharp' | 'outline' | 'minimal' | 'elevated';
    questionSpacing?: 'compact' | 'comfortable' | 'relaxed' | 'spacious';
    outline?: 'none' | 'subtle' | 'strong';
    showProductBranding?: boolean;
  };
  inputs?: {
    style?: 'rounded' | 'square' | 'underline';
    borderWidth?: number;
  };
  buttons?: {
    style?: 'pill' | 'rounded' | 'square';
    shadow?: boolean;
  };
  progressBar?: {
    enabled?: boolean;
    position?: 'top' | 'bottom';
  };
  customCss?: string;
}

export interface SurveyBrandingAsset {
  url?: string;
  alt?: string;
  width?: number;
  height?: 'sm' | 'md' | 'lg';
}

export interface SurveyBranding {
  /** Legacy string URL or structured asset object. */
  logo?: string | SurveyBrandingAsset;
  coverImage?: string | SurveyBrandingAsset;
}

export interface SurveyShareMeta {
  title?: string;
  description?: string;
  image?: string;
  /** Open Graph fields written by the share-metadata editor card. */
  ogTitle?: string;
  ogDescription?: string;
  ogImageUrl?: string;
}

export interface SurveySeo {
  title?: string;
  description?: string;
  indexable?: boolean;
  /** Written by the share-metadata editor card. */
  allowIndexing?: boolean;
}

export type SubmissionRestrictionMode = 'multiple' | 'device' | 'email';

export interface SurveySettings {
  locale?: string;
  completion?: {
    redirectUrl?: string;
    /** External URL used after a termination / screen-out. Blank shows the termination page. */
    terminationRedirectUrl?: string;
    terminationTitle?: string;
    terminationMessage?: string;
  };
  access?: {
    isClosed?: boolean;
    closeAt?: string;
    maxSubmissions?: number;
    closedMessage?: {
      title?: string;
      description?: string;
    };
    passwordProtection?: {
      enabled?: boolean;
      password?: string;
      hasPassword?: boolean;
    };
    duplicateProtection?: {
      enabled?: boolean;
      uniqueFieldRef?: string;
      appliesTo?: 'submitted' | 'submitted_and_partial' | 'started';
    };
    /**
     * How repeat submissions are limited. Device checks use a stored token, not a fingerprint,
     * and cannot prove a unique person.
     */
    submissionRestriction?: SubmissionRestrictionMode;
  };
  behavior?: {
    autoJumpSingleQuestionPages?: boolean;
    saveLocalDraft?: boolean;
    capturePartialSubmissions?: boolean;
  };
  respondentIdentity?: {
    /** Collect name and email before the first survey question. Default true. */
    enabled?: boolean;
    nameRequired?: boolean;
    emailRequired?: boolean;
  };
  /** Survey-level question order. Independent from per-question answer-option randomization. */
  questionRandomization?: {
    mode?: 'original' | 'all' | 'groups';
    excludedQuestionIds?: string[];
    groups?: Array<{
      id: string;
      name: string;
      order: 'fixed' | 'randomized' | 'excluded';
      questionIds: string[];
    }>;
  };
}

export interface EmailNotificationConfig {
  enabled?: boolean;
  to?: string;
  subject?: string;
  body?: string;
  replyTo?: string;
  senderName?: string;
}

export interface SurveyNotifications {
  self?: EmailNotificationConfig;
  respondent?: EmailNotificationConfig;
}

export interface SurveyRetention {
  enabled?: boolean;
  value?: number;
  unit?: 'days' | 'weeks' | 'months';
  trashGracePeriodDays?: number;
}

export interface SurveyDelivery {
  popup?: {
    enabled?: boolean;
    openMode?: 'button_click' | 'page_load' | 'elapsed_time' | 'exit_intent' | 'scroll';
    delaySeconds?: number;
    scrollPercent?: number;
    position?: 'center' | 'bottom_right';
    widthPx?: number;
    hideTitle?: boolean;
    alignContentLeft?: boolean;
    darkOverlay?: boolean;
    showOnce?: boolean;
    preserveQueryParams?: boolean;
  };
}

export interface HiddenFieldDefinition {
  id: string;
  key: string;
  defaultValue?: string;
  allowQueryOverride?: boolean;
}

export interface ComputedFieldDefinition {
  id: string;
  name: string;
  valueType?: 'number' | 'string' | 'boolean';
  initialValue?: string | number | boolean;
}

export interface AutomationCondition {
  field: string;
  operator: 'equals' | 'notEquals' | 'isAnswered' | 'isNotAnswered' | 'contains';
  value?: string;
}

export interface AutomationAction {
  type:
    | 'calculate'
    | 'notify'
    | 'webhook'
    | 'show_question'
    | 'hide_question'
    | 'set_required'
    | 'jump_to_page'
    | 'set_completion_redirect'
    | 'disable_completion';
  /** Question targeted by show_question / hide_question / set_required. */
  targetQuestionId?: string;
  required?: boolean;
  /** 1-based page for jump_to_page (legacy automation rule action). */
  page?: number;
  /** Redirect URL for set_completion_redirect. */
  url?: string;
  /** disable_completion flag. */
  disabled?: boolean;
  targetField?: string;
  operator?: 'assign' | 'add' | 'subtract' | 'multiply' | 'divide' | 'concatenate';
  operands?: Array<{ kind: 'field' | 'literal'; value: string | number }>;
}

export type AutomationOperand = { kind: 'field' | 'literal'; value: string | number };
/** The calculate action shares AutomationAction's shape (not a discriminated union). */
export type AutomationCalculateAction = AutomationAction;

export interface AutomationRule {
  id: string;
  name: string;
  when: {
    operator: 'all' | 'any';
    conditions: AutomationCondition[];
  };
  actions: AutomationAction[];
}

export interface PublicAccessState {
  locked?: boolean;
  requiresPassword?: boolean;
  passwordRequired?: boolean;
  unlocked?: boolean;
  isClosed?: boolean;
  closedTitle?: string;
  closedDescription?: string;
  /** 'quota' when the response limit was reached, 'closed' for a manual/scheduled close. */
  closedReason?: 'closed' | 'quota';
}

/**
 * Front-end Survey interface - used throughout the application UI
 */
export interface Survey {
  id: string;
  title: string;
  description: string;
  questions: Question[];
  isPublished: boolean;
  folderId?: string;
  teamId?: string;
  teamName?: string;
  sharableLink?: string;
  responseLimit?: number;
  responses?: SurveyResponse[];
  publicCode?: string;
  order?: number;
  createdAt?: string | Date;
  updatedAt?: string | Date;
  welcomeTitle?: string;
  welcomeMessage?: string;
  welcomeInstructions?: string;
  welcomeButtonText?: string;
  thankYouTitle?: string;
  thankYouMessage?: string;
  thankYouButtonText?: string;
  redirectUrl?: string;
  recordingEnabled?: boolean;
  recordingRequired?: boolean;
  settings?: SurveySettings;
  appearance?: SurveyAppearance;
  branding?: SurveyBranding;
  shareMeta?: SurveyShareMeta;
  seo?: SurveySeo;
  notifications?: SurveyNotifications;
  retention?: SurveyRetention;
  delivery?: SurveyDelivery;
  hiddenFields?: HiddenFieldDefinition[];
  computedFields?: ComputedFieldDefinition[];
  automationRules?: AutomationRule[];
  publicAccessState?: PublicAccessState;
}

/**
 * Front-end Answer interface - represents a user's answer to a question
 */
export interface Answer {
  questionId: string;
  value: AnswerValue;
  recordingUrl?: string;
}

/**
 * Front-end SurveyResponse interface - represents a completed survey submission
 */
export interface SurveyResponse {
  id: string;
  surveyId: string;
  answers: Answer[];
  submittedAt: string;
  participantId?: string;
  participantEmail?: string | null;
  respondentName?: string | null;
  metadata?: Record<string, unknown>;
  status?: 'draft' | 'submitted' | 'partial' | 'terminated';
}

/**
 * Recording metadata interface
 */
export interface QuestionRecording {
  id: string;
  responseId: string;
  questionId: string;
  recordingUrl: string;
  recordingType: 'screen-webcam';
  fileFormat: string;
  durationSeconds?: number;
  fileSizeBytes?: number;
  createdAt: string;
  metadata?: Record<string, unknown>;
}

export const LIKERT_5_LABELS = ['Strongly disagree', 'Disagree', 'Neutral', 'Agree', 'Strongly agree'];
export const LIKERT_7_LABELS = [
  'Strongly disagree',
  'Disagree',
  'Somewhat disagree',
  'Neutral',
  'Somewhat agree',
  'Agree',
  'Strongly agree',
];
export const LIKERT_10_LABELS = ['1', '2', '3', '4', '5', '6', '7', '8', '9', '10'];
