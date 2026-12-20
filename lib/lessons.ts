// These are independent concept models. No worksheet, target answer or
// student identifier is passed into an activity.
export type Copy = readonly [string, string];
export const lessons = [
  [0, "Equal groups", "Grupos iguales"],
  [1, "Fraction strips", "Tiras de fracciones"],
  [4, "Balance an equation", "Equilibrio de ecuaciones"],
  [2, "Reverse a move", "Invertir un movimiento"],
  [3, "Order of operations", "Orden de operaciones"],
  [16, "Bundle tens", "Formar decenas"],
  [5, "Sort like terms", "Agrupar términos semejantes"],
  [6, "Build a power", "Construir potencias"],
  [14, "Mix a ratio", "Mezclar proporciones"],
  [15, "Cover a rectangle", "Cubrir un rectángulo"],
  [13, "Find a fair share", "Repartir por igual"],
  [24, "Walk the slope", "Recorrer una pendiente"],
] as const;
export type LessonID = (typeof lessons)[number][0];
export function hasLesson(n: number): n is LessonID {
  return lessons.some((l) => l[0] === n);
}
export type Move = { values: number[]; selected: number[]; source?: number };
export type Activity = {
  skill: LessonID;
  // Two quantities describing the illustration. These are parameters for
  // the model, never imported from the student's current calculation.
  a: number;
  b: number;
  initial: Move;
  task: Copy;
  hint: Copy;
  check: (move: Move) => boolean;
  question: Copy;
  reason: Copy;
  distractor: Copy;
  rethink: Copy;
  items?: string[];
};
const start = (values: number[] = [], selected: number[] = []): Move => ({
  values,
  selected,
});
export function makeActivity(skill: LessonID, round: number): Activity {
  const r = round % 3;
  switch (skill) {
    case 0: {
      const a = [3, 4, 2][r],
        b = [2, 1, 3][r];
      return {
        skill,
        a,
        b,
        initial: start(
          [],
          Array.from({ length: a }, (_, i) => 2 * i).concat(1),
        ),
        task: [
          "Each pack needs a bar and a set of dots. Tap the slots to make every pack complete.",
          "Cada paquete lleva una barra y un grupo de puntos. Toca los espacios para completar todos los paquetes.",
        ],
        hint: [
          "Compare one pack at a time. Did both parts get copied into each pack?",
          "Compara los paquetes uno a uno. ¿Copiaste ambas partes en cada paquete?",
        ],
        check: (m) => m.selected.length === a * 2,
        question: [
          "What does the factor outside parentheses count?",
          "¿Qué cuenta el factor fuera de los paréntesis?",
        ],
        reason: ["Copies of the entire group", "Copias del grupo completo"],
        distractor: [
          "Copies of only the first item",
          "Copias solo del primer elemento",
        ],
        rethink: [
          "If you repeated only the bar, would the packs still match?",
          "Si solo repitieras la barra, ¿seguirían siendo iguales los paquetes?",
        ],
      };
    }
    case 1: {
      const a = [2, 3, 2][r],
        b = [3, 4, 5][r];
      return {
        skill,
        a,
        b,
        initial: start([1, 1]),
        task: [
          "Split each original piece into smaller parts. Make one small part the same width on both strips.",
          "Divide las piezas originales. Haz que una parte pequeña tenga el mismo ancho en ambas tiras.",
        ],
        hint: [
          "Look at one small part, not the shaded total. Which strip still has wider pieces?",
          "Mira una sola parte pequeña. ¿Qué tira todavía tiene piezas más anchas?",
        ],
        check: (m) => a * m.values[0] === b * m.values[1],
        question: [
          "Why can we now count the small pieces together?",
          "¿Por qué podemos contar juntas las piezas pequeñas ahora?",
        ],
        reason: [
          "They represent equal portions of equal wholes.",
          "Representan porciones iguales de enteros iguales.",
        ],
        distractor: [
          "The shaded lengths became equal.",
          "Las longitudes sombreadas se hicieron iguales.",
        ],
        rethink: [
          "Did the shading move, or did only the dividing lines move?",
          "¿Cambió la zona sombreada o solo las divisiones?",
        ],
      };
    }
    case 4: {
      const a = [4, 5, 6][r],
        b = [1, 3, 2][r];
      return {
        skill,
        a,
        b,
        initial: start([a, a]),
        task: [
          "Remove " +
            b +
            " from the left pan. Adjust the right pan to keep the scale level.",
          "Quita " +
            b +
            " del plato izquierdo. Ajusta el derecho para mantener el equilibrio.",
        ],
        hint: [
          "Start with the requested change on the left. What would undo the tilt without changing that pan again?",
          "Empieza con el cambio indicado a la izquierda. ¿Cómo nivelarías la balanza sin volver a cambiar ese plato?",
        ],
        check: (m) => m.values[0] === a - b && m.values[0] === m.values[1],
        question: [
          "Why did the beam stay level after your changes?",
          "¿Por qué quedó nivelada la balanza después de tus cambios?",
        ],
        reason: [
          "I removed equal amounts from equal sides.",
          "Quité la misma cantidad de dos lados iguales.",
        ],
        distractor: [
          "A change on one side never affects equality.",
          "Cambiar solo un lado nunca afecta la igualdad.",
        ],
        rethink: [
          "Picture removing one more weight from just one pan. Would the beam move?",
          "Imagina quitar otra pesa de un solo lado. ¿Se movería la balanza?",
        ],
      };
    }
    case 2: {
      const a = [-3, 2, -2][r];
      return {
        skill,
        a,
        b: 0,
        initial: start(),
        task: [
          "The first arrow shows a move. Choose the direction that would undo it.",
          "La primera flecha muestra un movimiento. Elige la dirección que lo deshace.",
        ],
        hint: [
          "Imagine walking back along the arrow to your starting point.",
          "Imagina volver sobre la flecha hasta tu punto de partida.",
        ],
        check: (m) => m.selected[0] === -Math.sign(a),
        question: [
          "What does subtracting a signed move mean?",
          "¿Qué significa restar un movimiento con signo?",
        ],
        reason: [
          "Reverse its direction and keep its length.",
          "Invertir su dirección y mantener su longitud.",
        ],
        distractor: [
          "Always travel to the left.",
          "Ir siempre hacia la izquierda.",
        ],
        rethink: [
          "Try undoing a move that originally went left. Where did you start?",
          "Intenta deshacer un movimiento hacia la izquierda. ¿Dónde empezaste?",
        ],
      };
    }
    case 3: {
      const items = [
        ["a", "+", "b", "×", "c"],
        ["(a", "+", "b)", "×", "c"],
        ["a", "÷", "b", "−", "c"],
      ][r];
      return {
        skill,
        a: 0,
        b: 0,
        items,
        initial: start(),
        task: [
          "Tap the operation that should be grouped first. Watch which terms it connects.",
          "Toca la operación que se debe agrupar primero. Observa qué términos conecta.",
        ],
        hint: [
          "Check the parentheses first. If there are none, which operation has higher priority?",
          "Busca paréntesis primero. Si no hay, ¿qué operación tiene prioridad?",
        ],
        check: (m) => m.selected[0] === (r === 0 ? 3 : 1),
        question: [
          "What could change which operation comes first?",
          "¿Qué podría cambiar el orden de las operaciones?",
        ],
        reason: [
          "Changing the grouping with parentheses",
          "Cambiar la agrupación con paréntesis",
        ],
        distractor: [
          "Making one number larger",
          "Aumentar el valor de un número",
        ],
        rethink: [
          "Does the size of a number tell you which terms belong together?",
          "¿El tamaño de un número te dice qué términos van juntos?",
        ],
      };
    }
    case 16: {
      const a = [13, 12, 14][r];
      return {
        skill,
        a,
        b: 0,
        initial: start(),
        task: [
          "Tap loose units to build exactly one ten. Leave any extra units out of the bundle.",
          "Elige unidades para formar exactamente una decena. Deja fuera las unidades que sobren.",
        ],
        hint: [
          "Each row holds five units. How many full rows would make a ten?",
          "Cada fila contiene cinco unidades. ¿Cuántas filas completas forman una decena?",
        ],
        check: (m) => m.selected.length === 10,
        question: [
          "When units become a ten, what stays the same?",
          "Al formar una decena, ¿qué no cambia?",
        ],
        reason: [
          "The total amount represented",
          "La cantidad total representada",
        ],
        distractor: [
          "The number of separate pieces",
          "El número de piezas separadas",
        ],
        rethink: [
          "Imagine unwrapping the bundle. Did you gain or lose any units?",
          "Imagina deshacer el paquete. ¿Ganaste o perdiste unidades?",
        ],
      };
    }
    case 5: {
      const items = [
        ["4x", "3y", "−x", "x²", "8", "2x"],
        ["3y", "−3", "2x", "y²", "y", "−5y"],
        ["x", "2x²", "2y²", "−x²", "7", "8x²"],
      ][r];
      const ids = [
        [0, 2, 5],
        [0, 4, 5],
        [1, 3, 5],
      ][r];
      const target = ["x", "y", "x²"][r];
      return {
        skill,
        a: 0,
        b: 0,
        items,
        initial: start(),
        task: [
          "Select every term that can combine with " + target + ".",
          "Selecciona todos los términos que se pueden combinar con " +
            target +
            ".",
        ],
        hint: [
          "Compare both the letter and the exponent. A minus sign changes the coefficient.",
          "Compara la letra y el exponente. Un signo menos cambia el coeficiente.",
        ],
        check: (m) =>
          m.selected.length === ids.length &&
          ids.every((id) => m.selected.includes(id)),
        question: [
          "Which part must match to combine like terms?",
          "¿Qué parte debe coincidir para combinar términos semejantes?",
        ],
        reason: [
          "The variables and their powers",
          "Las variables y sus potencias",
        ],
        distractor: ["The number in front", "El número de delante"],
        rethink: [
          "Do two different counts of the same object still describe that object?",
          "¿Distintas cantidades del mismo objeto siguen describiendo ese objeto?",
        ],
      };
    }
    case 6: {
      const a = [2, 4, 3][r],
        b = [3, 2, 5][r];
      return {
        skill,
        a,
        b,
        initial: start([1, 1]),
        task: [
          "Build each power as a chain of repeated factors. Use the controls to change the length of each chain.",
          "Construye cada potencia como una cadena de factores. Cambia la longitud de cada cadena con los controles.",
        ],
        hint: [
          "Read each superscript as a count. How often does the base appear in that chain?",
          "Lee cada exponente como una cantidad. ¿Cuántas veces aparece la base en esa cadena?",
        ],
        check: (m) => m.values[0] === a && m.values[1] === b,
        question: [
          "When two powers of the same base multiply, what happens to their factor chains?",
          "Al multiplicar potencias de la misma base, ¿qué sucede con sus cadenas?",
        ],
        reason: [
          "They join into a longer chain.",
          "Se unen en una cadena más larga.",
        ],
        distractor: [
          "One chain replaces the other.",
          "Una cadena reemplaza a la otra.",
        ],
        rethink: [
          "When you write both groups in one product, where do the original factors go?",
          "Al escribir ambos grupos en un producto, ¿dónde quedan los factores originales?",
        ],
      };
    }
    case 14: {
      const a = [2, 3, 1][r],
        b = [1, 2, 3][r];
      return {
        skill,
        a,
        b,
        initial: start([a, b]),
        task: [
          "Make a double batch of the pattern. Keep the same mix of circles and squares.",
          "Duplica el patrón. Mantén la misma proporción de círculos y cuadrados.",
        ],
        hint: [
          "Compare each shape count with the original batch. Could you split the new batch into two matching sets?",
          "Compara cada cantidad con el lote original. ¿Podrías separar el nuevo lote en dos grupos iguales?",
        ],
        check: (m) => m.values[0] === a * 2 && m.values[1] === b * 2,
        question: [
          "What preserves the ratio as the batch grows?",
          "¿Cómo se conserva la razón al aumentar el lote?",
        ],
        reason: [
          "Scaling both counts by the same factor",
          "Multiplicar ambas cantidades por el mismo factor",
        ],
        distractor: [
          "Adding the same amount to each count",
          "Sumar el mismo número a cada cantidad",
        ],
        rethink: [
          "Would one extra circle and one extra square form another whole batch?",
          "¿Un círculo y un cuadrado extra formarían otro lote completo?",
        ],
      };
    }
    case 15: {
      const a = [4, 5, 3][r],
        b = [3, 2, 4][r];
      return {
        skill,
        a,
        b,
        initial: start([1, 1]),
        task: [
          "Adjust the rows and columns of tiles until they cover the outlined rectangle exactly.",
          "Ajusta las filas y columnas hasta cubrir exactamente el rectángulo marcado.",
        ],
        hint: [
          "Look for gaps and for tiles outside the outline. Which direction needs a change?",
          "Busca huecos y baldosas fuera del borde. ¿En qué dirección hay que cambiar?",
        ],
        check: (m) => m.values[0] === a && m.values[1] === b,
        question: [
          "Why does multiplying the side lengths count the tiles?",
          "¿Por qué multiplicar las longitudes cuenta las baldosas?",
        ],
        reason: [
          "Every row contains the same number of unit squares.",
          "Cada fila contiene el mismo número de cuadrados unidad.",
        ],
        distractor: [
          "It measures the length of the border.",
          "Mide la longitud del borde.",
        ],
        rethink: [
          "Do interior tiles touch the border? How are they counted?",
          "¿Las baldosas interiores tocan el borde? ¿Cómo las cuentas?",
        ],
      };
    }
    case 13: {
      const values = [
        [1, 4, 3, 4],
        [4, 1, 2, 1],
        [5, 4, 2, 5],
      ][r];
      return {
        skill,
        a: 0,
        b: 0,
        initial: start(values),
        task: [
          "Make the stacks equal. Tap a stack to pick up its top block, then tap a different stack to move it.",
          "Iguala las pilas. Toca una para recoger su bloque superior y otra para moverlo.",
        ],
        hint: [
          "Find the tallest stack and the shortest. Can one share a block with the other?",
          "Busca la pila más alta y la más baja. ¿Puede una compartir un bloque con la otra?",
        ],
        check: (m) => m.values.every((v) => v === m.values[0]),
        question: [
          "Why is the shared height the mean?",
          "¿Por qué es la media la altura común?",
        ],
        reason: [
          "The same total was shared evenly across all stacks.",
          "El mismo total se repartió por igual entre todas las pilas.",
        ],
        distractor: [
          "The tallest stack kept its original height.",
          "La pila más alta conservó su altura.",
        ],
        rethink: [
          "Did moving the blocks change their total or the number of stacks?",
          "¿Mover los bloques cambió el total o el número de pilas?",
        ],
      };
    }
    case 24: {
      const a = [4, 3, 5][r],
        b = [2, -2, 3][r];
      return {
        skill,
        a,
        b,
        initial: start([0, 0]),
        task: [
          "Start at A. Move horizontally, then vertically, until your marker reaches B.",
          "Empieza en A. Muévete en horizontal y luego en vertical hasta llegar a B.",
        ],
        hint: [
          "Compare the marker with B. Is the vertical change upward or downward?",
          "Compara el marcador con B. ¿El cambio vertical sube o baja?",
        ],
        check: (m) => m.values[0] === a && m.values[1] === b,
        question: ["What does slope compare?", "¿Qué compara la pendiente?"],
        reason: [
          "Vertical change per unit of horizontal change",
          "Cambio vertical por unidad de cambio horizontal",
        ],
        distractor: [
          "The distance between the endpoints",
          "La distancia entre los extremos",
        ],
        rethink: [
          "A line can go down as you move right. Can distance alone show that?",
          "Una recta puede bajar al avanzar a la derecha. ¿La distancia por sí sola muestra eso?",
        ],
      };
    }
  }
}
