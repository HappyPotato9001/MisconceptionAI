import { skills } from "./taxonomy";
import { spanish } from "./spanish";

// Practice IDs are stable because browsers store mastery by ID. Append new entries.
const extra = [
  [
    [
      "Multiplication facts",
      "How many equal groups are there?",
      "Break one factor into smaller parts.",
      "Add the partial products.",
    ],
    [
      "Tablas de multiplicar",
      "¿Cuántos grupos iguales hay?",
      "Descompón un factor en partes pequeñas.",
      "Suma los productos parciales.",
    ],
  ],
  [
    [
      "Division with remainders",
      "Which multiple fits without going over?",
      "Count the complete groups.",
      "Subtract their total to find what remains.",
    ],
    [
      "División con residuo",
      "¿Qué múltiplo cabe sin pasarse?",
      "Cuenta los grupos completos.",
      "Resta su total para hallar el residuo.",
    ],
  ],
  [
    [
      "Square roots",
      "Which positive number times itself makes the number under the root?",
      "Think of a square with the given area.",
      "Check the side length by squaring it.",
    ],
    [
      "Raíces cuadradas",
      "¿Qué número positivo multiplicado por sí mismo da el radicando?",
      "Imagina un cuadrado con esa área.",
      "Comprueba el lado elevándolo al cuadrado.",
    ],
  ],
  [
    [
      "Equivalent fractions",
      "How did the denominator change?",
      "Compare the sizes of the parts.",
      "Use the same scale factor above and below.",
    ],
    [
      "Fracciones equivalentes",
      "¿Cómo cambió el denominador?",
      "Compara los tamaños de las partes.",
      "Aplica el mismo factor arriba y abajo.",
    ],
  ],
  [
    [
      "Subtracting fractions",
      "Are both fractions expressed in the same units?",
      "Use the denominator shown in the result.",
      "Subtract the counts of equal pieces.",
    ],
    [
      "Resta de fracciones",
      "¿Ambas fracciones usan la misma unidad?",
      "Usa el denominador del resultado.",
      "Resta las cantidades de partes iguales.",
    ],
  ],
  [
    [
      "Percent discounts",
      "Are you finding the savings or the price after savings?",
      "Identify the original price.",
      "Subtract the savings from that price.",
    ],
    [
      "Descuentos porcentuales",
      "¿Buscas el ahorro o el precio final?",
      "Identifica el precio original.",
      "Resta el ahorro de ese precio.",
    ],
  ],
  [
    [
      "Two-step equations",
      "Which operation can you undo first?",
      "Keep the equation balanced.",
      "Isolate the variable term before dividing.",
    ],
    [
      "Ecuaciones de dos pasos",
      "¿Qué operación puedes deshacer primero?",
      "Mantén la igualdad.",
      "Aísla el término con la variable antes de dividir.",
    ],
  ],
  [
    [
      "Slope between points",
      "How much does the vertical coordinate change for each horizontal unit?",
      "Keep the points in the same order.",
      "Compare rise with run.",
    ],
    [
      "Pendiente entre puntos",
      "¿Cuánto cambia la coordenada vertical por unidad horizontal?",
      "Mantén el mismo orden de los puntos.",
      "Compara el cambio vertical con el horizontal.",
    ],
  ],
  [
    [
      "Arithmetic sequences",
      "What stays the same between neighboring terms?",
      "Compare consecutive differences.",
      "Apply the common difference again.",
    ],
    [
      "Sucesiones aritméticas",
      "¿Qué se mantiene entre términos vecinos?",
      "Compara las diferencias consecutivas.",
      "Aplica de nuevo la diferencia común.",
    ],
  ],
  [
    [
      "Triangle angles",
      "What total must the interior angles of a triangle make?",
      "Combine the known angles.",
      "Find the missing part of a straight angle.",
    ],
    [
      "Ángulos de un triángulo",
      "¿Cuánto suman los ángulos interiores de un triángulo?",
      "Suma los ángulos conocidos.",
      "Busca lo que falta para un ángulo llano.",
    ],
  ],
  [
    [
      "Triangle area",
      "How does this triangle compare with a rectangle of the same base and height?",
      "Use the perpendicular height.",
      "Pair two matching triangles to make a rectangle.",
    ],
    [
      "Área del triángulo",
      "¿Cómo se compara con un rectángulo de la misma base y altura?",
      "Usa la altura perpendicular.",
      "Une dos triángulos iguales para formar un rectángulo.",
    ],
  ],
  [
    [
      "Volume of a box",
      "How many layers of unit cubes fit?",
      "Start with the area of the base.",
      "Multiply by the number of layers.",
    ],
    [
      "Volumen de una caja",
      "¿Cuántas capas de cubos caben?",
      "Calcula el área de la base.",
      "Multiplica por el número de capas.",
    ],
  ],
  [
    [
      "Median",
      "Which value is in the middle after sorting?",
      "Put the values in order.",
      "Cross off matching pairs from the ends.",
    ],
    [
      "Mediana",
      "¿Qué valor queda en el centro al ordenar?",
      "Ordena los valores.",
      "Elimina pares de los extremos.",
    ],
  ],
  [
    [
      "Range of a data set",
      "Which values are farthest apart?",
      "Mark the smallest and largest values.",
      "Measure the distance between them.",
    ],
    [
      "Rango de datos",
      "¿Qué valores están más alejados?",
      "Marca el mínimo y el máximo.",
      "Mide la distancia entre ellos.",
    ],
  ],
  [
    [
      "Simple probability",
      "Which equally likely outcomes count as a success?",
      "Count all possible outcomes.",
      "Compare favorable outcomes with the total.",
    ],
    [
      "Probabilidad simple",
      "¿Qué resultados equiprobables cuentan como éxito?",
      "Cuenta todos los resultados posibles.",
      "Compara los casos favorables con el total.",
    ],
  ],
];
export const practiceSkills = [...skills, ...extra.map((row) => row[0])];
export const practiceSpanish = [...spanish, ...extra.map((row) => row[1])];
export const topics = [
  { name: "Number sense", es: "Números", ids: [17, 18, 19, 2, 3, 8, 12, 16] },
  { name: "Fractions", es: "Fracciones", ids: [20, 21, 1, 7, 11] },
  { name: "Ratios & percents", es: "Razones y porcentajes", ids: [22, 9, 14] },
  { name: "Algebra", es: "Álgebra", ids: [23, 24, 25, 0, 4, 5, 6, 10] },
  { name: "Geometry", es: "Geometría", ids: [26, 27, 28, 15] },
  {
    name: "Data & probability",
    es: "Datos y probabilidad",
    ids: [29, 30, 31, 13],
  },
];
