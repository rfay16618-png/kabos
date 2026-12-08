import {
  getSessionCookieName,
  getSessionCookieOptions,
} from "./_core/cookies";
import { systemRouter } from "./_core/systemRouter";
import { publicProcedure, router } from "./_core/trpc";
import { invokeLLM } from "./_core/llm";
import { transcribeAudio } from "./_core/voiceTranscription";
import { z } from "zod";

export const appRouter = router({
  // if you need to use socket.io, read and register route in server/_core/index.ts, all api should start with '/api/' so that the gateway can route correctly
  system: systemRouter,
  auth: router({
    me: publicProcedure.query((opts) => opts.ctx.user),
    logout: publicProcedure.mutation(({ ctx }) => {
      const cookieOptions = getSessionCookieOptions(ctx.req);
      ctx.res.clearCookie(getSessionCookieName(ctx.req), {
        ...cookieOptions,
        maxAge: -1,
      });
      return {
        success: true,
      } as const;
    }),
  }),

  studio: router({
    improveText: publicProcedure
      .input(z.object({ text: z.string().min(1).max(2000), action: z.enum(["polish", "shorten", "headline", "caption"]) }))
      .mutation(async ({ input }) => {
        const action = input.action === "polish" ? "حسّن الصياغة" : input.action === "shorten" ? "اختصر النص" : input.action === "headline" ? "حوّل النص إلى عنوان جذاب" : "قسّم النص إلى تعليقات قصيرة كل واحدة في سطر";
        const result = await invokeLLM({ messages: [{ role: "system", content: "أنت مساعد تحرير عربي داخل تطبيق فيديو. أعد النص فقط دون مقدمات أو علامات اقتباس." }, { role: "user", content: `${action}:\n${input.text}` }], maxTokens: 800 });
        const content = result.choices[0]?.message.content;
        return { text: typeof content === "string" ? content.trim() : input.text };
      }),
  }),
  voice: router({
    transcribe: publicProcedure
      .input(z.object({ audioUrl: z.string().url(), language: z.string().optional(), prompt: z.string().optional() }))
      .mutation(async ({ input }) => {
        const result = await transcribeAudio(input);
        if ("error" in result) throw new Error(`${result.error}${result.details ? `: ${result.details}` : ""}`);
        return result;
      }),
  }),

  // TODO: add feature routers here, e.g.
  // todo: router({
  //   list: protectedProcedure.query(({ ctx }) =>
  //     db.getUserTodos(ctx.user.id)
  //   ),
  // }),
});

export type AppRouter = typeof appRouter;
