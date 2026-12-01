"use client";
import { useActionState, useEffect } from "react";
import { submitQuote, setMember, uploadMedia, createPage } from "@/app/actions";
export function QuoteForm({ demo }: { demo: boolean }) {
  const [state, action, busy] = useActionState(submitQuote, "");
  useEffect(() => {
    if (state === "ok") {
      const w = window as Window & {
        dataLayer?: object[];
        gtag?: (...a: unknown[]) => void;
      };
      if (w.gtag) w.gtag("event", "generate_lead");
      else (w.dataLayer ??= []).push({ event: "generate_lead" });
    }
  }, [state]);
  if (state === "ok")
    return (
      <div className="notice" role="status">
        <h2>Solicitud recibida</h2>
        <p>
          {demo
            ? "La solicitud se guardó en la demostración local."
            : "Nuestro equipo revisará tu solicitud de cotización."}
        </p>
      </div>
    );
  return (
    <form className="form" action={action}>
      {demo && (
        <p className="notice">
          Formulario de demostración. Utiliza datos ficticios.
        </p>
      )}
      <label>
        Empresa
        <input
          name="company"
          required
          minLength={2}
          maxLength={150}
          autoComplete="organization"
        />
      </label>
      <div className="formrow">
        <label>
          Nombre de contacto
          <input
            name="name"
            required
            minLength={2}
            maxLength={120}
            autoComplete="name"
          />
        </label>
        <label>
          Correo electrónico
          <input
            name="email"
            type="email"
            autoComplete="email"
            required
            maxLength={254}
          />
        </label>
      </div>
      <label>
        Número de comensales
        <input name="people" type="number" min="1" max="100000" required />
      </label>
      <label>
        ¿Qué servicio necesitas?
        <textarea name="message" maxLength={2000} />
      </label>
      <div className="hp" aria-hidden="true">
        <label>
          Sitio web
          <input tabIndex={-1} autoComplete="off" name="website" />
        </label>
      </div>
      {state && <p role="alert">{state}</p>}
      <button disabled={busy} className="button">
        {busy ? "Enviando…" : "Enviar solicitud"}
      </button>
    </form>
  );
}
export function MemberForm() {
  const [state, action, busy] = useActionState(setMember, "");
  return (
    <form action={action} className="form">
      <label>
        Correo de la cuenta
        <input type="email" name="email" required />
      </label>
      <label>
        Permiso
        <select name="role">
          <option value="editor">Editor</option>
          <option value="admin">Administrador</option>
          <option value="revocar">Revocar acceso</option>
        </select>
      </label>
      <button className="button" disabled={busy}>
        Actualizar permisos
      </button>
      <p role="status">{state}</p>
    </form>
  );
}
export function Upload() {
  const [state, action, busy] = useActionState(uploadMedia, "");
  return (
    <form action={action} className="form">
      <label>
        Imagen (JPG, PNG o WebP, hasta 3 MB)
        <input
          name="image"
          type="file"
          accept="image/png,image/jpeg,image/webp"
          required
        />
      </label>
      <button className="button" disabled={busy}>
        Subir imagen
      </button>
      <p role="status">{state}</p>
    </form>
  );
}

export function NewPage() {
  const [state, action, busy] = useActionState(createPage, "");
  return (
    <details>
      <summary>Crear página</summary>
      <form action={action} className="form">
        <label>
          Título de la página
          <input name="title" maxLength={130} required />
        </label>
        <label>
          Dirección URL
          <input
            name="slug"
            placeholder="servicios-especiales"
            pattern="[a-z][a-z0-9\-]{0,62}"
            required
          />
        </label>
        <button className="outline" disabled={busy}>
          Crear borrador
        </button>
        <p role="status">{state}</p>
      </form>
    </details>
  );
}
