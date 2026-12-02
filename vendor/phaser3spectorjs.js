// Stub for Phaser's dev-only WebGL inspector dependency.
// The production game never enables WEBGL_DEBUG, so Spector is never
// instantiated; this stub only satisfies the static require in
// phaser/src/renderer/webgl/WebGLRenderer.js.
exports.Spector = function Spector() {
  this.onCapture = { add: function () {} };
  this.captureCanvas = function () {};
  this.captureNextFrame = function () {};
  this.startCapture = function () {};
  this.stopCapture = function () {};
  this.getResultUI = function () {};
  this.getFps = function () {};
  this.log = function () {};
};
