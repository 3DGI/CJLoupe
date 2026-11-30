# CJLoupe's Vimoc integration

CJLoupe pins Vimoc to a GitHub commit in `package.json` and `bun.lock`. For
installation, package entry points and examples, see the
[Vimoc README](https://github.com/3DGI/vimoc#readme).

## Loading and sharing

`src/lib/cityjson.ts` is CJLoupe's compatibility adapter. It adds val3dity
annotations and reads embedded viewer state through the parser's optional
callbacks. The adapter and `src/types/cityjson.ts` provide the application's
CityJSON imports.

CityJSONSeq loads read the source as complete text. The parser uses
`JSON.parse` and applies document vertex remapping while writing polygon
indices to the packed buffers. Its callbacks receive the original source objects.

`src/lib/source-text.ts` stores original input text in a weak map keyed by source
descriptor objects. Combining datasets preserves descriptor identity, including
when filenames collide. Validation and downloadable sharing use the stored
text. Downloaded CityJSON files retain the original geometry and embed the
current viewer state.

## Editing geometry

The viewport materialises vertex coordinates as arrays for editable drafts and
passes them to Vimoc's lower-level geometry builder. The editor commits vertices
back to packed storage and snapshots the packed data for undo. Topology changes
rebuild the affected geometry's buffers and retain source-face mappings. Each
committed edit carries a feature ID and revision so the viewport can refresh
the affected feature.

## Attribute colours

The `useAttributeColors` hook in `src/features/colors` manages per-attribute
preferences and converts Vimoc's colour models into `ViewerAttributeColorState`
for the viewport. The model also supplies the legend and histogram data for the
details panel.

## Viewer controls

CJLoupe's controllers under `src/features` handle loading and stale results,
selection transitions, colour preferences, editing and undo, and sharing.
Toolbar, feature list, details and dialog components live under
`src/features/viewer`.
