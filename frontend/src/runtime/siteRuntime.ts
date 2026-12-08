import runtimeSource from '../../../scripts/export-runtime/site.js?raw'

export function siteRuntimeJs(): string {
  return String(runtimeSource || '')
}
