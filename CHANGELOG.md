# Changelog

## Unreleased

- Do not rebuild scene unnecessarily when picking
- Use packed buffers for cityjson geometry to reduce memory requirements
- Add a toggle below the material button to show object geographical extents as wireframe boxes only when `geographicalExtent` is declared in the input
- Show parent attributes below the selected object's own attributes in the left panel, grouped by parent type
- Show the Attributes tab before Geometries and select it by default
- Fix loading CityJSON and val3dity report URLs ending in `.gz` by preserving the original URL
- Migrate to shadcn/ui with base ui
- LoD chooser is now a dropdown menu
- Remove experimental val3dity runner button
- Add support for the val3dity CityJSON extension version 0.3.0
- Store UI panel state in share links and shorten share URL's by using compression and omitting default values. 
- Modularise core functionalities as modules into an external repository
- Add support for coloring by semantic surface attributes

## 0.9.0 - 2026-08-18

- Add shareable viewer-state snapshots: copy links for URL-backed scenes or download state-enriched CityJSON files and ZIP bundles for local scenes
- Open the file chooser on startup instead of automatically loading the sample, with the bundled sample available as an example
- Reimplement normal coloring mode to calculate color in-shader
- Add semantic surface type badge to face vertex circulator panel in edit mode
- Display all geometries of the selected LoD, rather than just the first geometry per object
- Pick, outline, inspect, and edit individual geometries within multi-geometry objects
- Add a ruler tool for measuring between surface clicks, with vertex snapping in edit mode
- Allow clear selection in edit mode to deselect selected faces and vertices
- Redesign the file metadata dialog with tabs for opened files, source locations, and val3dity summary counts
- Add CityObjects error-code filtering with a popover of checkbox toggles when showing validation errors only
- Add option to synchronised camera's between different CJLoupe tabs, use button in bottom right to launch such a camera synchronised tab.
- Allow opening multiple files at once
- Add support for the experimental val3dity CityJSON extension version 0.2.0
- Detect whether dropped `.json` files are CityJSON documents or standalone val3dity reports from their contents
- Put the val3dity errors under relvant geometry in geometry tab
- Prevent clipping through meshes when zooming out from close orthographic views
- Add distance measuring tool

## 0.8.0 - 2026-06-14

- Performance improvements for file loading
- Fix an issue with the copy buttons that resulted in console errors
- Simplify object list. Flatten it for regular CityJSON files (no feature containers)
- Fix autoscroll in object list on object selection in 3D viewport
- Add experimental in-browser val3dity validation
- Restore the previous inspect picking mode when centering validation errors
- Disable clearing the selection while in inspect mode
- Switch to orthographic projection when maxing out focal length slider, set 18 mm minimum focal length
- Add button for top-down camera view
- Make viewport center coordinates editable from the status bar
- Add coloring mode by normal direction
- Change semantic coloring button into a appearance mode selector

## 0.7.0 - 2026-05-12

- Fix issue with colormap clamping past max value
- Make pinned attributes remember selected colormap
- Allow to clear selection. Start without selected object
- Add button to reverse colormap
- Improve performance for large datasets by batching into fewer threejs objects
- Performance improvements for editing objects in large datasets
- Add jump flood outline rendering for selected object/face
- Allow face picking outside of semantics mode
- Use table layout for semantic attribute list
- Disable auto vertex centering in inspect mode

## 0.6.0 - 2026-05-08

- Reveal viewport hotkey hints as tooltips when the help panel is open
- Flatten chrome surfaces by removing translucency and backdrop blur
- Fix bug that made object without semantic surfaces darker when toggling between light/dark mode
- Reduce memory usage, allowing for loading of larger CityJSONL files
- Improve error message for CityJSON files that are too large to load
- Improve object and semantic surface colors based on types
- Fix bug that caused mis-indexed triangulations in some datasets
- Add hotkey 'D' in inspect mode to delete the selected face
- Improve vertex selection in inspect mode
- Add system setting to light/dark mode button
- Add object coloring based on colormapped object attributes

## 0.5.0 - 2026-05-04

- Fix crash while loading file with very large geometries
- Add button to copy feature ID to clipboard
- Add desktop pinned attributes for tracking selected object values in the viewport
- Show filename in page title
- Refine feature and details panel metadata layout: joined geometry type/LoD chips, object type count pills, tab count badges, and shared ID copy buttons
- Refine semantic attribute panel: stay open when selecting another semantic surface

## 0.4.0 - 2026-04-16

- Show the app version in the rail and open the changelog from it.
- Improvements to mobile UI
- Add file information dialog showing CityJSON version, transform, feature count, and populated metadata fields
- remodel file open dialog
- Add support for loading CityJSON and val3dity report files from URLs via dialog, paste (`cj` only), or `?cj=` / `?val=` URL parameters

## 0.3.0 - 2026-04-14

- Add support for regular CityJSON files
- Do not pick hidden objects
- Remember picking mode when entering/exiting inspect mode
- Refine vertex cycle panel in inspect mode
- Refine inspect mode colors and selection appearance
- New open file dialog
- Refined the desktop viewport chrome with Blender-style tool icons, a vertical tool bar, a compact bottom status bar, viewport-center coordinates, and a pick-mode dropdown.

## 0.2.0 - 2026-04-10

- LoD support
- Show object tree in features list items
- Simplify details panel and add tab for object geometries
- Show loading indicator when loading a file
- Automatically enter edit mode when centering on a val3dity error item
- Redesign how object/face/vertex picking works
- feature labels now use the feature ID directly, trimming a leading `NL.IMBAG.Pand.` prefix
- feature list is now virtualized for better sidebar performance with large datasets
- feature panel header was compacted
- desktop sidebar content is no longer kept mounted while the sidebar is collapsed, reducing panel toggle cost
- detail error and attribute panels now fully reset on feature/object selection changes, preventing stale error rows from persisting across selections
- details attributes now show both active object attributes and parent feature attributes in separate sections
- edit mode now cycles ordered face ring entries, including repeated vertices, and avoids duplicate closing edges on explicitly closed rings
- entering edit mode now disables semantic coloring
- details panel hides the error count when no val3dity report is loaded
- validation report uploads now fail fast for invalid val3dity JSON structure or non-matching datasets

## 0.1.0 - 2026-04-08

Initial release.

- 3D CityJSONL viewer with feature browsing and inspection
- val3dity report loading and error inspection
- semantic surface visualisation
- edit mode with face, ring, and vertex inspection
- mobile-friendly read-only inspection UI
