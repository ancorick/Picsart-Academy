// The graphics card's time of a frame (EXT_disjoint_timer_query_webgl2). An answer comes some frames later, so the sum and
// the count of those come are kept here, and the meter takes them once a window.
const EXTENSION = "EXT_disjoint_timer_query_webgl2",
  TIME_ELAPSED = 0x88bf,
  GPU_DISJOINT = 0x8fbb,
  /** so many may wait for their answer; more: this frame is not timed */
  MAX_PENDING = 6;

export class GpuTimer {
  sumMs = 0;
  count = 0;
  private readonly free: WebGLQuery[] = [];
  private readonly pending: WebGLQuery[] = [];
  private active: WebGLQuery | null = null;

  private constructor(private readonly gl: WebGL2RenderingContext) {}

  /** null: the browser does not tell the time */
  static create(gl: WebGLRenderingContext | WebGL2RenderingContext): GpuTimer | null {
    if (!(gl instanceof WebGL2RenderingContext)) return null;
    return gl.getExtension(EXTENSION) ? new GpuTimer(gl) : null;
  }

  begin(): void {
    const gl = this.gl;
    // (a lost context took its queries with it)
    if (gl.isContextLost()) return this.forget();
    this.collect();
    if (this.active || this.pending.length >= MAX_PENDING) return;
    const query = this.free.pop() ?? gl.createQuery();
    if (!query) return;
    gl.beginQuery(TIME_ELAPSED, query);
    this.active = query;
  }
  end(): void {
    if (!this.active || this.gl.isContextLost()) return;
    this.gl.endQuery(TIME_ELAPSED);
    this.pending.push(this.active);
    this.active = null;
  }
  dispose(): void {
    const gl = this.gl;
    if (!gl.isContextLost()) {
      if (this.active) {
        gl.endQuery(TIME_ELAPSED);
        gl.deleteQuery(this.active);
      }
      for (const q of this.pending) gl.deleteQuery(q);
      for (const q of this.free) gl.deleteQuery(q);
    }
    this.forget();
  }

  private forget(): void {
    this.free.length = 0;
    this.pending.length = 0;
    this.active = null;
  }
  private collect(): void {
    const gl = this.gl;
    while (this.pending.length > 0) {
      const query = this.pending[0]!;
      if (!gl.getQueryParameter(query, gl.QUERY_RESULT_AVAILABLE)) break;
      // (disjoint: the clock was disturbed, the answer is worth nothing)
      if (!gl.getParameter(GPU_DISJOINT)) {
        this.sumMs += Number(gl.getQueryParameter(query, gl.QUERY_RESULT)) / 1e6;
        this.count++;
      }
      this.pending.shift();
      this.free.push(query);
    }
  }
}
