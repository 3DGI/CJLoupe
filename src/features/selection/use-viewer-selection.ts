import { useMemo, useReducer } from 'react'
import type { ViewerGeometryDisplayMode, ViewerSemanticSurface } from '../../types/cityjson'

export type SelectionState = {
  selectedFeatureId: string | null
  activeObjectId: string | null
  geometryDisplayMode: ViewerGeometryDisplayMode
  activeGeometryIndex: number | null
  selectedFaceIndex: number | null
  selectedFaceRingIndex: number
  selectedVertexIndex: number | null
  selectedFaceVertexEntryIndex: number | null
  selectedSemanticSurface: { featureId: string; objectId: string; geometryIndex: number; faceIndex: number; surface: ViewerSemanticSurface } | null
}

const initialSelection: SelectionState = {
  selectedFeatureId: null,
  activeObjectId: null,
  geometryDisplayMode: { kind: 'best' },
  activeGeometryIndex: null,
  selectedFaceIndex: null,
  selectedFaceRingIndex: 0,
  selectedVertexIndex: null,
  selectedFaceVertexEntryIndex: null,
  selectedSemanticSurface: null,
}

type SelectionAction =
  | { type: 'patch'; patch: Partial<SelectionState> }
  | { type: 'reset' }
  | { type: 'update'; update: (state: SelectionState) => SelectionState }

function selectionReducer(state: SelectionState, action: SelectionAction): SelectionState {
  if (action.type === 'reset') return { ...initialSelection }
  if (action.type === 'patch') return { ...state, ...action.patch }
  return action.update(state)
}

export function useViewerSelection() {
  const [selection, dispatch] = useReducer(selectionReducer, initialSelection)
  const actions = useMemo(() => ({
    patchSelection: (patch: Partial<SelectionState>) => dispatch({ type: 'patch', patch }),
    updateSelection: (update: (state: SelectionState) => SelectionState) => dispatch({ type: 'update', update }),
    resetSelection: () => dispatch({ type: 'reset' }),
  }), [])
  return { ...selection, ...actions }
}
