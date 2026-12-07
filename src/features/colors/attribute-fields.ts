import { collectAttributeValues, collectSurfaceAttributeValues } from 'vimoc/cityjson-core/attributes'
import type { ViewerDataset } from 'vimoc/cityjson-core/types'
import { analyzeAttributeValues } from 'vimoc/colors/analysis'

export type AttributeScope = 'object' | 'surface'

export function attributeId(key: string, scope: AttributeScope = 'object') {
  return `${scope}:${key}`
}

export function attributeField(id: string) {
  const scope = id.startsWith('surface:') ? 'surface' : 'object'
  return { scope, key: id.slice(scope.length + 1) } as const
}

export function analyzeAttributeField(dataset: ViewerDataset, id: string, inheritFromParents: boolean) {
  const { scope, key } = attributeField(id)
  const values = scope === 'surface'
    ? collectSurfaceAttributeValues(dataset, key)
    : collectAttributeValues(dataset, key, inheritFromParents)
  return analyzeAttributeValues(key, values)
}
