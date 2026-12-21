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
import Evidence from "./Evidence";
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
        "The demo checks mathematical patterns and may defer when a change is ambiguous.",
        "La demo revisa patrones matemáticos y puede abstenerse si un cambio es ambiguo.",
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
        "Private classrooms store diagnosis metadata, including a pseudonymous roster ID, a keyed fingerprint of the checked work, the date, the category or unclassified status, and the correction status. Teacher reports show class totals. Classroom records do not store worksheet images or raw transcription.",
        "Las clases privadas guardan metadatos del diagnóstico, como un identificador seudónimo del miembro, una huella con clave del trabajo revisado, la fecha, la categoría o estado sin clasificar y el estado de corrección. Los informes docentes muestran totales de la clase. Los registros de clase no guardan imágenes ni transcripciones originales.",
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
        "Private classrooms require a roster credential in addition to the class code. Only authorized teachers can view their class reports. In connected mode, the configured AI provider receives images submitted for transcription and relevant math text for diagnosis or scratchpad feedback. Crop out names and review the provider’s retention settings before use.",
        "Las clases privadas requieren una credencial de la lista de miembros además del código de clase. Solo los docentes autorizados pueden ver los informes de su clase. En modo conectado, el proveedor de IA configurado recibe las imágenes enviadas para transcripción y el texto matemático pertinente para el diagnóstico o la revisión del borrador. Recorta los nombres y revisa la retención de datos del proveedor antes de usarlo.",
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
      <section className="mission">
        <small className="eyebrow">
          {l("Impact & responsible AI", "Impacto e IA responsable")}
        </small>
        <h1>
          {l(
            "One wrong step can hide a lot of good thinking.",
            "Un error puede ocultar muchos aciertos.",
          )}
        </h1>
        <p>
          {l(
            "A teacher collecting a class of worksheets can see who missed a problem. Finding where each student got stuck takes longer. MisconceptionAI flags one transition, asks the student to rethink it and groups recurring difficulties into a five-minute class activity.",
            "Al revisar trabajos, el docente ve quién falló. Localizar el paso exacto requiere más tiempo. MisconceptionAI señala una transición, invita a revisarla y reúne las dificultades comunes en una actividad de cinco minutos.",
          )}
        </p>
        <div className="actions">
          <a href="/?judge=1" className="primary">
            {l("Try the guided demo", "Probar la demo guiada")}
          </a>
          <a href="/review">
            {l("Review work before the AI", "Revisar antes que la IA")}
          </a>
          <a href="#video">{l("Watch video", "Ver video")}</a>
          <a href="#evidence">{l("See test results ↓", "Ver resultados ↓")}</a>
        </div>
      </section>
      <h2>
        {l(
          "From a worksheet to a teaching decision",
          "Del ejercicio a la decisión docente",
        )}
      </h2>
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
      <section className="card comparisonNotes">
        <h2>
          {l(
            "Same wrong answer. Different mistakes.",
            "Misma respuesta incorrecta. Errores distintos.",
          )}
        </h2>
        <p>
          {l(
            "Could a grader see the difference without the middle step? Try predicting the first error in two pieces of work.",
            "¿Se puede ver la diferencia sin el paso intermedio? Intenta localizar el primer error en dos trabajos.",
          )}
        </p>
        <a className="primary" href="/compare">
          {l("Compare two students →", "Comparar dos estudiantes →")}
        </a>
      </section>
      <Evidence />
      <section className="card comparisonNotes">
        <h2>
          {l("Research behind the design", "Fundamentos de investigación")}
        </h2>
        <p>
          <a href="https://nces.ed.gov/nationsreportcard/subject/publications/stt2024/pdf/2024219NP8.pdf">
            NAEP 2024
          </a>{" "}
          ·{" "}
          {l(
            "41% of U.S. public school eighth graders scored below NAEP Basic in math. This national figure gives context. A local pilot would need its own baseline.",
            "El 41 % de estudiantes de octavo grado de escuelas públicas de EE. UU. quedó por debajo del nivel básico en matemáticas. Un estudio local necesita sus propios datos iniciales.",
          )}
        </p>
        <p>
          <a href="https://ies.ed.gov/ncee/wwc/Docs/PracticeGuide/wwc_algebra_summary_072115.pdf">
            What Works Clearinghouse
          </a>{" "}
          ·{" "}
          {l(
            "The algebra guide recommends discussing errors in worked examples. The comparison lab asks learners to locate the first change that breaks equivalence before reading feedback.",
            "La guía de álgebra recomienda discutir errores en ejemplos resueltos. El laboratorio invita a identificar el primer cambio que rompe la equivalencia antes de ver comentarios.",
          )}
        </p>
        <p>
          <a href="https://doi.org/10.1007/BF01099821">
            Corbett &amp; Anderson (1994)
          </a>{" "}
          ·{" "}
          {l(
            "Knowledge tracing informs the practice meter. Its starting probabilities are design assumptions. The meter estimates mastery and should never determine grades.",
            "El seguimiento del conocimiento inspira el medidor. Las probabilidades iniciales son supuestos. La estimación de dominio no debe determinar calificaciones.",
          )}
        </p>
      </section>
      <section className="card screening" id="video">
        <small className="eyebrow">
          {l("Project film · 2 min 8 s", "Video del proyecto · 2 min 8 s")}
        </small>
        <h2>
          {l(
            "From a student’s mistake to tomorrow’s lesson",
            "Del error de un estudiante a la lección de mañana",
          )}
        </h2>
        <p>
          {l(
            "Silent walkthrough with English captions. The interactive tour is also available in Spanish.",
            "Video sin sonido con subtítulos en inglés. El recorrido interactivo también está en español.",
          )}
        </p>
        <video
          controls
          playsInline
          preload="metadata"
          aria-label={l(
            "MisconceptionAI walkthrough",
            "Demostración de MisconceptionAI",
          )}
          src="/walkthrough.mp4"
        />
        <div className="actions">
          <a href="/walkthrough.mp4">{l("Open video", "Abrir video")}</a>
          <a href="/walkthrough.txt">
            {l("Read transcript", "Leer transcripción")}
          </a>
        </div>
      </section>
      <section className="pilot card">
        <h2>
          {l(
            "What would count as classroom impact?",
            "¿Cómo medir el impacto en clase?",
          )}
        </h2>
        <p>
          {l(
            "In a school-approved pilot, compare ordinary feedback with guided questions on matched problems. Ask teachers to label the first error independently. Measure corrections without help, success on a new problem a week later, and minutes spent reviewing work. Check results separately by language and input method.",
            "En una prueba autorizada, compara los comentarios habituales con preguntas guiadas en ejercicios similares. Pide a docentes que identifiquen el primer error de forma independiente. Mide las correcciones autónomas, el desempeño una semana después y el tiempo de revisión. Compara los idiomas y métodos de entrada.",
          )}
        </p>
        <strong>
          {l(
            "Proposed pilot · No classroom outcomes claimed",
            "Prueba propuesta · Sin resultados de aula todavía",
          )}
        </strong>
      </section>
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
      <footer className="credits">
        <b>{l("Methods & credits", "Métodos y créditos")}</b>
        <p>
          {l(
            "Built with coding assistance from OpenAI Codex. The demo uses synthetic data, a nearest-centroid classifier and Bayesian knowledge tracing. No external language model is needed for the guided tour.",
            "Creado con ayuda de OpenAI Codex. La demo usa datos sintéticos, un clasificador de centroides y seguimiento bayesiano. El recorrido no requiere un modelo de lenguaje externo.",
          )}
        </p>
        <a href="https://orise.orau.gov/si-challenge/complete-the-challenge/requirements.html">
          {l(
            "Presidential SI Challenge requirements ↗",
            "Requisitos del concurso SI ↗",
          )}
        </a>
      </footer>
    </>
  );
}
