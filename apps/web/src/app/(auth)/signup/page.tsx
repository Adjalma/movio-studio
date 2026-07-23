"use client";

import { useActionState } from "react";
import Link from "next/link";
import { signUpAction, type AuthFormState } from "../actions";
import { SubmitButton } from "@/components/SubmitButton";

const initialState: AuthFormState = {};

export default function SignupPage() {
  const [state, formAction] = useActionState(signUpAction, initialState);

  return (
    <form action={formAction} className="space-y-5">
      <div>
        <h2 className="text-lg font-semibold text-slate-900">Criar conta</h2>
        <p className="mt-0.5 text-sm text-slate-500">Leva menos de um minuto.</p>
      </div>

      <div className="space-y-1.5">
        <label htmlFor="fullName" className="text-sm font-medium text-slate-700">
          Nome
        </label>
        <input id="fullName" name="fullName" type="text" required autoComplete="name" className="w-full" />
      </div>

      <div className="space-y-1.5">
        <label htmlFor="email" className="text-sm font-medium text-slate-700">
          E-mail
        </label>
        <input id="email" name="email" type="email" required autoComplete="email" className="w-full" />
      </div>

      <div className="space-y-1.5">
        <label htmlFor="password" className="text-sm font-medium text-slate-700">
          Senha
        </label>
        <input
          id="password"
          name="password"
          type="password"
          required
          minLength={8}
          autoComplete="new-password"
          className="w-full"
        />
      </div>

      {state.error ? <p className="text-sm text-red-600">{state.error}</p> : null}
      {state.info ? <p className="text-sm text-emerald-600">{state.info}</p> : null}

      <SubmitButton>Criar conta</SubmitButton>

      <p className="text-center text-sm text-slate-500">
        Já tem conta?{" "}
        <Link href="/login" className="font-medium text-brand-accent hover:underline">
          Entrar
        </Link>
      </p>
    </form>
  );
}
