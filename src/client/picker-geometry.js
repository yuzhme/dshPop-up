// Composer-anchored picker geometry. The shipped picker was effectively pinned at its 190px minimum
// in the docked composer. The requested height is twice that rendered height, still clamped to the
// space above the composer so a short window or a tall multi-line draft can never push it off-screen.
export const PREVIOUS_PICKER_HEIGHT = 190;
export const PICKER_HEIGHT_MULTIPLIER = 2;
export const PICKER_TARGET_HEIGHT = PREVIOUS_PICKER_HEIGHT * PICKER_HEIGHT_MULTIPLIER;
export const PICKER_TOP_CLEARANCE = 12;
export const PICKER_ANCHOR_GAP = 6;

/**
 * Convert the composer card's viewport rect into fixed coordinates for the portal shell.
 * @param {{left:number, top:number, width:number}} cardRect
 * @param {number} viewportHeight
 * @param {number} [gap] space between the card and the popup's bottom edge.
 * @returns {{left:number, width:number, bottom:number}} fixed-position values in CSS pixels.
 */
export function pickerAnchorFrame(cardRect, viewportHeight, gap = PICKER_ANCHOR_GAP) {
  const viewport = Number.isFinite(viewportHeight) ? viewportHeight : 0;
  return {
    left: Math.max(0, Math.round(cardRect?.left ?? 0)),
    width: Math.max(0, Math.round(cardRect?.width ?? 0)),
    bottom: Math.max(0, Math.round(viewport - (cardRect?.top ?? 0) + gap)),
  };
}

/**
 * @param {number} anchoredBottom CSS-pixel bottom of the menu in the viewport.
 * @param {number} viewportHeight CSS-pixel viewport height.
 * @param {number} [clearance] space kept between the popup and the top of the window.
 * @returns {number} CSS-pixel height: normally 380px, clamped to available space.
 */
export function pickerHeightFor(anchoredBottom, viewportHeight, clearance = PICKER_TOP_CLEARANCE) {
  const available = Math.min(anchoredBottom, viewportHeight) - clearance;
  if (!Number.isFinite(available)) return PICKER_TARGET_HEIGHT;
  return Math.max(0, Math.min(PICKER_TARGET_HEIGHT, Math.floor(available)));
}
