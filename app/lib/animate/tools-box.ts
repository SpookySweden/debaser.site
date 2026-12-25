/**
 * The tool pop-up's box: opened, closed and remembered. Once open it stays open while the person draws and picks (Luke, 2026-12-25: "tool
 * selector stays open unless closed and can be resized"); its size and place are kept with the other settings.
 */
import { toolsPlace, updateSettings, useStudio, type ToolsBox } from './store';

export function keepToolsBox(change: Partial<ToolsBox>): void {
  updateSettings({ tools: { ...useStudio.getState().settings.tools, ...change } });
}

/** Right here, beside the pen: the right button, and the pen's barrel button. Already open, it comes to the pen. */
export function openToolsAt(x: number, y: number): void {
  useStudio.setState({ popup: { x, y, pen: true } });
  updateSettings({ hintSeen: true });
  keepToolsBox({ open: true });
}

/** From its key: where it last stood; until it has been put somewhere, against the side of the sheet, off the drawing. Any panel shuts, so the tools are in front. */
export function openTools(): void {
  useStudio.setState({ popup: { ...toolsPlace(useStudio.getState().settings.tools), focus: true }, panel: 'none' });
  updateSettings({ hintSeen: true });
  keepToolsBox({ open: true });
}

export function closeTools(): void {
  useStudio.setState({ popup: null });
  keepToolsBox({ open: false });
}
