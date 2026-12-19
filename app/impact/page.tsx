"use client";
import {
  ScanLine,
  ListChecks,
  Tags,
  ChartNoAxesCombined,
  LockKeyhole,
  ShieldCheck,
  Users,
  Accessibility,
} from "lucide-react";
import { useLanguage } from "../locale";
export default function Impact() {
  const { l } = useLanguage();
  const pipeline = [
    [
      l("Handwriting OCR", "Reconocimiento óptico"),
      l(
        "Review the extracted math line by line. Demo samples use prepared transcriptions.",
        "Revisa cada línea. Las muestras de la demo usan transcripciones preparadas.",
      ),
    ],
    [
      l("Step verification", "Verificación de pasos"),
      l(
        "Compare steps in order. Stop at the first change that breaks the math.",
        "Compara los pasos en orden y detente en el primer error.",
      ),
    ],
    [
      l("Misconception classifier", "Clasificación del error"),
      l(
        "Select one of 17 teaching categories and its guiding question.",
        "Elige una de las 17 categorías y su pregunta guía.",
      ),
    ],
    [
      l("Adaptive practice · BKT", "Práctica adaptativa · BKT"),
      l(
        "Bayesian knowledge tracing updates the skill estimate after each attempt.",
        "El seguimiento bayesiano actualiza el dominio estimado después de cada intento.",
      ),
    ],
  ];
  const policies = [
    [
      l("What stays private", "Privacidad"),
      l(
        "No student accounts, names, emails or worksheet images are saved by the app. Reports aggregate class code, skill, date and correction status. A random event ID connects a correction to its scan.",
        "La aplicación no guarda cuentas, nombres, correos ni imágenes de estudiantes. Los informes agrupan código de clase, habilidad, fecha y estado de corrección. Un identificador aleatorio vincula la corrección al evento.",
      ),
    ],
    [
      l("How hints stay safe", "Seguridad de las pistas"),
      l(
        "Prompts prohibit solutions. A deterministic filter accepts only approved questions and hints for the selected skill. After two misses, a worked example must have a different prompt and result.",
        "Las instrucciones prohíben dar soluciones. Un filtro solo acepta preguntas y pistas aprobadas para la habilidad. Tras dos errores se muestra otro ejemplo con un enunciado y resultado distintos.",
      ),
    ],
    [
      l("Before classroom use", "Antes de usar en clase"),
      l(
        "Use anonymous group codes and crop out names. In connected mode, the model provider receives work for processing. Class codes are shared labels without access controls. Schools must review provider retention, consent, access and FERPA/COPPA obligations before using real student data.",
        "Usa códigos anónimos y recorta los nombres. En modo conectado el proveedor procesa los trabajos. Los códigos no controlan el acceso. La escuela debe revisar retención, consentimiento, acceso y requisitos de FERPA y COPPA antes de usar datos reales.",
      ),
    ],
    [
      l("Student control", "Control del estudiante"),
      l(
        "Students can correct a misread line and switch languages or display settings at any time. Mastery and session summaries stay in this browser. Clear site data on shared devices. Treat diagnoses as suggestions for review, never grades.",
        "Puedes corregir cualquier línea y cambiar el idioma o la pantalla. El dominio y las sesiones se guardan en este navegador. Borra los datos en equipos compartidos. Los diagnósticos son sugerencias, no calificaciones.",
      ),
    ],
  ];
  return (
    <>
      <small className="eyebrow">
        {l("Impact & responsible AI", "Impacto e IA responsable")}
      </small>
      <h1>
        {l(
          "Help students find their own next step.",
          "Ayuda para descubrir el próximo paso.",
        )}
      </h1>
      <p>
        {l(
          "A student sees one question. A teacher sees which idea the class needs to revisit.",
          "El estudiante ve una pregunta. El docente ve qué concepto conviene repasar.",
        )}
      </p>
      <ol className="pipeline">
        {pipeline.map(([name, text], i) => {
          const Icon = [ScanLine, ListChecks, Tags, ChartNoAxesCombined][i];
          return (
            <li className="card" key={i}>
              <Icon />
              <small>0{i + 1}</small>
              <h2>{name}</h2>
              <p>{text}</p>
            </li>
          );
        })}
      </ol>
      <div className="split policies">
        {policies.map(([name, text], i) => {
          const Icon = [LockKeyhole, ShieldCheck, Users, Accessibility][i];
          return (
            <section key={i} className="card">
              <Icon />
              <h2>{name}</h2>
              <p>{text}</p>
            </section>
          );
        })}
      </div>
    </>
  );
}
