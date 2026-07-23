"use client";

import { useActionState } from "react";
import Link from "next/link";
import { signInAction, type AuthFormState } from "../actions";
import { SubmitButton } from "@/components/SubmitButton";

const initialState: AuthFormState = {};

export default function LoginPage() {
  const [state, formAction] = useActionState(signInAction, initialState);

  return (
    <form action={formAction} className="space-y-4">
      <h2 className="text-lg font-semibold text-slate-900">Entrar</h2>

      <div className="space-y-1">
        <label htmlFor="email" className="text-sm font-medium text-slate-700">
          E-mail
        </label>
        <input
          id="email"
          name="email"
          type="email"
          required
          autoComplete="email"
          className="w-full rounded-md border border-slate-300 px-3 py-2 text-sm focus:border-slate-500 focus:outline-none"
        />
      </div>

      <div className="space-y-1">
        <label htmlFor="password" className="text-sm font-medium text-slate-700">
          Senha
        </label>
        <input
          id="password"
          name="password"
          type="password"
          required
          autoComplete="current-password"
          className="w-full rounded-md border border-slate-300 px-3 py-2 text-sm focus:border-slate-500 focus:outline-none"
        />
      </div>

      {state.error ? <p className="text-sm text-red-600">{state.error}</p> : null}

      <SubmitButton>Entrar</SubmitButton>

      <p className="text-center text-sm text-slate-500">
        Não tem conta?{" "}
        <Link href="/signup" className="font-medium text-slate-900 underline">
          Criar conta
        </Link>
      </p>
    </form>
  );
}
