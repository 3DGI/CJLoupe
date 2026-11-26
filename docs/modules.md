# Reusing the viewer modules

The modules live under `src/modules`. They are ordinary TypeScript source modules,
with relative imports internally, and can be used independently of CJLoupe's React
components. They are not separately published packages yet.

| Entry point | Responsibilities | Dependencies |
| --- | --- | --- |
| `cityjson-core/index.ts` | CityJSON/CityJSONSeq parsing, dataset composition, object identity, hierarchy, attribute inheritance and LoD resolution | TypeScript |
| `cityjson-core/io.ts` | File and URL loading; URL requests accept an `AbortSignal` | Browser file/fetch APIs |
| `colors/index.ts` | Attribute analysis, continuous/categorical palettes, histograms and colour settings | TypeScript |
| `cj-three/index.ts` | Geometry construction, materials, batching, source-aware picking and a scene layer | Three.js, core types and colours |

`src/lib/cityjson.ts` is CJLoupe's compatibility adapter. It adds val3dity annotations
and the existing embedded viewer-state format using the parser's optional callbacks.
The core parser does not import those application features. Existing `src/lib` and
`src/types/cityjson.ts` imports remain available for CJLoupe.

## Using a layer in an existing Three.js scene

```ts
import { parseCityJson } from './modules/cityjson-core'
import { createCityLayer } from './modules/cj-three'

const dataset = parseCityJson(sourceText, 'buildings.city.json')
const layer = createCityLayer({
  appearanceMode: 'semantic',
  onChange: requestRender,
})
scene.add(layer.group)
layer.setData(dataset)

const hit = layer.pick(raycaster)
// hit: featureId, objectId, geometryIndex, faceIndex, point and distance

// When the host removes the layer:
layer.dispose()
```

The host owns the scene, camera, renderer, controls and rendering schedule. The
layer owns its geometry, materials and colour textures. `dispose()` releases those
resources, detaches the group and can safely be called more than once. Methods that
change a disposed layer throw.

Coordinates in the dataset are world coordinates. Rendered coordinates are relative
to the dataset center by default; `layer.origin` exposes that offset. Supply an
explicit world-coordinate `origin` in the options to align several datasets with
the host's scene. Picking returns a point in the host scene's coordinate system.

Use `setGeometryDisplayMode`, `setAppearance`, `setTheme` and `setAttributeColors`
to change presentation. `previewColorDomain({ min, max })` updates uniforms for
that instance; the host can throttle calls with animation frames. Palette/domain
changes do not require rebuilding geometry.

## Packed geometry

`feature.vertices` is a `Float64Array` of world-space XYZ triples. The reader writes
transformed coordinates directly to it. `geometry.polygons` contains Uint32
`indices`, `ringOffsets`, `polygonOffsets`, and `length` (the face count). Each offset
buffer has a terminal sentinel. Geometry-local face order and `sourceFaceIndices`
remain stable, including polygons with holes. `vertexIndices` and
`sourceFaceIndices` are Uint32 arrays too. Attributes and semantic surfaces remain
ordinary objects.

```ts
import { vertexAt, vertexCount, polygonAt } from './modules/cityjson-core'

const count = vertexCount(feature.vertices)
const point = vertexAt(feature.vertices, vertexIndex) // one XYZ tuple
const rings = polygonAt(geometry.polygons, faceIndex) // views into index storage
```

The renderer reads packed buffers directly. Its lower-level geometry builder also
accepts array inputs for CJLoupe's editable drafts. Triangulation uses temporary
storage for the current polygon, without decoding a complete feature or geometry.
Only editing materialises an editable feature's coordinates; commits write them
back to Float64 storage. Undo preserves packed snapshots. Topology changes rebuild
the affected geometry's buffers and retain source-face mappings.

The parser still uses `JSON.parse`, which creates the source object tree. It avoids
building another nested-array viewer model and a post-parse packing pass. Document
vertex remapping is applied while writing polygon indices; callbacks receive the
original source objects, not remapped boundary clones. CityJSONSeq is still loaded
as complete text rather than incrementally streamed.

## Analysing attributes

`collectAttributeValues(dataset, key, inheritFromParents)` yields keyed values from
CityJSON objects. Pass those entries to `analyzeAttributeValues(key, entries)` once.
Then use `colorizeAttributeAnalysis(analysis, paletteId, paletteColors, seed,
customColors)` to change the palette without rescanning the dataset. The colours
module also accepts keyed values from other data sources.

The colour model provides legend/histogram data and object-keyed values or direct
category colours. `ViewerAttributeColorState` is the renderer input, including the
domain, colour stops and missing-value colour. CJLoupe's `useAttributeColors` hook
demonstrates the conversion and manages its per-attribute settings.

## Application responsibilities

CJLoupe's controllers live under `src/features`: loading and stale-result handling,
selection transitions, colour preferences, editing/undo and sharing. Components
for toolbars, feature lists, details and dialogs live under `features/viewer`.

Editing is specific to CJLoupe. Committed edits carry a feature ID and revision so
the viewport refreshes the affected feature. A separate host can call
`layer.updateFeature(featureId)` after changing its own model. Editing policies,
gizmos and undo are not part of the shared layer.

The dataset is a rendering model, not a lossless CityJSON editor model. Original
source text is owned by CJLoupe's `src/lib/source-text.ts`, outside the shared
modules. The app's parser/loading adapter registers text against source descriptor
objects using weak references; validation and downloadable sharing use that store.
Combining datasets preserves these descriptor identities, including when filenames
collide. Module datasets and source/validation descriptors have no `sourceText`
fields, and module I/O does not cache file text. A host that needs original text can
use the loader's `onLoad(dataset, text)` callback and its own storage policy.
This does not add export of geometry edits or retain a second full source document.

## Verification

Run `bun test`, `bun run build` and `bun run lint` in the Nix development shell.
Tests cover parsing and LoDs, inheritance, large attributes, palette reuse,
triangulation with holes, batched/standalone picking, isolated previews, resource
disposal, stale loads, editing/undo and existing share formats.
