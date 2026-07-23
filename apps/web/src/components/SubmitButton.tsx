"use client";

import { useFormStatus } from "react-dom";
import { Button, type ButtonProps } from "@movio-studio/ui";

export function SubmitButton({ children, ...props }: ButtonProps) {
  const { pending } = useFormStatus();

  return (
    <Button type="submit" disabled={pending} className="w-full" {...props}>
      {pending ? "Enviando…" : children}
    </Button>
  );
}
