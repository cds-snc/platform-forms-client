import {
  trace,
  Span,
  SpanStatusCode,
  Tracer,
  Attributes,
  SpanOptions,
} from "@opentelemetry/api";

const tracer: Tracer = trace.getTracer("gc-forms-filler");

export async function traceFunction<T>(
  spanName: string,
  operation: (span: Span) => Promise<T> | T,
  options?: SpanOptions & { attributes?: Attributes },
): Promise<T> {
  return tracer.startActiveSpan(spanName, options ?? {}, async (span) => {
    try {
      const result = await operation(span);
      span.setStatus({ code: SpanStatusCode.OK });
      return result;
    } catch (error) {
      if (error instanceof Error) {
        span.recordException(error);
        span.setStatus({ code: SpanStatusCode.ERROR, message: error.message });
      }
      throw error;
    } finally {
      span.end();
    }
  });
}
