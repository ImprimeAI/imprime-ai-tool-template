import type { AppFieldSchema, AppParamValues } from '../types';

export function isToolFieldVisible(field: AppFieldSchema, values: AppParamValues): boolean {
  return field.visibleWhen ? field.visibleWhen(values) : true;
}
