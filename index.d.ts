// Type definitions for orca-scan-node
// Project: https://github.com/orca-scan/orca-scan-node
// Definitions by: Orca Scan <https://orcascan.com>

export interface OrcaScanOptions {
  endpoint?: string;
  timeoutMs?: number;
  maxRetries?: number;
}

export interface Sheet {
  _id: string;
  name: string;
  isOwner?: boolean;
  canAdmin?: boolean;
  canUpdate?: boolean;
  canDelete?: boolean;
  canExport?: boolean;
  rows?: number;
}

export interface Row {
  [key: string]: any;
}

export interface Field {
  key: string;
  label: string;
  type: string;
  required?: boolean;
  placeholder?: string;
  autofocus?: boolean;
  autoselect?: boolean;
  emptyOnEdit?: boolean;
  emptyOnScan?: boolean;
  hiddenMobile?: boolean;
  hiddenWeb?: boolean;
  readonlyWeb?: boolean;
  readonlyMobile?: boolean;
  useInMobileSearch?: boolean;
  useValueInList?: boolean;
  /** e.g. "text", "number", "drop-down list", "unique id" */
  format: string;
  currencyType?: string;
  default?: string;
  formula?: string;
  listOptions?: string | string[];
  multiSelect?: boolean;
  locked?: boolean;
  minLength?: number;
  maxLength?: number;
  minimum?: number;
  maximum?: number;
  /** unique id only: text before the generated id */
  prefix?: string;
  /** unique id only: text after the generated id */
  suffix?: string;
  /** unique id only: number of generated characters, not counting prefix/suffix */
  length?: number;
  /** barcode field only: the same barcode can be in more than one row */
  allowDuplicates?: boolean;
  index?: number;
}

export interface User {
  _id: string;
  email: string;
  owner?: boolean;
  canUpdate?: boolean;
  canDelete?: boolean;
  canExport?: boolean;
  canAdmin?: boolean;
}

export interface Hook {
  _id: string;
  eventName: string;
  sheetId: string;
  targetUrl: string;
}

/** What happens when an Item Link QR code is scanned */
export type ItemLinkMode = 'Do nothing' | 'Show details' | 'Collect data' | 'Redirect to URL';

/** Sheet settings you can change with settings.update */
export interface SheetSettingsUpdate {
  allowPublicExport?: boolean;
  allowPublicEntry?: boolean;
  allowWebHookIn?: boolean;
  lookupUrl?: string;
  validationUrl?: string;
  webHookOutUrl?: string;
  secret?: string;
  dataSourceName?: string[];
  itemLinkMode?: ItemLinkMode;
  itemLinkRedirectUrl?: string;
  /** column titles shown when an Item Link is opened */
  itemLinkFields?: string[];
  itemLinkPinProtected?: boolean;
  qrFormPinProtected?: boolean;
}

/** Sheet settings returned by settings.get, including the read-only urls and PINs */
export interface SheetSettings extends SheetSettingsUpdate {
  publicExportUrl?: string;
  publicEntryUrl?: string;
  webHookInUrl?: string;
  dateTimeFormat?: string;
  itemLinkPin?: string;
  qrFormPin?: string;
}

export type TriggerRowColor = 'red' | 'orange' | 'blue';

/** Trigger properties you send when creating a trigger (all optional when updating) */
export interface TriggerInput {
  name: string;
  /** column title to test, or "(Any field)" */
  conditionField: string;
  conditionType: string;
  conditionValue?: string;
  actionType: string;
  actionField?: string;
  actionValue?: string;
  notifyMethod?: string;
  notifyEmails?: string;
  notifyType?: string;
  soundType?: string;
  /** name of the sheet a move/copy row action targets */
  toSheet?: string;
  /** required for a "highlight row" action */
  rowColor?: TriggerRowColor;
  enabled?: boolean;
}

export interface Trigger extends TriggerInput {
  _id: string;
}

/** One condition of a filter, as returned by the API */
export interface FilterCondition {
  /** column title */
  field: string;
  /** comparison, e.g. "is less than" */
  condition: string;
  /** left out for conditions that compare nothing ("is empty", "is true", ...) */
  value?: string;
}

/** A saved filter (a view in the web app's filter bar); a row is shown when it meets all conditions */
export interface Filter {
  _id: string;
  name: string;
  conditions: FilterCondition[];
}

/** One condition of a filter, when creating or updating it */
export interface FilterConditionInput {
  /** column title, or field key */
  field: string;
  condition: string;
  value?: string | number;
}

export interface OrcaScan {
  endpoint: string;
  timeoutMs: number;
  maxRetries: number;
  defaultHeaders: Record<string, string>;
  ping(): Promise<{ ok: boolean }>;
  settings: {
    get(sheetId: string): Promise<SheetSettings>;
    update(sheetId: string, settings: SheetSettingsUpdate): Promise<any>;
  };
  sheets: {
    list(): Promise<Sheet[]>;
    create(payload: { name: string; templateName?: string }): Promise<Sheet>;
    clear(sheetId: string): Promise<any>;
    rename(sheetId: string, payload: { name: string; description?: string }): Promise<any>;
    delete(sheetId: string): Promise<any>;
  };
  rows: {
    list(sheetId: string, options?: { withTitles?: boolean; withTitle?: boolean }): Promise<Row[]>;
    get(sheetId: string, rowId: string, options?: { withTitles?: boolean; withTitle?: boolean }): Promise<Row>;
    add(sheetId: string, data: Row | Row[], options?: { withTitles?: boolean; withTitle?: boolean; partial?: boolean }): Promise<Row | Row[]>;
    updateOne(sheetId: string, rowId: string, data: Row, options?: { withTitles?: boolean; withTitle?: boolean; partial?: boolean }): Promise<Row>;
    updateMany(sheetId: string, rows: Row[], options?: { withTitles?: boolean; withTitle?: boolean; partial?: boolean }): Promise<Row[]>;
    deleteOne(sheetId: string, rowId: string): Promise<any>;
    deleteMany(sheetId: string, rowIds: string[]): Promise<any>;
    count(sheetId: string): Promise<{ count: number }>;
  };
  fields: {
    list(sheetId: string): Promise<Field[]>;
    create(sheetId: string, payload: Partial<Field> & { label: string; format: string }): Promise<Field>;
    update(sheetId: string, fieldKey: string, payload: Partial<Field>): Promise<Field>;
    delete(sheetId: string, fieldKey: string): Promise<any>;
    upsert(sheetId: string, fields: Array<Partial<Field> & { label: string; format: string }>): Promise<Field[]>;
  };
  history: {
    sheet(sheetId: string): Promise<any[]>;
    row(sheetId: string, rowId: string): Promise<any[]>;
  };
  users: {
    list(sheetId: string): Promise<User[]>;
    add(sheetId: string, payload: { email: string; canUpdate?: boolean; canDelete?: boolean; canExport?: boolean; canAdmin?: boolean }): Promise<User>;
    update(sheetId: string, userId: string, payload: Partial<User>): Promise<User>;
    remove(sheetId: string, userId: string): Promise<any>;
  };
  hooks: {
    events(sheetId: string): Promise<string[]>;
    list(sheetId: string): Promise<Hook[]>;
    get(sheetId: string, hookId: string): Promise<Hook>;
    create(sheetId: string, payload: { eventName: string; targetUrl: string }): Promise<Hook>;
    update(sheetId: string, hookId: string, payload: Partial<Hook>): Promise<Hook>;
    delete(sheetId: string, hookId: string): Promise<any>;
  };
  triggers: {
    list(sheetId: string): Promise<Trigger[]>;
    get(sheetId: string, triggerId: string): Promise<Trigger>;
    create(sheetId: string, payload: TriggerInput): Promise<Trigger>;
    update(sheetId: string, triggerId: string, payload: Partial<TriggerInput>): Promise<Trigger>;
    delete(sheetId: string, triggerId: string): Promise<any>;
  };
  filters: {
    list(sheetId: string): Promise<Filter[]>;
    get(sheetId: string, filterId: string): Promise<Filter>;
    create(sheetId: string, payload: { name: string; conditions: FilterConditionInput[] }): Promise<Filter>;
    update(sheetId: string, filterId: string, payload: { name?: string; conditions?: FilterConditionInput[] }): Promise<Filter>;
    delete(sheetId: string, filterId: string): Promise<any>;
  };
}

/**
 * Orca Scan node client
 * @param apiKey - your orca scan api key
 * @param options - optional configuration
 */
declare function OrcaScanNode(apiKey: string, options?: OrcaScanOptions): OrcaScan;

export = OrcaScanNode;
