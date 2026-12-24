/** Drivers that let the processor draw. Not every browser owns up to them. */
const SOFTWARE = /swiftshader|llvmpipe|softpipe|software|basic render/i;

let answer: boolean | null = null;

/** Whether a graphics card draws the page. Without one the processor would have to, and 3D would hold up everything. */
export const hasGraphicsCard = (): boolean => {
  if (answer !== null) return answer;
  const context = document.createElement('canvas').getContext('webgl2', { failIfMajorPerformanceCaveat: true });
  const names = context?.getExtension('WEBGL_debug_renderer_info');
  const name = context && names ? String(context.getParameter(names.UNMASKED_RENDERER_WEBGL)) : '';
  answer = context !== null && !SOFTWARE.test(name);
  // Browsers allow only a few of these at one time
  context?.getExtension('WEBGL_lose_context')?.loseContext();
  return answer;
};
