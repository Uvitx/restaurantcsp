"use client";
import { useActionState, useState } from "react";
import { editDocument } from "@/app/actions";
import type { Content, Block } from "@/lib/content";
import Image from "next/image";
export function Editor({
  initial,
  docKey,
  admin,
  media,
}: {
  initial: Content;
  docKey: string;
  admin: boolean;
  media: string[];
}) {
  const [doc, set] = useState(initial),
    [preview, show] = useState(false),
    [status, action, busy] = useActionState(editDocument, "");
  const dishes = docKey.startsWith("menu-");
  const setBlock = (i: number, patch: Partial<Block>) =>
    set({
      ...doc,
      blocks: doc.blocks.map((b, j) => (j === i ? { ...b, ...patch } : b)),
    });
  function move(i: number, step: number) {
    const blocks = [...doc.blocks];
    [blocks[i], blocks[i + step]] = [blocks[i + step], blocks[i]];
    set({ ...doc, blocks });
  }
  return (
    <form action={action} className="editor">
      <input type="hidden" name="body" value={JSON.stringify(doc)} />
      <input type="hidden" name="key" value={docKey} />
      <button type="button" className="outline" onClick={() => show(!preview)}>
        {preview ? "Volver a editar" : "Vista previa del borrador"}
      </button>
      {preview ? (
        <div className="preview">
          <h2>{doc.title}</h2>
          <p>{doc.description}</p>
          {doc.blocks.map((b, i) => (
            <div className="record" key={i}>
              {b.image && (
                <Image
                  src={b.image}
                  alt=""
                  width={300}
                  height={180}
                  unoptimized
                />
              )}
              <small>{b.label}</small>
              <h3>{b.title}</h3>
              <p>{b.text}</p>
            </div>
          ))}
        </div>
      ) : (
        <>
          <label>
            Título
            <input
              value={doc.title}
              required
              maxLength={130}
              onChange={(e) => set({ ...doc, title: e.target.value })}
            />
          </label>
          <label>
            Descripción
            <textarea
              value={doc.description}
              maxLength={1400}
              onChange={(e) => set({ ...doc, description: e.target.value })}
            />
          </label>
          {doc.blocks.map((b, i) => (
            <fieldset key={i}>
              <legend>
                {dishes ? "Plato" : "Sección"} {i + 1}
              </legend>
              {(["label", "title", "text"] as const).map((field, j) => (
                <label key={field}>
                  {
                    [
                      "Etiqueta",
                      dishes ? "Nombre del plato" : "Título de sección",
                      docKey === "redes" ? "URL oficial" : "Texto",
                    ][j]
                  }
                  <input
                    value={b[field]}
                    onChange={(e) => setBlock(i, { [field]: e.target.value })}
                  />
                </label>
              ))}
              <label>
                Fotografía
                <select
                  value={b.image}
                  onChange={(e) => setBlock(i, { image: e.target.value })}
                >
                  <option value="">Sin fotografía</option>
                  {media.map((url) => (
                    <option key={url} value={url}>
                      {url.split("/").pop()}
                    </option>
                  ))}
                </select>
              </label>
              {b.image && (
                <Image
                  src={b.image}
                  alt=""
                  width={120}
                  height={80}
                  unoptimized
                />
              )}
              <div className="actions">
                {i > 0 && (
                  <button
                    type="button"
                    className="outline"
                    onClick={() => move(i, -1)}
                  >
                    Subir
                  </button>
                )}
                {i < doc.blocks.length - 1 && (
                  <button
                    type="button"
                    className="outline"
                    onClick={() => move(i, 1)}
                  >
                    Bajar
                  </button>
                )}
                <button
                  type="button"
                  className="outline"
                  onClick={() =>
                    set({
                      ...doc,
                      blocks: doc.blocks.filter((_, idx) => idx !== i),
                    })
                  }
                >
                  {dishes ? "Quitar plato" : "Quitar sección"}
                </button>
              </div>
            </fieldset>
          ))}
          <button
            type="button"
            className="outline"
            onClick={() =>
              set({
                ...doc,
                blocks: [
                  ...doc.blocks,
                  {
                    label: "",
                    title: dishes ? "Nuevo plato" : "Nueva sección",
                    text: "",
                    image: "",
                  },
                ],
              })
            }
          >
            {dishes ? "Añadir plato" : "Añadir sección"}
          </button>
          <details>
            <summary>Configuración SEO</summary>
            <label>
              Título para buscadores
              <input
                maxLength={100}
                value={doc.seoTitle}
                onChange={(e) => set({ ...doc, seoTitle: e.target.value })}
              />
            </label>
            <label>
              Descripción para buscadores
              <textarea
                maxLength={220}
                value={doc.seoDescription}
                onChange={(e) =>
                  set({ ...doc, seoDescription: e.target.value })
                }
              />
            </label>
          </details>
        </>
      )}
      <div>
        <button name="intent" value="draft" className="button" disabled={busy}>
          Guardar borrador
        </button>
        {admin && (
          <button
            name="intent"
            value="publish"
            className="button"
            disabled={busy}
          >
            Publicar
          </button>
        )}
      </div>
      <p role="status">{status}</p>
    </form>
  );
}
