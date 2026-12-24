"use client";

import { unstable_rethrow } from "next/navigation";
import { useEffect, useState, useTransition, type FormEvent } from "react";
import type { z } from "zod";
import { fail, validationError, type ActionResult, type Failure } from "@/lib/errors";

export type FormValues = Record<string, FormDataEntryValue>;

type Options<Data> = {
  schema: z.ZodType;
  action: (input: FormValues) => Promise<ActionResult<Data>>;
  onSuccess: (data: Data) => void;
  /** The browser asks before it closes the page with unsaved changes. */
  warnsBeforeLeaving?: boolean;
};

type ActionForm = {
  failure: Failure | null;
  isPending: boolean;
  /** For the <form> element. */
  formProps: {
    /** A form sent before the page is ready never puts its values in the address. */
    method: "post";
    noValidate: true;
    onChange: () => void;
    onSubmit: (event: FormEvent<HTMLFormElement>) => void;
  };
};

function focusFirstError(form: HTMLFormElement, { fieldErrors = {} }: Failure): void {
  for (const element of form.elements) {
    const name = element.getAttribute("name");
    if (name && name in fieldErrors && element instanceof HTMLElement) {
      element.focus();
      return;
    }
  }
}

/** Without a connection the request fails, and the form has to stay as it is. */
async function send<Data>(
  request: () => Promise<ActionResult<Data>>,
): Promise<ActionResult<Data>> {
  try {
    return await request();
  } catch (error) {
    unstable_rethrow(error);
    return fail("NO_CONNECTION");
  }
}

/** Checks in the browser first, then in the action. Everything typed stays in the form. */
export function useActionForm<Data>({
  schema,
  action,
  onSuccess,
  warnsBeforeLeaving = false,
}: Options<Data>): ActionForm {
  const [failure, setFailure] = useState<Failure | null>(null);
  const [isChanged, setIsChanged] = useState(false);
  const [isPending, startTransition] = useTransition();

  const mustWarn = warnsBeforeLeaving && isChanged;
  useEffect(() => {
    if (!mustWarn) return;
    const warn = (event: BeforeUnloadEvent) => event.preventDefault();
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [mustWarn]);

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    // The pressed button may carry a value, such as "save as draft".
    const { submitter } = event.nativeEvent as SubmitEvent;
    const values = Object.fromEntries(new FormData(form, submitter));

    function showFailure(next: Failure) {
      setFailure(next);
      focusFirstError(form, next);
    }

    const parsed = schema.safeParse(values);
    if (!parsed.success) {
      showFailure(validationError(parsed.error));
      return;
    }
    setFailure(null);
    startTransition(async () => {
      const result = await send(() => action(values));
      if (!result.ok) {
        showFailure(result);
        return;
      }
      startTransition(() => {
        setIsChanged(false);
        onSuccess(result.data);
      });
    });
  }

  return {
    failure,
    isPending,
    formProps: {
      method: "post",
      noValidate: true,
      onChange: () => setIsChanged(true),
      onSubmit: handleSubmit,
    },
  };
}
