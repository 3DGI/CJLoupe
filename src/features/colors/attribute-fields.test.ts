import { expect, test } from 'bun:test'
import { parseCityJson } from '../../lib/cityjson'
import { analyzeAttributeField, attributeId } from './attribute-fields'

test('analyzes each referenced surface once and keeps object attributes independent', () => {
  const dataset = parseCityJson(JSON.stringify({
    type: 'CityJSON', version: '2.0',
    vertices: [[0, 0, 0], [1, 0, 0], [0, 1, 0]],
    CityObjects: {
      building: {
        type: 'Building',
        attributes: { height: 100 },
        geometry: [{
          type: 'MultiSurface', lod: '2',
          boundaries: Array.from({ length: 4 }, () => [[0, 1, 2]]),
          semantics: {
            surfaces: [{ type: 'RoofSurface', height: 5 }, { type: 'RoofSurface', height: 12 }, { type: 'WallSurface' }],
            values: [0, 0, 1, 2],
          },
        }],
      },
    },
  }), 'surfaces.city.json')

  expect(analyzeAttributeField(dataset, attributeId('height'), true).values).toEqual([100])
  const surface = analyzeAttributeField(dataset, attributeId('height', 'surface'), true)
  expect(surface.values).toEqual([5, 12])
  expect(surface.missingCount).toBe(1)
  expect(analyzeAttributeField(dataset, attributeId('type', 'surface'), false).categories)
    .toMatchObject([{ label: 'RoofSurface', count: 2 }, { label: 'WallSurface', count: 1 }])
})
