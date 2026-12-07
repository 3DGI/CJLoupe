import { analyzeAttributeField, attributeField } from './attribute-fields'
import { attributeColorState, colorizeAttributeAnalysis } from 'vimoc/colors/analysis'
import type { AttributeColorDomain, AttributeColorMapId } from 'vimoc/colors/palettes'
import { DEFAULT_ATTRIBUTE_COLOR_MAP_ID, getContinuousAttributeColorMapColors } from 'vimoc/colors/palettes'
import { useMemo, useRef, useState } from 'react'

import type {
  ViewerAppearanceMode,
  LayerAttributeColorState,
  ViewerDataset
} from '@/types/cityjson'


const EMPTY_ATTRIBUTES: Record<string, string> = {}

export function useAttributeColors(dataset: ViewerDataset | null, appearanceMode: ViewerAppearanceMode, geometryRevision: number) {
  const attributeColorDomainsByKeyRef = useRef<Map<string, AttributeColorDomain>>(new Map())
  const attributeColorMapIdsByKeyRef = useRef<Map<string, AttributeColorMapId>>(new Map())
  const attributeColorMapReversedByKeyRef = useRef<Map<string, boolean>>(new Map())
  const attributeColorSeedsByKeyRef = useRef<Map<string, number>>(new Map())
  const [attributeColorKey, setAttributeColorKey] = useState<string | null>(null)
  const [attributeColorInheritsParent, setAttributeColorInheritsParent] = useState(true)
  const [attributeColorDomain, setAttributeColorDomain] = useState<AttributeColorDomain | null>(null)
  const [attributeColorMapId, setAttributeColorMapId] = useState<AttributeColorMapId>(DEFAULT_ATTRIBUTE_COLOR_MAP_ID)
  const [attributeColorMapReversed, setAttributeColorMapReversed] = useState(false)
  const [attributeCategoricalColorSeed, setAttributeCategoricalColorSeed] = useState(0)
  const [customCategoricalColorMaps, setCustomCategoricalColorMaps] = useState<Record<string, Record<string, string>>>({})
  const attributeColorMapColors = useMemo(() => {
    const base = getContinuousAttributeColorMapColors(attributeColorMapId)
    return attributeColorMapReversed ? [...base].reverse() : base
  }, [attributeColorMapId, attributeColorMapReversed])
  const customCategoricalColorsForAttribute = attributeColorKey
    ? customCategoricalColorMaps[attributeColorKey] ?? EMPTY_ATTRIBUTES
    : EMPTY_ATTRIBUTES
  const scope = attributeColorKey ? attributeField(attributeColorKey).scope : 'object'
  const surfaceRevision = scope === 'surface' ? geometryRevision : 0
  const inheritFromParents = scope === 'object' && attributeColorInheritsParent
  const attributeAnalysis = useMemo(() => {
    // Deleting or restoring a face changes surface membership in place.
    void surfaceRevision
    return dataset && attributeColorKey ? analyzeAttributeField(dataset, attributeColorKey, inheritFromParents) : null
  }, [dataset, attributeColorKey, inheritFromParents, surfaceRevision])
  const attributeColorModel = useMemo(() => {
    const model = colorizeAttributeAnalysis(attributeAnalysis, attributeColorMapId, attributeColorMapColors, attributeCategoricalColorSeed, customCategoricalColorsForAttribute)
    // Keep the original field name for vimoc's deterministic categorical colors.
    return model && attributeColorKey ? { ...model, key: attributeColorKey } : null
  }, [attributeAnalysis, attributeColorKey, attributeColorMapId, attributeColorMapColors, attributeCategoricalColorSeed, customCategoricalColorsForAttribute])
  const activeAttributeColorDomain = useMemo(() => {
    if (!attributeColorModel || attributeColorModel.kind !== 'continuous') {
      return null
    }

    if (attributeColorDomain?.key === attributeColorModel.key) {
      return attributeColorDomain
    }

    return {
      key: attributeColorModel.key,
      min: attributeColorModel.dataMin,
      max: attributeColorModel.dataMax,
    }
  }, [attributeColorDomain, attributeColorModel])
  const availableAttributeColorViewportState = useMemo<LayerAttributeColorState | null>(() => {
    if (!attributeColorModel) {
      return null
    }

    if (attributeColorModel.kind === 'categorical') {
      if (attributeColorModel.valueCount === 0) {
        return null
      }

      const colors = attributeColorModel.categories.slice(0, 10).map((category) => category.color)
      return attributeColorState(attributeColorModel, scope, colors)
    }

    if (!activeAttributeColorDomain || attributeColorModel.continuousCount === 0) {
      return null
    }

    return {
      ...attributeColorState(attributeColorModel, scope, attributeColorMapColors),
      domainMin: activeAttributeColorDomain.min,
      domainMax: activeAttributeColorDomain.max,
    }
  }, [activeAttributeColorDomain, attributeColorMapColors, attributeColorModel, scope])
  const attributeColorViewportState = appearanceMode === 'colormap'
    ? availableAttributeColorViewportState
    : null
  return { attributeColorDomainsByKeyRef, attributeColorMapIdsByKeyRef, attributeColorMapReversedByKeyRef, attributeColorSeedsByKeyRef, attributeColorKey, setAttributeColorKey, attributeColorInheritsParent, setAttributeColorInheritsParent, attributeColorDomain, setAttributeColorDomain, attributeColorMapId, setAttributeColorMapId, attributeColorMapReversed, setAttributeColorMapReversed, attributeCategoricalColorSeed, setAttributeCategoricalColorSeed, customCategoricalColorMaps, setCustomCategoricalColorMaps, attributeColorModel, activeAttributeColorDomain, availableAttributeColorViewportState, attributeColorViewportState }
}
