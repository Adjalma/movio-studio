"use client";

import { useActionState } from "react";
import Link from "next/link";
import { signInAction, type AuthFormState } from "../actions";
import { SubmitButton } from "@/components/SubmitButton";

const initialState: AuthFormState = {};

export default function LoginPage() {
  const [state, formAction] = useActionState(signInAction, initialState);

  return (
    <form action={formAction} className="space-y-5">
      <div>
        <h2 className="text-lg font-semibold text-slate-900">Bem-vindo de volta</h2>
        <p className="mt-0.5 text-sm text-slate-500">Entre na sua conta para continuar.</p>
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
          autoComplete="current-password"
          className="w-full"
        />
      </div>

      {state.error ? <p className="text-sm text-red-600">{state.error}</p> : null}

      <SubmitButton>Entrar</SubmitButton>

      <p className="text-center text-sm text-slate-500">
        Não tem conta?{" "}
        <Link href="/signup" className="font-medium text-brand-accent hover:underline">
          Criar conta
        </Link>
      </p>
    </form>
  );
}
