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
import InkCheck from "./InkCheck";
import Evidence from "./Evidence";
import { useLanguage } from "../locale";
export default function Impact() {
  const { l } = useLanguage();
  const pipeline = [
    [
      l("Handwriting OCR", "Reconocimiento óptico"),
      l(
        "A small neural network reads separated symbols on this device. Students review every line.",
        "Una red neuronal local lee símbolos separados. Cada estudiante revisa las líneas.",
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
        "The demo compares six learned patterns. If unsure, it asks a general question and skips the skill update.",
        "La demo compara seis patrones. En caso de duda, hace una pregunta general sin actualizar el dominio.",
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
            "Two students can give the same wrong answer for different reasons. MisconceptionAI flags the first change, lets students test the idea on an interactive board and turns common mistakes into a five-minute class activity.",
            "Dos estudiantes pueden dar la misma respuesta incorrecta por motivos distintos. MisconceptionAI señala el primer cambio, permite probar la idea en un tablero interactivo y convierte los errores frecuentes en una actividad de cinco minutos.",
          )}
        </p>
        <div className="actions">
          <a href="/?judge=1" className="primary">
            {l("Try the guided demo", "Probar la demo guiada")}
          </a>
          <a href="/learn">{l("Try a lesson", "Probar una lección")}</a>
          <a href="/review">
            {l("Review work before the AI", "Revisar antes que la IA")}
          </a>
          <a href="#reader">{l("Test the scanner", "Probar el lector")}</a>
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
      <InkCheck />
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
          {l(
            "Prototype walkthrough · 2 min 32 s",
            "Recorrido del prototipo · 2 min 32 s",
          )}
        </small>
        <h2>
          {l(
            "From a student’s mistake to tomorrow’s lesson",
            "Del error de un estudiante a la lección de mañana",
          )}
        </h2>
        <p>
          {l(
            "Automated rehearsal with English captions. Try the interactive tour in English or Spanish.",
            "Ensayo automatizado con subtítulos en inglés. Prueba el recorrido interactivo en español o inglés.",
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
            "Built with coding assistance from OpenAI Codex. The demo uses synthetic data, a convolutional symbol reader, a nearest-centroid classifier and Bayesian knowledge tracing. No external language model is needed for the guided tour.",
            "Creado con ayuda de OpenAI Codex. La demo usa datos sintéticos, un lector convolucional de símbolos, un clasificador de centroides y seguimiento bayesiano. El recorrido no requiere un modelo de lenguaje externo.",
          )}
        </p>
        <p>
          {l("Design inspirations", "Inspiraciones de diseño")} ·{" "}
          <a href="https://support.khanacademy.org/hc/en-us/articles/115002552631-What-are-Course-and-Unit-Mastery">
            {l(
              "Khan Academy’s skill progress",
              "Progreso de habilidades en Khan Academy",
            )}
          </a>{" "}
          ·{" "}
          <a href="https://ahaboard.app/ai-math-tutor">
            {l(
              "Ahaboard’s interactive whiteboard",
              "Pizarra interactiva de Ahaboard",
            )}
          </a>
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
