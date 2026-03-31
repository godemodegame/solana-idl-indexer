import { z } from 'zod';

const slotIndexingSchema = z.object({
  mode: z.literal('slots'),
  fromSlot: z.coerce.bigint(),
  toSlot: z.coerce.bigint(),
});

const signatureIndexingSchema = z.object({
  mode: z.literal('signatures'),
  signatures: z.array(z.string().min(1)).min(1),
});

export const indexingRequestSchema = z
  .object({
    programId: z.string().min(1, 'programId is required'),
    idl: z.record(z.string(), z.unknown()).optional(),
    idlPath: z.string().min(1).optional(),
    idlAccountAddress: z.string().min(1).optional(),
  })
  .and(z.union([slotIndexingSchema, signatureIndexingSchema]))
  .superRefine((input, ctx) => {
    if (!input.idl && !input.idlPath && !input.idlAccountAddress) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['idl'],
        message: 'Provide idl, idlPath, or idlAccountAddress',
      });
    }

    if (input.mode === 'slots' && input.fromSlot > input.toSlot) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['fromSlot'],
        message: 'fromSlot must be less than or equal to toSlot',
      });
    }
  });

export type IndexingRequest = z.infer<typeof indexingRequestSchema>;
