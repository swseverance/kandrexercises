// jsdom lays nothing out, and leaves these two methods of Range out
// altogether. CodeMirror measures text with them a frame after it renders,
// so without them a test that shows the editor sometimes logs a TypeError
// from that frame. Nothing has a size here, so: no rectangles.
const EMPTY_RECT = {
  x: 0,
  y: 0,
  width: 0,
  height: 0,
  top: 0,
  right: 0,
  bottom: 0,
  left: 0,
  toJSON: () => ({}),
};

if (typeof Range !== 'undefined') {
  Range.prototype.getClientRects ??= () =>
    Object.assign([], { item: () => null }) as unknown as DOMRectList;
  Range.prototype.getBoundingClientRect ??= () => EMPTY_RECT as DOMRect;
}

// Nor does it scroll: the app scrolls its content to the top on navigation.
if (typeof Element !== 'undefined') {
  Element.prototype.scrollTo ??= () => undefined;
}

// Nor into view: the exercise list keeps the open exercise in sight.
if (typeof Element !== 'undefined') {
  Element.prototype.scrollIntoView ??= () => undefined;
}
