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
  [
    [
      "Length conversions",
      "Which unit is smaller?",
      "Think about how many centimeters fit in a meter.",
      "Scale the length by the conversion factor.",
    ],
    [
      "Conversión de longitudes",
      "¿Qué unidad es menor?",
      "Piensa cuántos centímetros caben en un metro.",
      "Aplica el factor de conversión a la longitud.",
    ],
  ],
  [
    [
      "Hours and minutes",
      "Which parts of the duration are already in minutes?",
      "Convert whole hours first.",
      "Combine the durations in the same units.",
    ],
    [
      "Horas y minutos",
      "¿Qué parte de la duración ya está en minutos?",
      "Convierte primero las horas completas.",
      "Suma las duraciones en la misma unidad.",
    ],
  ],
  [
    [
      "Making change",
      "How much money should be left after paying?",
      "Compare the price with the cash given.",
      "Count up from the price to the amount paid.",
    ],
    [
      "Calcular el cambio",
      "¿Cuánto dinero debe sobrar después de pagar?",
      "Compara el precio con el dinero entregado.",
      "Cuenta desde el precio hasta la cantidad entregada.",
    ],
  ],
  [
    [
      "Unit prices",
      "What would a single item cost?",
      "Identify the total cost and the number of items.",
      "Split the cost into equal shares.",
    ],
    [
      "Precio por unidad",
      "¿Cuánto cuesta un solo artículo?",
      "Identifica el costo total y la cantidad de artículos.",
      "Divide el costo en partes iguales.",
    ],
  ],
  [
    [
      "Midpoints",
      "Where is the halfway point horizontally?",
      "Use only the horizontal coordinates.",
      "Average the two horizontal positions.",
    ],
    [
      "Puntos medios",
      "¿Dónde está el punto medio horizontal?",
      "Usa solo las coordenadas horizontales.",
      "Calcula el promedio de ambas posiciones horizontales.",
    ],
  ],
  [
    [
      "Reflections",
      "Which coordinate changes across the horizontal axis?",
      "Keep the distance to the axis unchanged.",
      "Move the point to the opposite side.",
    ],
    [
      "Reflexiones",
      "¿Qué coordenada cambia al reflejar en el eje horizontal?",
      "Conserva la distancia al eje.",
      "Mueve el punto al lado opuesto.",
    ],
  ],
  [
    [
      "Function evaluation",
      "Where does the input go in the rule?",
      "Replace each variable with the input in parentheses.",
      "Multiply before adding.",
    ],
    [
      "Evaluación de funciones",
      "¿Dónde va el valor de entrada en la regla?",
      "Sustituye cada variable por la entrada entre paréntesis.",
      "Multiplica antes de sumar.",
    ],
  ],
  [
    [
      "Function composition",
      "Which function acts on the input first?",
      "Start with the innermost parentheses.",
      "Use that output as the next input.",
    ],
    [
      "Composición de funciones",
      "¿Qué función se aplica primero a la entrada?",
      "Empieza por los paréntesis interiores.",
      "Usa el resultado como la siguiente entrada.",
    ],
  ],
  [
    [
      "Factored roots",
      "What makes a product vanish?",
      "Look at each factor separately.",
      "Compare the roots and choose the larger one.",
    ],
    [
      "Raíces de factores",
      "¿Cuándo se anula un producto?",
      "Examina cada factor por separado.",
      "Compara las raíces y elige la mayor.",
    ],
  ],
  [
    [
      "Vertex form",
      "When is the squared expression smallest?",
      "Look for the horizontal shift inside the parentheses.",
      "Find the input that makes the squared term vanish.",
    ],
    [
      "Forma de vértice",
      "¿Cuándo es mínima la expresión al cuadrado?",
      "Observa el desplazamiento horizontal dentro del paréntesis.",
      "Busca la entrada que anula el término al cuadrado.",
    ],
  ],
  [
    [
      "Sine ratios",
      "Which side lies opposite the marked angle?",
      "Identify the hypotenuse first.",
      "Compare the opposite side with the hypotenuse.",
    ],
    [
      "Razón seno",
      "¿Qué lado está frente al ángulo marcado?",
      "Identifica primero la hipotenusa.",
      "Compara el cateto opuesto con la hipotenusa.",
    ],
  ],
  [
    [
      "Tangent ratios",
      "Which two legs are measured relative to the angle?",
      "Label the opposite and adjacent legs.",
      "Keep their order when forming the ratio.",
    ],
    [
      "Razón tangente",
      "¿Cómo se ubican los catetos respecto al ángulo?",
      "Identifica los catetos opuesto y adyacente.",
      "Conserva su orden al formar la razón.",
    ],
  ],
  [
    [
      "Exponential growth",
      "How many times does the starting value grow?",
      "Separate the initial amount from the growth factor.",
      "Raise the growth factor to the number of periods.",
    ],
    [
      "Crecimiento exponencial",
      "¿Cuántas veces crece el valor inicial?",
      "Separa la cantidad inicial del factor de crecimiento.",
      "Eleva el factor al número de períodos.",
    ],
  ],
  [
    [
      "Logarithms",
      "Which exponent produces the number inside the logarithm?",
      "Read the smaller number as the base.",
      "Rewrite the question as a power with a missing exponent.",
    ],
    [
      "Logaritmos",
      "¿Qué exponente produce el número dentro del logaritmo?",
      "Lee el subíndice como la base.",
      "Reescribe la pregunta como una potencia con exponente desconocido.",
    ],
  ],
  [
    [
      "Derivatives at a point",
      "How does the power rule change each term?",
      "Differentiate before substituting the input.",
      "Check the coefficient of the linear term.",
    ],
    [
      "Derivadas en un punto",
      "¿Cómo cambia cada término con la regla de la potencia?",
      "Deriva antes de sustituir la entrada.",
      "Revisa el coeficiente del término lineal.",
    ],
  ],
  [
    [
      "Definite integrals",
      "What shape lies under the line over this interval?",
      "Find the height at the upper endpoint.",
      "Use the triangular region above the horizontal axis.",
    ],
    [
      "Integrales definidas",
      "¿Qué figura queda bajo la recta en este intervalo?",
      "Halla la altura en el extremo superior.",
      "Usa la región triangular sobre el eje horizontal.",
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
  { name: "Measurement", es: "Medidas", ids: [32, 33] },
  { name: "Money math", es: "Dinero", ids: [34, 35] },
  { name: "Coordinate plane", es: "Plano cartesiano", ids: [36, 37] },
  { name: "Functions", es: "Funciones", ids: [38, 39] },
  { name: "Quadratics", es: "Cuadráticas", ids: [40, 41] },
  { name: "Trigonometry", es: "Trigonometría", ids: [42, 43] },
  {
    name: "Exponents & logarithms",
    es: "Potencias y logaritmos",
    ids: [44, 45],
  },
  { name: "Intro to calculus", es: "Introducción al cálculo", ids: [46, 47] },
];
