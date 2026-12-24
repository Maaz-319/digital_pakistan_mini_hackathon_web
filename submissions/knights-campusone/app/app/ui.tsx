import React, { createContext, useContext } from "react";
import { people, Data } from "./data";
import { X } from "lucide-react";
export const Ctx = createContext(
  {} as {
    info: import("./Campus").Info;
    campus: import("./Campus").Campus;
    staff: { id: number; name: string }[];
    refresh: () => Promise<void>;
    services: import("./extensions").Services;
    perform: (
      op: string,
      fields?: Record<string, unknown>,
      success?: string,
    ) => Promise<boolean>;
    role: string;
    msg: string;
    db: Data;
    u: number;
    ur: boolean;
    go: (p: string) => void;
    save: (fn: (data: Data) => void, msg?: string) => void;
    toast: (s: string) => void;
    open: (s: string, n?: number) => void;
    modal: string;
    idx: number;
    close: () => void;
  },
);
export const useApp = () => useContext(Ctx);
export function notify(d: Data, who: number[], text: string, page: string) {
  d.notes.unshift({ who, text, page, seen: [] });
}
export function Card({
  title,
  extra,
  children,
  cls = "",
}: {
  title?: string;
  extra?: React.ReactNode;
  children: React.ReactNode;
  cls?: string;
}) {
  return (
    <section className={"panel " + cls}>
      {title && (
        <div className="panelhead">
          <h2>{title}</h2>
          {extra}
        </div>
      )}
      {children}
    </section>
  );
}
export function Modal({
  title,
  children,
}: {
  title: string;
  children: React.ReactNode;
}) {
  const { close, msg } = useApp();
  const r = React.useRef<HTMLDialogElement>(null);
  React.useEffect(() => {
    const d = r.current!;
    d.showModal();
    return () => d.close();
  }, []);
  return (
    <dialog
      aria-label={title}
      ref={r}
      onCancel={close}
      onClick={(e) => {
        if (e.target === r.current) close();
      }}
    >
      <div className="stack popup">
        <div className="row">
          <h2>{title}</h2>
          <button className="icon" onClick={close} aria-label="Close">
            <X />
          </button>
        </div>
        {msg && (
          <div className="notice" role="alert">
            {msg}
          </div>
        )}
        {children}
      </div>
    </dialog>
  );
}
export function Form({
  on,
  submit,
  children,
}: {
  on: (fields: Record<string, string>) => void;
  submit: string;
  children: React.ReactNode;
}) {
  const { toast } = useApp();
  return (
    <form
      className="stack"
      onSubmit={(e) => {
        e.preventDefault();
        let values = Object.fromEntries(
          new FormData(e.currentTarget),
        ) as Record<string, string>;
        for (const k in values) {
          values[k] = values[k].trim();
          if (!values[k]) return toast("Complete each field.");
        }
        on(values);
      }}
    >
      {children}
      <button className="primary">{submit}</button>
    </form>
  );
}
export function Field({
  name,
  label,
  options,
  type = "text",
  hint,
  value,
  min,
  max,
}: {
  name: string;
  label: string;
  options?: string[];
  type?: string;
  hint?: string;
  value?: string | number;
  min?: string | number;
  max?: number;
}) {
  return (
    <label>
      {label}
      {options ? (
        <select name={name} defaultValue={value}>
          {options.map((opt) => (
            <option key={opt}>{opt}</option>
          ))}
        </select>
      ) : (
        <input
          required
          name={name}
          type={type}
          placeholder={hint}
          defaultValue={value}
          maxLength={180}
          min={min}
          max={max}
        />
      )}
    </label>
  );
}
export function Empty({ children }: { children: React.ReactNode }) {
  return <p className="empty">{children}</p>;
}
export const person = (id: number) => people[id]?.[0] || "Student";
export const today = () => new Date().toLocaleDateString("sv-SE");
export function date(day: string) {
  const d = new Date(day + "T12:00:00");
  return (
    <span className="date">
      <small>{d.toLocaleString("en", { month: "short" })}</small>
      {d.getDate()}
    </span>
  );
}
