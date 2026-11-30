import { collectAttributeValues } from 'vimoc/cityjson-core/attributes'
import type { ViewerDataset } from 'vimoc/cityjson-core/types'
import { analyzeAttributeValues, colorizeAttributeAnalysis } from 'vimoc/colors/analysis'
import type { AttributeColorMapId } from 'vimoc/colors/palettes'

/** CJLoupe adapter used for one-off settings restoration and attribute selection. */
export function buildAttributeColorModel(
  dataset: ViewerDataset | null,
  key: string | null,
  inheritFromParents: boolean,
  colorMapId: AttributeColorMapId,
  colors: readonly string[],
  seed: number,
  customColors: Record<string, string>,
) {
  return dataset && key
    ? colorizeAttributeAnalysis(analyzeAttributeValues(key, collectAttributeValues(dataset, key, inheritFromParents)), colorMapId, colors, seed, customColors)
    : null
}
