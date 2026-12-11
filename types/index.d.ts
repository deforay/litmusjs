export type RuleValue = string | string[];

export interface RuleContext {
  el: HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement;
  /** All fields in a checkbox or radio group; just [el] otherwise. */
  group: Element[];
  root: HTMLElement;
  form: HTMLElement;
  value: RuleValue;
  validator: Validator;
}

/** true passes; false fails with the rule's message; a non-empty string fails with that message. */
export type RuleResult = boolean | string | null | undefined;
export type RuleFn = (value: RuleValue, args: string[], ctx: RuleContext) => RuleResult | Promise<RuleResult>;
export type Message = string | ((args: string[], ctx: RuleContext) => string);

export interface RuleDefinition {
  validate: RuleFn;
  message?: Message;
  /** Skip the rule when the field is empty. Default true; `required` sets false. */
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

export type Display = 'inline' | 'summary' | 'alert' | 'none';

export interface Classes {
  invalid: string;
  valid: string;
  message: string;
  summary: string;
  container: string;
}

export interface Options {
  display: Display | Display[];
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
  summaryTarget: string | Element | null;
  summaryTitle: string;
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
  validateField(target: string | Element): Promise<string | null>;
  showErrors(
    errors: Record<string, string> | Array<{ name?: string; element?: string | Element; message: string }>,
    opts?: { focus?: boolean; alert?: boolean },
  ): Result;
  reset(): void;
  destroy(): void;
}

export function attach(target: string | HTMLElement, options?: Partial<Options>): Validator;
export function validate(target: string | HTMLElement, options?: Partial<Options>): Promise<Result>;
export function addRule(name: string, definition: RuleFn | RuleDefinition, message?: Message): void;
export function addFieldCheck(fn: (el: Element, ctx: RuleContext) => string | null | undefined | false): void;
export function setMessages(overrides: Record<string, Message>): void;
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
}

declare global {
  interface Window {
    Litmus: typeof import('./index');
    deforayValidator?: LegacyApi;
  }
}
