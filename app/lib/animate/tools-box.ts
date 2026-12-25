/**
 * The tool pop-up's box: opened, closed and remembered. Once open it stays open while the person draws and picks (Luke, 2026-12-25: "tool
 * selector stays open unless closed and can be resized"); its size and place are kept with the other settings.
 */
import { updateSettings, useStudio, type ToolsBox } from './store';

export function keepToolsBox(change: Partial<ToolsBox>): void {
  updateSettings({ tools: { ...useStudio.getState().settings.tools, ...change } });
}

/** Right here, beside the pen: the right button, and the pen's barrel button. Already open, it comes to the pen. */
export function openToolsAt(x: number, y: number): void {
  useStudio.setState({ popup: { x, y, pen: true } });
  updateSettings({ hintSeen: true });
  keepToolsBox({ open: true });
}

/** From its key: where it last stood; the first time, at the pen, or at the side of the sheet with no pen over it. Any panel shuts, so the tools are in front. */
export function openTools(pen: { x: number; y: number } | null): void {
  const { x, y } = useStudio.getState().settings.tools;
  const place = x !== null && y !== null ? { x, y } : pen !== null ? { ...pen, pen: true } : { x: 4, y: 44 };
  useStudio.setState({ popup: { ...place, focus: true }, panel: 'none' });
  updateSettings({ hintSeen: true });
  keepToolsBox({ open: true });
}

export function closeTools(): void {
  useStudio.setState({ popup: null });
  keepToolsBox({ open: false });
}
