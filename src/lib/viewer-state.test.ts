import { retainSourceText, retainValidationText, getSourceText } from './source-text'
import { describe, expect, test } from 'bun:test'
import { deflateSync, inflateSync, strFromU8, strToU8, unzipSync } from 'fflate'

import {
  CJLOUPE_VIEWER_STATE_PROPERTY,
  createViewerShareOutput,
  decodeViewerState,
  embedViewerStateInCityJson,
  encodeViewerState,
  getViewerShareMode,
  getViewerStateFromUrl,
  resolveEmbeddedViewerState,
  resolveViewerStateForDataset,
} from './viewer-state'
import { combineViewerDatasets } from './cityjson'
import type { ViewerDataset, ViewerDatasetSource } from '../types/cityjson'
import type { ViewerShareStateV1 } from './viewer-state'

const state: ViewerShareStateV1 = {
  version: 1,
  camera: {
    kind: 'perspective',
    position: [123.5, 456.25, 78],
    quaternion: [0, 0, 0, 1],
    up: [0, 0, 1],
    target: [120, 450, 0],
    focalLength: 50,
    orthographicHalfHeight: null,
  },
  panels: {
    leftPanelCollapsed: true,
    pinnedAttributesOpen: false,
    semanticSurfaceOpen: true,
  },
  selection: {
    featureId: 'gebouw-東京',
    objectId: 'object/één',
    geometryDisplayMode: { kind: 'lod', lod: '2.2' },
    geometryIndex: 1,
    faceIndex: 2,
    faceRingIndex: 0,
    vertexIndex: 4,
    faceVertexEntryIndex: 1,
    semanticSurfaceSelected: true,
  },
  appearance: {
    mode: 'colormap',
    attributeColor: {
      key: 'height',
      inheritsParent: true,
      domain: { min: 1, max: 20 },
      colorMapId: 'viridis',
      reversed: false,
      categoricalSeed: 3,
      customColors: { woning: '#123456' },
    },
  },
  interaction: {
    isolateSelectedFeature: true,
    editMode: true,
    pickingMode: 'vertex',
    hideOccludedEditEdges: false,
    showVertexGizmo: true,
    mobileInspectMode: 'surface',
  },
  filters: {
    searchQuery: '東京',
    showOnlyInvalidFeatures: true,
    selectedErrorCodes: [101, 203],
    pinnedAttributeKeys: ['height'],
  },
  measurement: {
    active: true,
    points: [[1, 2, 3], [4, 5, 6]],
  },
}

describe('viewer-state codec', () => {
  test('preserves inactive attribute palettes, ranges, and categorical overrides', () => {
    const shared = {
      ...state,
      appearance: {
        ...state.appearance,
        attributeColors: [
          { key: 'height', inheritsParent: true, domain: { min: -20, max: 250 }, colorMapId: 'plasma', reversed: true, categoricalSeed: 0, customColors: {} },
          { key: 'function', inheritsParent: true, domain: null, colorMapId: 'random', reversed: false, categoricalSeed: 7, customColors: { residential: '#abcdef' } },
        ],
      },
    }
    expect(decodeViewerState(encodeViewerState(shared))).toEqual(shared)
    const disabled = { ...shared, appearance: { ...shared.appearance, attributeColor: null } }
    expect(decodeViewerState(encodeViewerState(disabled))).toEqual(disabled)
    expect(() => decodeViewerState(encodeCompressedState({
      ...shared, appearance: { ...shared.appearance, attributeColors: [{ key: 'height', domain: { min: 'bad', max: 10 } }] },
    }, 2))).toThrow('structure')
  })

  test('preserves same-named object and surface pins and color settings', () => {
    const object = state.appearance.attributeColor!
    const surface = { ...object, scope: 'surface' as const, domain: { min: 4, max: 8 } }
    const shared = {
      ...state,
      appearance: { ...state.appearance, attributeColor: surface, attributeColors: [object] },
      filters: { ...state.filters, pinnedAttributeKeys: [object.key, { scope: surface.scope, key: surface.key }] },
    }
    expect(decodeViewerState(encodeViewerState(shared))).toEqual(shared)
    expect(() => decodeViewerState(encodeRawState({
      ...shared, appearance: { ...shared.appearance, attributeColor: { ...surface, scope: 'invalid' } },
    }))).toThrow('structure')
  })

  test('round-trips Unicode state through base64url', () => {
    const encoded = encodeViewerState(state)
    expect(encoded).toMatch(/^[A-Za-z0-9_-]+$/)
    expect(encoded.length).toBeLessThan(encodeRawState(state).length * 0.7)
    expect(decodeViewerState(encoded)).toEqual(state)
  })

  test('accepts uncompressed links with panel state', () => {
    expect(decodeViewerState(encodeRawState(state))).toEqual(state)
  })

  test('accepts the original compressed format', () => {
    expect(decodeViewerState(encodeCompressedState(state, 1))).toEqual(state)
  })

  test('omits default sections and restores them without losing explicit non-default values', () => {
    const defaults: ViewerShareStateV1 = {
      version: 1,
      camera: state.camera,
      panels: { leftPanelCollapsed: false, pinnedAttributesOpen: false, semanticSurfaceOpen: false },
      selection: {
        featureId: null, objectId: null, geometryDisplayMode: { kind: 'best' },
        geometryIndex: null, faceIndex: null, faceRingIndex: 0, vertexIndex: null,
        faceVertexEntryIndex: null, semanticSurfaceSelected: false,
      },
      appearance: { mode: 'semantic', attributeColor: null },
      interaction: {
        isolateSelectedFeature: false, editMode: false, pickingMode: 'object',
        hideOccludedEditEdges: true, showVertexGizmo: false, mobileInspectMode: 'object',
      },
      filters: { searchQuery: '', showOnlyInvalidFeatures: false, selectedErrorCodes: null, pinnedAttributeKeys: [] },
      measurement: { active: false, points: [] },
    }
    const encoded = encodeViewerState(defaults)
    const bytes = Uint8Array.from(atob(encoded.replace(/-/g, '+').replace(/_/g, '/')), (c) => c.charCodeAt(0))
    expect(JSON.parse(strFromU8(inflateSync(bytes.subarray(1))))).toEqual({
      version: 1, camera: { position: state.camera.position, target: state.camera.target }, panels: {},
    })
    expect(decodeViewerState(encoded)).toEqual(defaults)
    expect(encoded.length).toBeLessThan(encodeCompressedState(defaults, 1).length)
    const changed = {
      ...defaults,
      camera: { ...defaults.camera, focalLength: null },
      interaction: { ...defaults.interaction, hideOccludedEditEdges: false },
      filters: { ...defaults.filters, selectedErrorCodes: [] },
    }
    expect(decodeViewerState(encodeViewerState(changed))).toEqual(changed)
  })

  test('validates compact input after restoring defaults', () => {
    expect(() => decodeViewerState(encodeCompressedState({ version: 1 }, 2))).toThrow('structure')
    expect(() => decodeViewerState(encodeCompressedState({ ...state, interaction: null }, 2))).toThrow('structure')
    expect(() => decodeViewerState(encodeCompressedState({ ...state, panels: { pinnedAttributesOpen: 'false' } }, 2)))
      .toThrow('structure')
  })

  test('rejects corrupt compressed state and excessive decompressed data', () => {
    expect(() => decodeViewerState('AQ')).toThrow()
    expect(() => decodeViewerState('AQc')).toThrow()
    const oversizedState = { ...state, filters: { ...state.filters, searchQuery: 'x'.repeat(256 * 1024) } }
    expect(() => encodeViewerState(oversizedState)).toThrow('too large')
    const compressed = deflateSync(strToU8(JSON.stringify(oversizedState)))
    const encoded = btoa(String.fromCharCode(1, ...compressed))
      .replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/g, '')
    expect(() => decodeViewerState(encoded)).toThrow()
  })

  test('rejects malformed and unsupported state', () => {
    expect(() => decodeViewerState('not-json')).toThrow()
    const unsupported = encodeRawState({ ...state, version: 2 })
    expect(() => decodeViewerState(unsupported)).toThrow('version')
    const invalidPanels = encodeRawState({ ...state, panels: { leftPanelCollapsed: 'yes' } })
    expect(() => decodeViewerState(invalidPanels)).toThrow('structure')
  })

  test('accepts links created before panel state was captured', () => {
    const legacyState = { ...state }
    delete legacyState.panels
    expect(decodeViewerState(encodeRawState(legacyState))).toEqual(legacyState)
  })
})

describe('CityJSON state embedding', () => {
  test('embeds and replaces state in a formatted CityJSON document', () => {
    const source = '{\n  "type": "CityJSON",\n  "version": "2.0",\n  "CityObjects": {},\n  "vertices": []\n}\n'
    const encoded = encodeViewerState(state)
    const embedded = embedViewerStateInCityJson(source, 'CityJSON', encoded)
    const document = JSON.parse(embedded) as Record<string, unknown>

    expect(embedded.endsWith('\n')).toBe(true)
    expect(document[CJLOUPE_VIEWER_STATE_PROPERTY]).toEqual({
      version: 1,
      encoding: 'base64url',
      state: encoded,
    })

    const replacement = encodeViewerState({ ...state, filters: { ...state.filters, searchQuery: 'updated' } })
    const replaced = JSON.parse(embedViewerStateInCityJson(embedded, 'CityJSON', replacement)) as Record<string, unknown>
    expect(replaced[CJLOUPE_VIEWER_STATE_PROPERTY]).toEqual({
      version: 1,
      encoding: 'base64url',
      state: replacement,
    })
  })

  test('rewrites only the first non-empty CityJSONSeq header line', () => {
    const source = '\r\n{"type":"CityJSON","version":"2.0","CityObjects":{},"vertices":[]}\r\n' +
      '{"type":"CityJSONFeature","id":"a","CityObjects":{},"vertices":[]}\r\n'
    const encoded = encodeViewerState(state)
    const embedded = embedViewerStateInCityJson(source, 'CityJSONFeatures', encoded)
    const lines = embedded.split('\r\n')

    expect(lines[0]).toBe('')
    expect(JSON.parse(lines[1])[CJLOUPE_VIEWER_STATE_PROPERTY].state).toBe(encoded)
    expect(lines[2]).toBe('{"type":"CityJSONFeature","id":"a","CityObjects":{},"vertices":[]}')
  })

  test('warns on conflicting embedded states', () => {
    const first = source('a.city.json', 'file', encodeViewerState(state))
    const secondState = { ...state, filters: { ...state.filters, searchQuery: 'different' } }
    const second = source('b.city.json', 'file', encodeViewerState(secondState))
    const resolved = resolveEmbeddedViewerState(dataset([first, second]))

    expect(resolved.state).toBeNull()
    expect(resolved.warning).toContain('conflicting')
  })

  test('does not fall back to embedded state when an explicit URL state is invalid', () => {
    const embedded = dataset([source('state.city.json', 'file', encodeViewerState(state))])
    const invalidUrlState = getViewerStateFromUrl('https://example.test/?state=not-json')
    const resolved = resolveViewerStateForDataset(embedded, invalidUrlState)

    expect(invalidUrlState.provided).toBe(true)
    expect(resolved.state).toBeNull()
    expect(resolved.warning).toContain('base64url')

    const emptyUrlState = getViewerStateFromUrl('https://example.test/?state=')
    expect(emptyUrlState.provided).toBe(true)
    expect(emptyUrlState.warning).toContain('empty')

    const withoutUrlState = resolveViewerStateForDataset(
      embedded,
      getViewerStateFromUrl('https://example.test/'),
    )
    expect(withoutUrlState.state).toEqual(state)
  })

})

describe('share output selection', () => {
  test('creates a URL for a fully remote scene', async () => {
    const remote = dataset([source('remote.city.json', 'url')])
    remote.sources[0].location = './data/remote.city.json'

    expect(getViewerShareMode(remote)).toBe('url')
    const output = await createViewerShareOutput(remote, state, 'https://example.test/viewer/?old=1&cameraFollow=x')
    expect(output.kind).toBe('url')
    if (output.kind !== 'url') return

    const url = new URL(output.url)
    expect(url.searchParams.getAll('cj')).toEqual(['https://example.test/viewer/data/remote.city.json'])
    expect(url.searchParams.get('state')).toBe(encodeViewerState(state))
    expect(url.searchParams.has('cameraFollow')).toBe(false)
  })

  test('creates a state-enriched file for one local source', async () => {
    const local = dataset([source('local.city.json', 'file')])
    expect(getViewerShareMode(local)).toBe('file')

    const output = await createViewerShareOutput(local, state, 'https://example.test/')
    expect(output.kind).toBe('file')
    if (output.kind !== 'file') return
    expect(output.name).toBe('local.cjloupe.city.json')
    const embedded = JSON.parse(await output.data.text())[CJLOUPE_VIEWER_STATE_PROPERTY]
    expect(embedded.state).toBe(encodeViewerState(state))
    expect(embedded.sourceName).toBe('local.city.json')
  })

  test('bundles multiple sources and a standalone report', async () => {
    const bundled = dataset([
      source('same.city.json', 'file'),
      source('same.city.json', 'url'),
    ])
    bundled.validationSource = retainValidationText({
      name: 'report.json',
      location: 'report.json',
      sourceKind: 'file',
      sourceText: '{"features":[]}',
    })

    expect(getViewerShareMode(bundled)).toBe('archive')
    const output = await createViewerShareOutput(bundled, state, 'https://example.test/')
    expect(output.kind).toBe('archive')
    if (output.kind !== 'archive') return

    const archive = unzipSync(new Uint8Array(await output.data.arrayBuffer()))
    expect(Object.keys(archive).toSorted()).toEqual([
      'README.txt',
      'report.json',
      'same-2.cjloupe.city.json',
      'same.cjloupe.city.json',
    ])
    expect(strFromU8(archive['report.json'])).toBe('{"features":[]}')
    expect(JSON.parse(strFromU8(archive['same.cjloupe.city.json']))[CJLOUPE_VIEWER_STATE_PROPERTY].state)
      .toBe(encodeViewerState(state))
  })

  test('preserves a standalone report when combining it with embedded validation', () => {
    const standalone = dataset([source('standalone.city.json', 'file')])
    standalone.validationSource = retainValidationText({
      name: 'standalone-report.json',
      location: 'standalone-report.json',
      sourceKind: 'file',
      sourceText: '{"features":[]}',
    })
    const embedded = dataset([source('embedded.city.json', 'file')])
    embedded.validationSource = {
      name: 'embedded val3dity report',
      location: 'embedded.city.json',
      sourceKind: 'embedded',
    }

    const combined = combineViewerDatasets([standalone, embedded])

    expect(combined.validationSource).toEqual(standalone.validationSource)
    expect(getSourceText(combined.validationSource)).toBe('{"features":[]}')
    expect(getViewerShareMode(combined)).toBe('archive')
  })
})

function source(
  name: string,
  sourceKind: ViewerDatasetSource['sourceKind'],
  embeddedViewerState: string | null = null,
): ViewerDatasetSource {
  return retainSourceText({
    name,
    location: name,
    sourceKind,
    embeddedViewerState,
    embeddedViewerStateError: null,
    embeddedSourceName: null,
    cityJsonKind: 'CityJSON',
    cityJsonVersion: '2.0',
    featureCount: 0,
    transform: null,
    metadata: null,
  }, '{"type":"CityJSON","version":"2.0","CityObjects":{},"vertices":[]}')
}

function dataset(sources: ViewerDatasetSource[]): ViewerDataset {
  return {
    sourceName: sources.length === 1 ? sources[0].name : `${sources.length} CityJSON files`,
    sourceLocation: sources.map((entry) => entry.location).join('\n'),
    sources,
    validationSource: null,
    center: [0, 0, 0],
    extent: [0, 0, 0, 0, 0, 0],
    features: [],
    cityJsonVersion: '2.0',
    cityJsonKind: sources.length === 1 ? 'CityJSON' : 'Multiple',
    transform: null,
    metadata: null,
  }
}

function encodeRawState(value: unknown) {
  const bytes = new TextEncoder().encode(JSON.stringify(value))
  return btoa(String.fromCharCode(...bytes))
    .replace(/\+/g, '-')
    .replace(/\//g, '_')
    .replace(/=+$/g, '')
}

function encodeCompressedState(value: unknown, marker: number) {
  const compressed = deflateSync(strToU8(JSON.stringify(value)), { level: 9 })
  return btoa(String.fromCharCode(marker, ...compressed))
    .replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/g, '')
}
