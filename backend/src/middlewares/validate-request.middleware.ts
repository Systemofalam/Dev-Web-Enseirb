import type { RequestHandler } from "express";
import type { z } from "zod";

type RequestPart = "body" | "params" | "query";
type ValidatedLocals<T> = { validated: T };

export function validateRequest<TSchema extends z.ZodType>(
  part: RequestPart,
  schema: TSchema,
): RequestHandler<
  Record<string, string>,
  unknown,
  unknown,
  Record<string, unknown>,
  ValidatedLocals<z.output<TSchema>>
> {
  return (req, res, next) => {
    const result = schema.safeParse(req[part]);
    if (!result.success) return next(result.error);

    res.locals.validated = result.data;
    next();
  };
}
