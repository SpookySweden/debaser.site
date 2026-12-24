"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.mockWait = mockWait;
/**
 * Test only: one round trip's wait on the mock stores MEDIA's first screen reads (the saved stream, the history, letters,
 * recommendations and people's picks), so a local drive can time MEDIA as if each read crossed the network
 * (R1130-64, scripts/drive-media-fast.cjs). Unset, as everywhere but such a drive, it waits for nothing.
 * Called only on mock paths (Temp/check-kept.cjs holds where NEXT_PUBLIC_MOCK_DELAY_MS is named, and who calls this).
 */
const MOCK_DELAY_MS = Math.max(0, Number(process.env.NEXT_PUBLIC_MOCK_DELAY_MS ?? 0) || 0);
function mockWait() {
    return MOCK_DELAY_MS > 0 ? new Promise((resolve) => setTimeout(resolve, MOCK_DELAY_MS)) : Promise.resolve();
}
