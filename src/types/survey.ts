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
  | 'calculatedField';

export type QuestionBlockType =
  | 'shortText'
  | 'longText'
  | 'number'
  | 'email'
  | 'phoneNumber'
  | 'link'
  | 'date'
  | 'time'
  | 'multipleChoice'
  | 'dropdown'
  | 'checkboxes'
  | 'multiSelect'
  | 'rating'
  | 'linearScale'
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
  | 'time';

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
  | 'isNotAnyOf';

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

export interface LogicActionJumpToPage {
  id: string;
  type: 'jump_to_page';
  page: number;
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
  | LogicActionJumpToPage
  | LogicActionCalculate
  | LogicActionRequireAnswer
  | LogicActionDisableCompletion;

export interface QuestionLogic {
  enabled?: boolean;
  match?: 'all' | 'any';
  conditions: LogicCondition[];
  actions: LogicAction[];
}

export interface Question {
  id: string;
  type: QuestionType;
  text: string;
  description?: string;
  isRequired: boolean;
  options: QuestionOption[];
  maxSelections?: number;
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
  scaleLeftLabel?: string;
  scaleCenterLabel?: string;
  scaleRightLabel?: string;
  matrixColumns?: QuestionOption[];
  mediaUrl?: string;
  embedUrl?: string;
  contentKind?: 'text' | 'image' | 'video' | 'audio' | 'embed' | 'divider' | 'pageBreak';
  fieldKey?: string;
  fieldDefaultValue?: string;
  fieldName?: string;
  fieldValueType?: 'number' | 'string' | 'boolean';
  fieldInitialValue?: string | number | boolean;
  logic?: QuestionLogic;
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
}

export interface VerificationAnswerValue {
  kind: 'verification';
  verified: boolean;
}

export interface PaymentAnswerValue {
  kind: 'payment';
  confirmed: boolean;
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
}

export interface SurveySeo {
  title?: string;
  description?: string;
  indexable?: boolean;
}

export interface SurveySettings {
  locale?: string;
  completion?: {
    redirectUrl?: string;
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
      appliesTo?: 'submitted' | 'started';
    };
  };
  behavior?: {
    autoJumpSingleQuestionPages?: boolean;
    saveLocalDraft?: boolean;
    capturePartialSubmissions?: boolean;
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
  type: 'calculate' | 'notify' | 'webhook';
  targetField?: string;
  operator?: 'assign' | 'add' | 'subtract' | 'multiply' | 'divide';
  operands?: Array<{ kind: 'field' | 'literal'; value: string | number }>;
}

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
  metadata?: Record<string, any>;
  status?: 'draft' | 'submitted' | 'partial';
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
  metadata?: Record<string, any>;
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
