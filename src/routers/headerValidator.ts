import { zValidator } from "@hono/zod-validator";
import { z } from "zod";

export const headerValidator = zValidator(
  "header",
  z.object({
    "X-Tenant-Id": z.string(),
  }),
);
