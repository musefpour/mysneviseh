export { HtmlEditor, type HtmlEditorProps } from './components/HtmlEditor'
export {
  COLOR_PALETTES,
  COLOR_PALETTE_IDS,
  DEFAULT_COLOR_PALETTE,
  DEFAULT_CUSTOM_PALETTE,
  isColorPaletteId,
  resolvePaletteColors,
  type ColorPaletteId,
  type ColorPaletteMeta,
  type CustomPaletteColors,
  type PresetColorPaletteId,
} from './lib/colorPalettes'
export {
  EDITOR_LOCALES,
  EDITOR_LOCALE_IDS,
  DEFAULT_EDITOR_LOCALE,
  isEditorLocale,
  type EditorLocale,
  type EditorLocaleMeta,
} from './lib/editorLocale'
export { DEFAULT_HTML_EDITOR_API_KEY } from './lib/telemetry'
