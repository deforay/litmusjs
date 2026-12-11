export type RuleValue = string | string[];

export interface RuleContext {
  el: HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement;
  /** All fields in a checkbox or radio group. For any other field, [el]. */
  group: Element[];
  root: HTMLElement;
  form: HTMLElement;
  value: RuleValue;
  validator: Validator;
}

/** true passes. false fails with the rule's message. A non-empty string fails with that message. */
export type RuleResult = boolean | string | null | undefined;
export type RuleFn = (value: RuleValue, args: string[], ctx: RuleContext) => RuleResult | Promise<RuleResult>;
export type Message = string | ((args: string[], ctx: RuleContext) => string);

export interface RuleDefinition {
  validate: RuleFn;
  message?: Message;
  /** Skips the rule when the field is empty. Default true. The `required` rule sets false. */
  skipEmpty?: boolean;
}

export interface FieldError {
  element: Element;
  name: string;
  rule: string;
  message: string;
}

export interface Result {
  valid: boolean;
  errors: FieldError[];
  first: FieldError | null;
}

export interface ReportContext {
  /** What caused the change */
  reason: 'validate' | 'live' | 'field' | 'server' | 'reset';
  validator: Validator;
}

/** Receives every error currently shown, after each change. */
export type DisplayFunction = (errors: FieldError[], ctx: ReportContext) => void;

/** For per-field UIs such as tooltips. message is null when the field is fixed. */
export interface DisplayReporter {
  field?(element: Element, message: string | null, ctx: { validator: Validator }): void;
  list?: DisplayFunction;
}

export type Display = 'inline' | 'summary' | 'alert' | 'native' | 'none' | DisplayFunction | DisplayReporter;

export interface Classes {
  invalid: string;
  valid: string;
  message: string;
  summary: string;
  container: string;
  disabled: string;
}

export interface Options {
  display: Display | Display[];
  /** Add classes.invalid / classes.valid to the fields (the red border). Default true. */
  highlight: boolean;
  preset: 'bootstrap5' | 'bootstrap4' | 'bootstrap3' | (string & {}) | null;
  classes: Partial<Classes>;
  container: string | null;
  showValid: boolean;
  live: boolean;
  handleSubmit: boolean;
  onValid: ((result: Result, event: SubmitEvent) => void) | null;
  onInvalid: ((result: Result, event: SubmitEvent) => void) | null;
  focusInvalid: boolean;
  scroll: boolean;
  validateHidden: boolean;
  validateDisabled: boolean;
  nativeAttributes: boolean;
  legacyClasses: boolean;
  useTitle: boolean;
  messages: Record<string, Message>;
  /** Rules for this form only */
  rules: Record<string, RuleFn | RuleDefinition>;
  summaryTarget: string | Element | null;
  summaryTitle: string;
  /** Where the summary goes when no summaryTarget or [data-lt-summary] element exists. Default 'top'. */
  summaryPosition: 'top' | 'bottom' | 'before' | 'after';
  /** Opt-in. true: aria-disabled while invalid, still clickable. 'disabled': the disabled attribute. */
  disableWhileInvalid: boolean | 'disabled';
  /** Opt-in. Disable buttons during async checks and after a valid submit. A string replaces the label. */
  disableWhileSubmitting: boolean | string;
  /** The buttons the two options above manage. Default: the form's submit buttons and [data-lt-submit]. */
  submitButtons: string | Element | ArrayLike<Element> | null;
  alert: (message: string) => void;
  injectStyles: boolean;
  nonce: string | null;
}

export class Validator {
  constructor(target: string | HTMLElement, options?: Partial<Options>);
  static get(target: string | HTMLElement): Validator | null;
  readonly root: HTMLElement;
  readonly options: Options;
  configure(options: Partial<Options>): this;
  fields(): Array<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>;
  rulesFor(el: Element): Array<{ name: string; args: string[] }>;
  validate(opts?: { focus?: boolean; alert?: boolean; render?: boolean }): Promise<Result>;
  validateSync(opts?: { focus?: boolean; alert?: boolean; render?: boolean }): Result;
  isValid(): Promise<boolean>;
  /** The errors currently shown, in document order. */
  errors(): FieldError[];
  validateField(target: string | Element): Promise<string | null>;
  showErrors(
    errors: Record<string, string> | Array<{ name?: string; element?: string | Element; message: string }>,
    opts?: { focus?: boolean; alert?: boolean },
  ): Result;
  /** Enables the buttons again after disableWhileSubmitting. */
  enableSubmit(): void;
  reset(): void;
  destroy(): void;
}

export function attach(target: string | HTMLElement, options?: Partial<Options>): Validator;
export function validate(target: string | HTMLElement, options?: Partial<Options>): Promise<Result>;
export function addRule(name: string, definition: RuleFn | RuleDefinition, message?: Message): void;
export function addFieldCheck(fn: (el: Element, ctx: RuleContext) => string | null | undefined | false): void;
export function setMessages(overrides: Record<string, Message>): void;
/** Lets a class name stand for rules: addClass('isPan', 'pan'), addClass('isBetween_*', 'between') */
export function addClass(className: string, spec: string): void;
/** def accepts every value the field may hold while typing, including partial ones. */
export type FilterDef = RegExp | ((value: string, el: HTMLInputElement | HTMLTextAreaElement) => boolean);
export function addFilter(name: string, def: FilterDef): void;
export function addFilterClass(className: string, filterName: string): void;
export function parseRules(spec: string): Array<{ name: string; args: string[] }>;

export interface Plugin {
  name?: string;
  rules?: Record<string, RuleFn | RuleDefinition>;
  messages?: Record<string, Message>;
  classes?: Record<string, string>;
  filters?: Record<string, FilterDef>;
  filterClasses?: Record<string, string>;
  checks?: Array<(el: Element, ctx: RuleContext) => string | null | undefined | false>;
  presets?: Record<string, Partial<Options>>;
  /** Defaults for every new Validator */
  defaults?: Partial<Options>;
  /** Defaults for every deforayValidator.init() */
  legacy?: Partial<Options>;
  setup?(api: LitmusApi): void;
}
export type LitmusApi = typeof import('./index');
export function use(plugin: Plugin | ((api: LitmusApi) => void)): LitmusApi;
export const plugins: Set<string>;
export function isEmpty(value: unknown): boolean;
export function toNumber(value: unknown): number;
export function installLegacy(global?: Window): LegacyApi;

export const rules: Map<string, Required<RuleDefinition>>;
export const messages: Record<string, Message>;
export const defaults: Options;
export const presets: Record<string, Partial<Options>>;
export const version: string;

export interface LegacyApi {
  version: string;
  /** Options for every form validated through init(). */
  defaults: Partial<Options>;
  settings: Record<string, unknown> | null;
  form: HTMLElement | null;
  init(settings: { formId: string; useTitle?: boolean } & Partial<Options>): boolean;
  validate(): string;
  printError(error: string): false;
  enableSubmit(): void;
}

declare global {
  interface Window {
    Litmus: typeof import('./index');
    deforayValidator?: LegacyApi;
  }
}
